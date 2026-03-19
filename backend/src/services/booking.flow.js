/**
 * Booking Flow Service
 * 
 * DB-backed state machine for the WhatsApp booking flow.
 * Tracks where each customer is in the booking process.
 * 
 * Flow stages:
 *   select_date  → user picked a service, choosing date
 *   select_time  → user picked a date, choosing time slot
 *   confirm      → user picked a time, confirming booking
 */

const { supabaseAdmin } = require('../config/supabase');

// Import lazily to avoid circular dependency (booking.management imports createFlow from here)
let buildPostBookingButtons;
function getPostBookingButtons() {
    if (!buildPostBookingButtons) {
        ({ buildPostBookingButtons } = require('./booking.management'));
    }
    return buildPostBookingButtons;
}

// ─── State Management Helpers ───────────────────────────────

/**
 * Get active booking flow for a conversation
 */
async function getActiveFlow(conversationId) {
    const { data, error } = await supabaseAdmin
        .from('booking_flows')
        .select('*, services(service_name, duration_minutes, price)')
        .eq('conversation_id', conversationId)
        .single();

    if (error || !data) return null;
    return data;
}

/**
 * Create a new booking flow (delete any existing one first)
 */
async function createFlow(conversationId, businessId, serviceId) {
    // Delete any existing flow for this conversation
    await supabaseAdmin
        .from('booking_flows')
        .delete()
        .eq('conversation_id', conversationId);

    const { data, error } = await supabaseAdmin
        .from('booking_flows')
        .insert({
            conversation_id: conversationId,
            business_id: businessId,
            service_id: serviceId,
            stage: 'select_date'
        })
        .select()
        .single();

    if (error) {
        console.error('Error creating booking flow:', error);
        return null;
    }
    return data;
}

/**
 * Update an existing booking flow
 */
async function updateFlow(conversationId, updates) {
    const { data, error } = await supabaseAdmin
        .from('booking_flows')
        .update(updates)
        .eq('conversation_id', conversationId)
        .select()
        .single();

    if (error) {
        console.error('Error updating booking flow:', error);
        return null;
    }
    return data;
}

/**
 * Clear (delete) booking flow for a conversation
 */
async function clearFlow(conversationId) {
    await supabaseAdmin
        .from('booking_flows')
        .delete()
        .eq('conversation_id', conversationId);
}


// ─── Time Slot Generation ───────────────────────────────────

/**
 * Generate available time slots for a given date
 * 
 * Based on:
 * - Business working hours
 * - Service duration
 * - Already booked slots
 */
async function getAvailableSlots(businessId, serviceId, date) {
    // Get business working hours
    const { data: business } = await supabaseAdmin
        .from('businesses')
        .select('working_hours_start, working_hours_end')
        .eq('id', businessId)
        .single();

    if (!business) return [];

    // Get service duration
    const { data: service } = await supabaseAdmin
        .from('services')
        .select('duration_minutes')
        .eq('id', serviceId)
        .single();

    if (!service) return [];

    const duration = service.duration_minutes;
    const startHour = parseInt(business.working_hours_start.split(':')[0]);
    const startMin = parseInt(business.working_hours_start.split(':')[1] || '0');
    const endHour = parseInt(business.working_hours_end.split(':')[0]);
    const endMin = parseInt(business.working_hours_end.split(':')[1] || '0');

    // Get existing bookings for this date
    const { data: existingBookings } = await supabaseAdmin
        .from('bookings')
        .select('booking_time, services(duration_minutes)')
        .eq('business_id', businessId)
        .eq('booking_date', date)
        .neq('status', 'cancelled');

    const bookedSlots = (existingBookings || []).map(b => {
        const [h, m] = b.booking_time.split(':').map(Number);
        const bookDuration = b.services?.duration_minutes || 30;
        return { start: h * 60 + m, end: h * 60 + m + bookDuration };
    });

    // Generate slots
    const slots = [];
    let currentMin = startHour * 60 + startMin;
    const endMinutes = endHour * 60 + endMin;

    // If date is today, start from current time + 1 hour (rounded to next slot)
    const today = new Date().toISOString().split('T')[0];
    if (date === today) {
        const now = new Date();
        const nowMin = now.getHours() * 60 + now.getMinutes() + 60; // +1 hour buffer
        currentMin = Math.max(currentMin, Math.ceil(nowMin / 30) * 30); // Round up to next 30 min
    }

    while (currentMin + duration <= endMinutes) {
        const slotEnd = currentMin + duration;

        // Check if slot conflicts with existing bookings
        const isBooked = bookedSlots.some(b =>
            (currentMin < b.end && slotEnd > b.start)
        );

        if (!isBooked) {
            const hours = Math.floor(currentMin / 60);
            const mins = currentMin % 60;
            const timeStr = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
            const displayTime = formatTime12h(hours, mins);

            slots.push({
                id: `time_${timeStr}`,
                title: displayTime,
                description: `${duration} min slot`,
                time24: timeStr
            });
        }

        currentMin += 30; // 30-minute intervals
    }

    return slots;
}

function formatTime12h(hours, mins) {
    const period = hours >= 12 ? 'PM' : 'AM';
    const h12 = hours % 12 || 12;
    return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}


// ─── Booking Flow Handler ───────────────────────────────────

/**
 * Handle booking flow based on current state
 * 
 * @param {object} params
 * @param {string} params.conversationId
 * @param {string} params.businessId
 * @param {string} params.messageText - Text from normal message or button/list reply ID
 * @param {string} params.interactionType - 'text', 'button_reply', or 'list_reply'
 * @param {string} params.interactionId - The button/list reply ID (e.g. "book_<serviceId>")
 * @param {string} params.customerPhone
 * @param {string} params.customerName
 * @returns {Promise<object|null>} - Structured response or null if no active flow
 */
async function handleBookingFlow({ conversationId, businessId, messageText, interactionType, interactionId, customerPhone, customerName }) {
    // ── Check for booking trigger from buttons ──
    if (interactionType === 'button_reply' && interactionId?.startsWith('book_')) {
        const serviceId = interactionId.replace('book_', '');
        return await startBookingFlow(conversationId, businessId, serviceId);
    }

    // ── Check for "Other Services" button ──
    if (interactionType === 'button_reply' && interactionId === 'other_services') {
        return await showServicesList(businessId);
    }

    // ── Check for service selected from list ──
    if (interactionType === 'list_reply' && interactionId?.startsWith('service_')) {
        const serviceId = interactionId.replace('service_', '');
        return await startBookingFlow(conversationId, businessId, serviceId);
    }

    // ── Check for active booking flow ──
    const flow = await getActiveFlow(conversationId);
    if (!flow) return null;

    // Route to appropriate stage handler
    switch (flow.stage) {
        case 'select_date':
            return await handleDateSelection(flow, conversationId, interactionType, interactionId, messageText);

        case 'select_time':
            return await handleTimeSelection(flow, conversationId, businessId, interactionType, interactionId, customerPhone, customerName);

        case 'confirm':
            return await handleConfirmation(flow, conversationId, businessId, interactionType, interactionId, customerPhone, customerName);

        default:
            await clearFlow(conversationId);
            return null;
    }
}


// ─── Stage Handlers ─────────────────────────────────────────

/**
 * Start booking flow — show date selection buttons
 */
async function startBookingFlow(conversationId, businessId, serviceId) {
    // Get service details
    const { data: service } = await supabaseAdmin
        .from('services')
        .select('*')
        .eq('id', serviceId)
        .single();

    if (!service) {
        return { type: 'text', text: 'Sorry, that service is no longer available.' };
    }

    // Create flow
    await createFlow(conversationId, businessId, serviceId);

    // Calculate today & tomorrow dates
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayStr = today.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const tomorrowStr = tomorrow.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

    return {
        type: 'buttons',
        body: `📅 *Booking: ${service.service_name}*\n⏱ ${service.duration_minutes} min | 💰 $${parseFloat(service.price).toFixed(2)}\n\nWhen would you like to come in?`,
        buttons: [
            { id: `date_today`, title: `📅 ${todayStr}` },
            { id: `date_tomorrow`, title: `📅 ${tomorrowStr}` },
            { id: `cancel_booking`, title: '❌ Cancel' }
        ]
    };
}

/**
 * Show list of all services
 */
async function showServicesList(businessId) {
    const { data: services } = await supabaseAdmin
        .from('services')
        .select('*')
        .eq('business_id', businessId)
        .eq('is_active', true);

    if (!services || services.length === 0) {
        return { type: 'text', text: 'Sorry, we don\'t have any services available right now.' };
    }

    const rows = services.map(s => ({
        id: `service_${s.id}`,
        title: s.service_name,
        description: `${s.duration_minutes} min — $${parseFloat(s.price).toFixed(2)}`
    }));

    return {
        type: 'list',
        body: '📋 *Our Services*\n\nSelect a service to book:',
        buttonLabel: 'View Services',
        sections: [{
            title: 'Available Services',
            rows
        }]
    };
}

/**
 * Handle date selection (Today/Tomorrow buttons)
 */
async function handleDateSelection(flow, conversationId, interactionType, interactionId, messageText) {
    // Cancel
    if (interactionId === 'cancel_booking') {
        await clearFlow(conversationId);
        return { type: 'text', text: '❌ Booking cancelled. Send a message anytime to start again!' };
    }

    let selectedDate;
    const today = new Date();

    if (interactionType === 'button_reply' && interactionId === 'date_today') {
        selectedDate = today.toISOString().split('T')[0];
    } else if (interactionType === 'button_reply' && interactionId === 'date_tomorrow') {
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        selectedDate = tomorrow.toISOString().split('T')[0];
    } else {
        // User sent random text while in booking flow
        return {
            type: 'buttons',
            body: '⚠️ Please select a date using the buttons below, or cancel the booking.',
            buttons: [
                { id: 'date_today', title: '📅 Today' },
                { id: 'date_tomorrow', title: '📅 Tomorrow' },
                { id: 'cancel_booking', title: '❌ Cancel' }
            ]
        };
    }

    // Get available time slots
    const slots = await getAvailableSlots(flow.business_id, flow.service_id, selectedDate);

    if (slots.length === 0) {
        return {
            type: 'buttons',
            body: '😕 Sorry, no time slots are available on this date. Please try another day.',
            buttons: [
                { id: 'date_today', title: '📅 Today' },
                { id: 'date_tomorrow', title: '📅 Tomorrow' },
                { id: 'cancel_booking', title: '❌ Cancel' }
            ]
        };
    }

    // Update flow state
    await updateFlow(conversationId, {
        stage: 'select_time',
        selected_date: selectedDate
    });

    const dateDisplay = new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric'
    });

    return {
        type: 'list',
        body: `⏰ *Available times for ${dateDisplay}*\n\nSelect your preferred time:`,
        buttonLabel: 'View Times',
        sections: [{
            title: 'Available Slots',
            rows: slots.slice(0, 10) // WhatsApp max 10 rows
        }]
    };
}

/**
 * Handle time selection (from list)
 */
async function handleTimeSelection(flow, conversationId, businessId, interactionType, interactionId, customerPhone, customerName) {
    if (interactionId === 'cancel_booking') {
        await clearFlow(conversationId);
        return { type: 'text', text: '❌ Booking cancelled. Send a message anytime to start again!' };
    }

    if (interactionType === 'list_reply' && interactionId?.startsWith('time_')) {
        const timeStr = interactionId.replace('time_', '');

        // Update flow
        await updateFlow(conversationId, {
            stage: 'confirm',
            selected_time: timeStr
        });

        // Get service name for confirmation
        const { data: service } = await supabaseAdmin
            .from('services')
            .select('service_name, duration_minutes, price')
            .eq('id', flow.service_id)
            .single();

        const dateDisplay = new Date(flow.selected_date + 'T12:00:00').toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric'
        });

        const [h, m] = timeStr.split(':').map(Number);
        const timeDisplay = formatTime12h(h, m);

        return {
            type: 'buttons',
            body: `📋 *Booking Summary*\n\n✂ Service: *${service?.service_name}*\n📅 Date: *${dateDisplay}*\n⏰ Time: *${timeDisplay}*\n💰 Price: *$${parseFloat(service?.price).toFixed(2)}*\n\nConfirm this booking?`,
            buttons: [
                { id: 'confirm_booking', title: '✅ Confirm' },
                { id: 'cancel_booking', title: '❌ Cancel' }
            ]
        };
    }

    // User sent text instead of picking from list
    return {
        type: 'text',
        text: '⚠️ Please select a time from the list above, or type "cancel" to cancel the booking.'
    };
}

/**
 * Handle booking confirmation
 */
async function handleConfirmation(flow, conversationId, businessId, interactionType, interactionId, customerPhone, customerName) {
    if (interactionId === 'cancel_booking') {
        await clearFlow(conversationId);
        return { type: 'text', text: '❌ Booking cancelled. Send a message anytime to start again!' };
    }

    if (interactionType === 'button_reply' && interactionId === 'confirm_booking') {
        // Create the booking in DB
        const { data: booking, error } = await supabaseAdmin
            .from('bookings')
            .insert({
                business_id: businessId,
                service_id: flow.service_id,
                customer_name: customerName || customerPhone,
                customer_phone: customerPhone,
                booking_date: flow.selected_date,
                booking_time: flow.selected_time,
                status: 'confirmed',
                notes: 'Booked via WhatsApp'
            })
            .select('*, services(service_name)')
            .single();

        // Clear the flow
        await clearFlow(conversationId);

        if (error) {
            console.error('Error creating booking:', error);
            return { type: 'text', text: '😕 Sorry, something went wrong creating your booking. Please try again.' };
        }

        const dateDisplay = new Date(flow.selected_date + 'T12:00:00').toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric'
        });

        const [h, m] = flow.selected_time.split(':').map(Number);
        const timeDisplay = formatTime12h(h, m);

        // Return an array of two messages: confirmation text + action buttons
        return [
            {
                type: 'text',
                text: `✅ *Booking Confirmed!*\n\n✂ ${booking.services?.service_name}\n📅 ${dateDisplay}\n⏰ ${timeDisplay}\n💰 $${parseFloat(booking.price || 0).toFixed(2)}\n\nWe look forward to seeing you! 🎉`
            },
            getPostBookingButtons()()
        ];
    }

    // Unrecognized input
    return {
        type: 'buttons',
        body: '⚠️ Please confirm or cancel your booking:',
        buttons: [
            { id: 'confirm_booking', title: '✅ Confirm' },
            { id: 'cancel_booking', title: '❌ Cancel' }
        ]
    };
}


module.exports = {
    getActiveFlow,
    createFlow,
    updateFlow,
    clearFlow,
    handleBookingFlow,
    showServicesList,
    getAvailableSlots,
    startBookingFlow
};
