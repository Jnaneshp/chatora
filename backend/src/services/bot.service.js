/**
 * Bot Service
 * 
 * Rule-based bot logic for processing messages and generating replies.
 * Returns structured responses { type, text/body/buttons/sections }.
 */

const { supabaseAdmin } = require('../config/supabase');
const { normalizeText, containsKeyword, fuzzyMatchKeyword } = require('../utils/stringMatch');
const { handleBookingFlow, getActiveFlow, showServicesList, clearFlow } = require('./booking.flow');
const { handleBookingManagement } = require('./booking.management');

/**
 * Check if business is within working hours
 */
function isWithinWorkingHours(business) {
    try {
        const now = new Date();
        const currentDay = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][now.getDay()];

        if (!business.working_days || !business.working_days.includes(currentDay)) {
            return false;
        }

        const currentTime = now.toTimeString().slice(0, 5);
        return currentTime >= business.working_hours_start && currentTime <= business.working_hours_end;
    } catch (error) {
        console.error('Error checking working hours:', error);
        return true;
    }
}

/**
 * Check if this is the customer's first message
 */
async function isFirstMessage(conversationId, businessId) {
    try {
        const { count } = await supabaseAdmin
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('conversation_id', conversationId)
            .eq('business_id', businessId);

        return count === 0 || count === 1;
    } catch (error) {
        console.error('Error checking first message:', error);
        return false;
    }
}

/**
 * Match FAQ keywords (3-step: exact → partial → fuzzy)
 */
async function matchFAQ(messageText, businessId) {
    try {
        const { data: faqs } = await supabaseAdmin
            .from('faqs')
            .select('*')
            .eq('business_id', businessId)
            .eq('is_active', true)
            .order('priority', { ascending: false });

        if (!faqs || faqs.length === 0) return null;

        const FUZZY_THRESHOLD = 0.7;

        // Step 1: Exact match
        for (const faq of faqs) {
            const keywords = faq.keywords.split(',').map(k => k.trim().toLowerCase());
            const normalizedMsg = normalizeText(messageText);
            for (const keyword of keywords) {
                if (normalizedMsg === normalizeText(keyword)) {
                    console.log(`FAQ EXACT match: "${keyword}"`);
                    return faq.answer;
                }
            }
        }

        // Step 2: Partial match
        for (const faq of faqs) {
            const keywords = faq.keywords.split(',').map(k => k.trim());
            for (const keyword of keywords) {
                if (containsKeyword(messageText, keyword)) {
                    console.log(`FAQ PARTIAL match: "${keyword}"`);
                    return faq.answer;
                }
            }
        }

        // Step 3: Fuzzy match
        let bestMatch = null;
        let bestScore = 0;
        for (const faq of faqs) {
            const keywords = faq.keywords.split(',').map(k => k.trim());
            for (const keyword of keywords) {
                const score = fuzzyMatchKeyword(messageText, keyword, FUZZY_THRESHOLD);
                if (score > bestScore && score >= FUZZY_THRESHOLD) {
                    bestScore = score;
                    bestMatch = faq;
                }
            }
        }

        if (bestMatch) {
            console.log(`FAQ FUZZY match: score ${(bestScore * 100).toFixed(1)}%`);
            return bestMatch.answer;
        }

        return null;
    } catch (error) {
        console.error('Error matching FAQ:', error);
        return null;
    }
}

/**
 * Match incoming message to a service
 */
async function matchService(messageText, businessId) {
    try {
        const { data: services } = await supabaseAdmin
            .from('services')
            .select('*')
            .eq('business_id', businessId)
            .eq('is_active', true);

        if (!services || services.length === 0) return null;

        const normalizedMsg = normalizeText(messageText);

        // Exact match
        for (const service of services) {
            if (normalizeText(service.service_name) === normalizedMsg) {
                return service;
            }
        }

        // Partial match
        for (const service of services) {
            const normalizedName = normalizeText(service.service_name);
            if (normalizedMsg.includes(normalizedName) || normalizedName.includes(normalizedMsg)) {
                return service;
            }
        }

        // Fuzzy match
        let bestMatch = null;
        let bestScore = 0;
        const THRESHOLD = 0.65;
        for (const service of services) {
            const score = fuzzyMatchKeyword(messageText, service.service_name, THRESHOLD);
            if (score > bestScore && score >= THRESHOLD) {
                bestScore = score;
                bestMatch = service;
            }
        }

        return bestMatch;
    } catch (error) {
        console.error('Error matching service:', error);
        return null;
    }
}

/**
 * Process incoming message and generate structured reply
 * 
 * Now returns structured objects instead of plain strings:
 *   { type: 'text', text: '...' }
 *   { type: 'buttons', body: '...', buttons: [...] }
 *   { type: 'list', body: '...', buttonLabel: '...', sections: [...] }
 * 
 * Flow:
 * 1. First message → welcome
 * 2. Outside hours → after-hours
 * 3. Active booking flow → route to flow handler
 * 4. "book" / "booking" / "appointment" / "services" → show services list
 * 5. "cancel booking" → clear booking flow
 * 6. FAQ match → text
 * 7. Service match → buttons (Book Now / Other Services)
 * 8. Default → text
 */
async function processMessage({ messageText, business, botSettings, conversationId, interactionType, interactionId, customerPhone, customerName }) {
    try {
        // 1. Check if first message
        const isFirst = await isFirstMessage(conversationId, business.id);
        if (isFirst && interactionType === 'text') {
            console.log('First message - sending welcome');
            return { type: 'text', text: botSettings.welcome_message };
        }

        // 2. Check working hours
        const withinHours = isWithinWorkingHours(business);
        if (!withinHours) {
            console.log('Outside working hours');
            return { type: 'text', text: botSettings.after_hours_message };
        }

        // 3. Check if there's an active booking flow OR an interactive reply
        const flowResult = await handleBookingFlow({
            conversationId,
            businessId: business.id,
            messageText,
            interactionType: interactionType || 'text',
            interactionId,
            customerPhone,
            customerName
        });

        if (flowResult) {
            console.log('Booking flow handled:', Array.isArray(flowResult) ? `${flowResult.length} messages` : flowResult.type);
            return flowResult;
        }

        // 4. Check booking management actions (cancel / reschedule / view)
        const managementResult = await handleBookingManagement({
            businessId: business.id,
            conversationId,
            customerPhone,
            interactionType: interactionType || 'text',
            interactionId,
            messageText
        });

        if (managementResult) {
            console.log('Booking management handled:', managementResult.type);
            return managementResult;
        }

        // 5. Check for booking/services keywords
        const normalized = normalizeText(messageText);
        if (['book', 'booking', 'appointment', 'services', 'menu'].some(kw => normalized.includes(kw))) {
            console.log('Booking keyword detected - showing services list');
            return await showServicesList(business.id);
        }

        // 6. Cancel booking via text (clear any stale flow)
        if (normalized.includes('cancel') && normalized.includes('booking')) {
            await clearFlow(conversationId);
            return { type: 'text', text: '❌ Booking cancelled. How else can I help you?' };
        }

        // 7. FAQ matching
        const faqAnswer = await matchFAQ(messageText, business.id);
        if (faqAnswer) {
            console.log('FAQ matched');
            return { type: 'text', text: faqAnswer };
        }

        // 8. Service matching → interactive buttons
        const matchedService = await matchService(messageText, business.id);
        if (matchedService) {
            console.log(`Service matched: ${matchedService.service_name}`);
            return {
                type: 'buttons',
                body: `✂ *${matchedService.service_name}*\n⏱ Duration: ${matchedService.duration_minutes} minutes\n💰 Price: $${parseFloat(matchedService.price).toFixed(2)}\n\nWould you like to book this service?`,
                buttons: [
                    { id: `book_${matchedService.id}`, title: '📅 Book Now' },
                    { id: 'other_services', title: '📋 Other Services' }
                ]
            };
        }

        // 9. Default reply
        console.log('No match - default reply');
        return { type: 'text', text: botSettings.default_reply };
    } catch (error) {
        console.error('Error processing message:', error);
        return { type: 'text', text: botSettings.default_reply };
    }
}

module.exports = {
    isWithinWorkingHours,
    isFirstMessage,
    matchFAQ,
    matchService,
    processMessage
};
