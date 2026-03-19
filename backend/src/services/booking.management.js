/**
 * Booking Management Service
 *
 * Handles post-booking customer actions via WhatsApp:
 * - Cancel latest booking
 * - Reschedule latest booking (restarts booking flow with service pre-filled)
 * - View last 3 bookings
 *
 * Triggered by:
 * - Button replies: cancel_my_booking, reschedule_my_booking, view_my_bookings
 * - Text commands: "cancel", "reschedule", "my bookings"
 */

const { supabaseAdmin } = require('../config/supabase');
const { createFlow } = require('./booking.flow');

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function formatTime12h(hours, mins) {
    const period = hours >= 12 ? 'PM' : 'AM';
    const h12 = hours % 12 || 12;
    return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}

function formatDate(dateStr) {
    return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric'
    });
}

function formatTime(timeStr) {
    const [h, m] = timeStr.split(':').map(Number);
    return formatTime12h(h, m);
}

function statusEmoji(status) {
    const map = { confirmed: '✅', pending: '⏳', cancelled: '❌', completed: '🏁' };
    return map[status] || '📋';
}

/**
 * Fetch the most recent active (non-cancelled) booking for a customer
 */
async function getLatestBooking(businessId, customerPhone) {
    const { data } = await supabaseAdmin
        .from('bookings')
        .select('*, services(service_name, duration_minutes)')
        .eq('business_id', businessId)
        .eq('customer_phone', customerPhone)
        .neq('status', 'cancelled')
        .order('booking_date', { ascending: false })
        .order('booking_time', { ascending: false })
        .limit(1)
        .single();

    return data || null;
}

/**
 * Fetch last N bookings for a customer (all statuses)
 */
async function getRecentBookings(businessId, customerPhone, limit = 3) {
    const { data } = await supabaseAdmin
        .from('bookings')
        .select('*, services(service_name)')
        .eq('business_id', businessId)
        .eq('customer_phone', customerPhone)
        .order('booking_date', { ascending: false })
        .order('booking_time', { ascending: false })
        .limit(limit);

    return data || [];
}


// ─────────────────────────────────────────────────────────────────────────────
// POST-BOOKING ACTIONS BUTTONS
// Sent immediately after a booking is confirmed.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Build the post-confirmation action buttons message.
 * (Split into a second message sent right after the confirmation text)
 */
function buildPostBookingButtons() {
    return {
        type: 'buttons',
        body: 'What would you like to do?',
        buttons: [
            { id: 'cancel_my_booking', title: '❌ Cancel Booking' },
            { id: 'reschedule_my_booking', title: '🔄 Reschedule' },
            { id: 'view_my_bookings', title: '📋 My Bookings' }
        ]
    };
}


// ─────────────────────────────────────────────────────────────────────────────
// CANCEL
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Cancel the customer's most recent non-cancelled booking.
 */
async function cancelLatestBooking(businessId, customerPhone) {
    const booking = await getLatestBooking(businessId, customerPhone);

    if (!booking) {
        return {
            type: 'text',
            text: "📋 You don't have any active bookings to cancel.\n\nSend \"book\" to make a new booking!"
        };
    }

    // Update status to cancelled
    const { error } = await supabaseAdmin
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', booking.id);

    if (error) {
        console.error('[bookingManagement] Cancel error:', error);
        return { type: 'text', text: '😕 Sorry, something went wrong. Please try again.' };
    }

    const dateStr = formatDate(booking.booking_date);
    const timeStr = formatTime(booking.booking_time);

    return {
        type: 'text',
        text: `❌ *Booking Cancelled*\n\n${booking.services?.service_name} on ${dateStr} at ${timeStr} has been cancelled.\n\nSend "book" anytime to make a new booking. 😊`
    };
}


// ─────────────────────────────────────────────────────────────────────────────
// RESCHEDULE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Reschedule the customer's latest booking.
 * - Cancels the current booking
 * - Restarts the booking flow with the same service pre-filled
 */
async function rescheduleLatestBooking(businessId, conversationId, customerPhone) {
    const booking = await getLatestBooking(businessId, customerPhone);

    if (!booking) {
        return {
            type: 'text',
            text: "📋 You don't have any active bookings to reschedule.\n\nSend \"book\" to make a new booking!"
        };
    }

    // Cancel the old booking
    await supabaseAdmin
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', booking.id);

    // Restart the booking flow with the same service
    await createFlow(conversationId, businessId, booking.service_id);

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayStr = today.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const tomorrowStr = tomorrow.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

    return {
        type: 'buttons',
        body: `🔄 *Rescheduling: ${booking.services?.service_name}*\n\nYour previous booking on ${formatDate(booking.booking_date)} has been cancelled. Pick a new date:`,
        buttons: [
            { id: 'date_today', title: `📅 ${todayStr}` },
            { id: 'date_tomorrow', title: `📅 ${tomorrowStr}` },
            { id: 'cancel_booking', title: '❌ Cancel' }
        ]
    };
}


// ─────────────────────────────────────────────────────────────────────────────
// VIEW BOOKINGS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Show the customer's last 3 bookings.
 */
async function viewMyBookings(businessId, customerPhone) {
    const bookings = await getRecentBookings(businessId, customerPhone, 3);

    if (bookings.length === 0) {
        return {
            type: 'text',
            text: "📋 You don't have any bookings yet.\n\nSend \"book\" to make your first booking! 😊"
        };
    }

    const lines = bookings.map((b, i) => {
        const emoji = statusEmoji(b.status);
        const date = formatDate(b.booking_date);
        const time = formatTime(b.booking_time);
        return `${i + 1}. ${emoji} *${b.services?.service_name}*\n   📅 ${date} at ${time}\n   Status: ${b.status}`;
    });

    return {
        type: 'text',
        text: `📋 *Your Recent Bookings*\n\n${lines.join('\n\n')}\n\nSend "book" to make a new booking!`
    };
}


// ─────────────────────────────────────────────────────────────────────────────
// MAIN DISPATCHER
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Handle booking management actions from button replies or text commands.
 *
 * Called from bot.service.js BEFORE general message processing.
 *
 * @returns {Promise<object|null>} Structured response, or null if not handled
 */
async function handleBookingManagement({
    businessId,
    conversationId,
    customerPhone,
    interactionType,
    interactionId,
    messageText
}) {
    const normalized = (messageText || '').toLowerCase().trim();

    // ── Button replies ──────────────────────────────────────────
    if (interactionType === 'button_reply') {
        if (interactionId === 'cancel_my_booking') {
            return await cancelLatestBooking(businessId, customerPhone);
        }
        if (interactionId === 'reschedule_my_booking') {
            return await rescheduleLatestBooking(businessId, conversationId, customerPhone);
        }
        if (interactionId === 'view_my_bookings') {
            return await viewMyBookings(businessId, customerPhone);
        }
    }

    // ── Text commands ────────────────────────────────────────────
    if (interactionType === 'text') {
        // "cancel" — but only if they say "cancel booking" or just "cancel" alone
        if (normalized === 'cancel' || normalized === 'cancel booking' || normalized === 'cancel my booking') {
            return await cancelLatestBooking(businessId, customerPhone);
        }

        // "reschedule"
        if (normalized === 'reschedule' || normalized === 'reschedule booking' || normalized === 'change booking') {
            return await rescheduleLatestBooking(businessId, conversationId, customerPhone);
        }

        // "my bookings" / "view bookings"
        if (
            normalized === 'my bookings' ||
            normalized === 'view bookings' ||
            normalized === 'bookings' ||
            normalized === 'my appointments'
        ) {
            return await viewMyBookings(businessId, customerPhone);
        }
    }

    return null; // Not handled
}

module.exports = {
    handleBookingManagement,
    buildPostBookingButtons,
    cancelLatestBooking,
    rescheduleLatestBooking,
    viewMyBookings
};
