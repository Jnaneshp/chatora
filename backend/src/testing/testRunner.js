/**
 * Test Runner
 *
 * Simulates real WhatsApp webhook conversations by calling bot logic
 * directly — no external WhatsApp API calls made.
 *
 * Usage:
 *   node src/testing/testRunner.js
 *   npm run test:bot
 *
 * Set TEST_MODE=true in .env to enable debug output.
 */

require('dotenv').config();

const { supabaseAdmin } = require('../config/supabase');
const { processMessage } = require('../services/bot.service');
const { getActiveFlow, clearFlow } = require('../services/booking.flow');
const logger = require('./logger');

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Resolve business and bot settings from DB using phoneNumberId
 */
async function resolveContext(phoneNumberId) {
    const { data: business } = await supabaseAdmin
        .from('businesses')
        .select('*')
        .eq('whatsapp_phone_id', phoneNumberId)
        .single();

    if (!business) {
        // Fallback: use most recent business (for dev convenience)
        const { data: fallback } = await supabaseAdmin
            .from('businesses')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

        if (!fallback) throw new Error('No business found in database');
        console.log(`[testRunner] Using fallback business: ${fallback.business_name}`);
        return await resolveSettingsForBusiness(fallback);
    }

    return await resolveSettingsForBusiness(business);
}

async function resolveSettingsForBusiness(business) {
    const { data: botSettings } = await supabaseAdmin
        .from('bot_settings')
        .select('*')
        .eq('business_id', business.id)
        .single();

    return {
        business,
        botSettings: botSettings || {
            welcome_message: 'Hello! 👋 Welcome. How can I help?',
            default_reply: 'Thanks for your message!',
            after_hours_message: 'We are closed right now.'
        }
    };
}

/**
 * Find or create a test conversation (tagged TEST_ to keep isolated)
 */
async function getOrCreateTestConversation(businessId, customerPhone) {
    const { data: existing } = await supabaseAdmin
        .from('conversations')
        .select('*')
        .eq('business_id', businessId)
        .eq('customer_phone', customerPhone)
        .single();

    if (existing) return existing;

    const { data: created } = await supabaseAdmin
        .from('conversations')
        .insert({
            business_id: businessId,
            customer_phone: customerPhone,
            customer_name: 'Test User',
            last_message_text: '',
            last_message_time: new Date().toISOString(),
            unread_count: 0
        })
        .select()
        .single();

    return created;
}

/**
 * Store a message (incoming) in the messages table
 */
async function storeMessage(conversationId, businessId, text, direction = 'incoming') {
    const { data, error } = await supabaseAdmin
        .from('messages')
        .insert({
            conversation_id: conversationId,
            business_id: businessId,
            direction,
            content: text,
            status: direction === 'incoming' ? 'received' : 'sent'
        })
        .select()
        .single();

    if (error) console.error('[testRunner] storeMessage error:', error.message);
    return data;
}


// ─────────────────────────────────────────────────────────────────────────────
// CORE: simulateMessage
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Simulate a single incoming WhatsApp message through the full bot pipeline.
 *
 * @param {object} params
 * @param {string} params.phoneNumberId   - Business WhatsApp Phone Number ID
 * @param {string} params.customerPhone   - Sender phone number
 * @param {string} params.messageText     - Plain text message (for text messages)
 * @param {string} [params.interactionType] - 'text' | 'button_reply' | 'list_reply'
 * @param {string} [params.interactionId]   - Button/list reply ID
 * @param {boolean} [params.resetConversation] - If true, clears conversation to simulate fresh start
 *
 * @returns {Promise<object>} - { botResponse, conversationId, messagesStored }
 */
async function simulateMessage({
    phoneNumberId,
    customerPhone,
    messageText,
    interactionType = 'text',
    interactionId = null,
    resetConversation = false
}) {
    const { business, botSettings } = await resolveContext(phoneNumberId);

    // Optionally wipe conversation for clean-slate tests
    if (resetConversation) {
        await supabaseAdmin
            .from('conversations')
            .delete()
            .eq('business_id', business.id)
            .eq('customer_phone', customerPhone);

        await clearFlow((await getOrCreateTestConversation(business.id, customerPhone))?.id);
    }

    const conversation = await getOrCreateTestConversation(business.id, customerPhone);
    const conversationId = conversation.id;

    // Store incoming message
    await storeMessage(conversationId, business.id, messageText || interactionId, 'incoming');

    // Update conversation
    await supabaseAdmin
        .from('conversations')
        .update({
            last_message_text: messageText,
            last_message_time: new Date().toISOString(),
            unread_count: (conversation.unread_count || 0) + 1
        })
        .eq('id', conversationId);

    // Run bot logic (no WhatsApp API call)
    const botResponse = await processMessage({
        messageText: messageText || '',
        business,
        botSettings,
        conversationId,
        interactionType,
        interactionId,
        customerPhone,
        customerName: 'Test User'
    });

    // Store outgoing message
    const displayText = botResponse.text || botResponse.body || '[interactive]';
    await storeMessage(conversationId, business.id, displayText, 'outgoing');

    if (process.env.TEST_MODE === 'true') {
        console.log('\n[DEBUG] ─────────────────────────────────');
        console.log(`[DEBUG] IN:  [${interactionType}] ${messageText || interactionId}`);
        console.log(`[DEBUG] OUT: [${botResponse.type}]`, displayText.substring(0, 120));
        if (botResponse.buttons) console.log('[DEBUG] BUTTONS:', botResponse.buttons.map(b => b.title).join(' | '));
        if (botResponse.sections) console.log('[DEBUG] LIST SECTIONS:', botResponse.sections.length);
        console.log('[DEBUG] ─────────────────────────────────\n');
    }

    return { botResponse, conversationId, businessId: business.id };
}

/**
 * Reset test state for a specific customer (clears conversation + booking flow)
 */
async function resetTestUser(phoneNumberId, customerPhone) {
    const { business } = await resolveContext(phoneNumberId);

    const { data: conv } = await supabaseAdmin
        .from('conversations')
        .select('id')
        .eq('business_id', business.id)
        .eq('customer_phone', customerPhone)
        .single();

    if (conv) {
        await clearFlow(conv.id);
        await supabaseAdmin.from('messages').delete().eq('conversation_id', conv.id);
        await supabaseAdmin.from('conversations').delete().eq('id', conv.id);
    }

    // Also remove any test bookings for this phone
    await supabaseAdmin
        .from('bookings')
        .delete()
        .eq('business_id', business.id)
        .eq('customer_phone', customerPhone);
}

module.exports = { simulateMessage, resetTestUser, resolveContext };
