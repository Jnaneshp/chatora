/**
 * Webhook Controller
 * 
 * Handles WhatsApp Cloud API webhook:
 * - GET: Webhook verification
 * - POST: Incoming message processing (text + interactive replies)
 * 
 * Now supports structured responses from bot.service.js:
 * - text → sendTextMessage
 * - buttons → sendInteractiveButtons
 * - list → sendInteractiveList
 */

const { supabaseAdmin } = require('../config/supabase');
const { sendTextMessage, sendInteractiveButtons, sendInteractiveList, markMessageAsRead } = require('../services/whatsapp.service');
const { processMessage } = require('../services/bot.service');

const WEBHOOK_VERIFY_TOKEN = process.env.WEBHOOK_VERIFY_TOKEN;

/**
 * Verify Webhook (GET)
 */
async function verifyWebhook(req, res) {
    try {
        const mode = req.query['hub.mode'];
        const token = req.query['hub.verify_token'];
        const challenge = req.query['hub.challenge'];

        console.log('Webhook verification request:', { mode, token });

        if (mode === 'subscribe' && token === process.env.WEBHOOK_VERIFY_TOKEN) {
            console.log('Webhook verified successfully');
            return res.status(200).send(challenge);
        } else {
            console.error('Webhook verification failed - token mismatch');
            return res.status(403).json({ success: false, error: 'Verification failed' });
        }
    } catch (error) {
        console.error('Webhook verification error:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
}

/**
 * Receive WhatsApp Message (POST)
 */
async function receiveMessage(req, res) {
    try {
        const body = req.body;
        res.status(200).json({ success: true });
        processWebhookAsync(body);
    } catch (error) {
        console.error('Webhook receive error:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
}

/**
 * Parse message content from webhook payload
 * Handles text messages, button replies, and list replies
 */
function parseMessageContent(message) {
    // Interactive button reply
    if (message.type === 'interactive' && message.interactive?.type === 'button_reply') {
        return {
            messageText: message.interactive.button_reply.title,
            interactionType: 'button_reply',
            interactionId: message.interactive.button_reply.id
        };
    }

    // Interactive list reply
    if (message.type === 'interactive' && message.interactive?.type === 'list_reply') {
        return {
            messageText: message.interactive.list_reply.title,
            interactionType: 'list_reply',
            interactionId: message.interactive.list_reply.id
        };
    }

    // Regular text message
    if (message.text?.body) {
        return {
            messageText: message.text.body,
            interactionType: 'text',
            interactionId: null
        };
    }

    // Unsupported message type
    return null;
}

/**
 * Send a structured response via WhatsApp
 * 
 * @param {string} phoneNumberId
 * @param {string} recipientPhone 
 * @param {object} response - { type, text/body/buttons/buttonLabel/sections }
 * @returns {Promise<object>} - send result
 */
async function sendStructuredResponse(phoneNumberId, recipientPhone, response) {
    switch (response.type) {
        case 'buttons':
            return await sendInteractiveButtons(
                phoneNumberId,
                recipientPhone,
                response.body,
                response.buttons
            );

        case 'list':
            return await sendInteractiveList(
                phoneNumberId,
                recipientPhone,
                response.body,
                response.buttonLabel,
                response.sections
            );

        case 'text':
        default:
            return await sendTextMessage(
                phoneNumberId,
                recipientPhone,
                response.text || response.body || 'Sorry, something went wrong.'
            );
    }
}

/**
 * Get display text from a structured response (for DB storage)
 */
function getResponseDisplayText(response) {
    switch (response.type) {
        case 'buttons':
            return response.body;
        case 'list':
            return response.body;
        case 'text':
        default:
            return response.text || response.body || '';
    }
}

/**
 * Process webhook payload asynchronously
 */
async function processWebhookAsync(body) {
    try {
        if (!body.entry || !body.entry[0]?.changes) {
            console.log('Invalid webhook payload - no entry/changes');
            return;
        }

        const change = body.entry[0].changes[0];
        const value = change.value;

        if (!value.messages || value.messages.length === 0) {
            console.log('No messages in webhook payload');
            return;
        }

        const message = value.messages[0];
        const metadata = value.metadata;

        const phoneNumberId = metadata.phone_number_id;
        const customerPhone = message.from;
        const customerName = value.contacts?.[0]?.profile?.name || customerPhone;
        const whatsappMessageId = message.id;

        // Parse message content (text, button reply, or list reply)
        const parsed = parseMessageContent(message);
        if (!parsed) {
            console.log('Non-text/interactive message received, skipping');
            return;
        }

        const { messageText, interactionType, interactionId } = parsed;

        console.log('Processing message:', {
            phoneNumberId,
            customerPhone,
            messageText: messageText?.substring(0, 50),
            interactionType,
            interactionId
        });

        let business;
        let botSettings;

        // ============================================================
        // DEVELOPMENT MODE
        // ============================================================
        if (process.env.NODE_ENV === 'development') {
            console.log('[DEV MODE] Development mode active');

            const envPhoneId = String(process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
            const incomingPhoneId = String(phoneNumberId).trim();

            if (incomingPhoneId !== envPhoneId) {
                console.log('[DEV MODE] Ignoring message from unknown phone_number_id:', incomingPhoneId);
                return;
            }

            console.log('[DEV MODE] Test phone number matched. Fetching real DB data...');

            const { data: dbBusiness } = await supabaseAdmin
                .from('businesses')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(1)
                .single();

            if (dbBusiness) {
                business = dbBusiness;
                console.log('[DEV MODE] Using real business from DB:', business.business_name);
            } else {
                business = {
                    id: 'dev-test-business',
                    business_name: 'Test Business (Dev)',
                    whatsapp_phone_id: incomingPhoneId,
                    bot_active: true,
                    working_hours_start: '09:00',
                    working_hours_end: '21:00',
                    working_days: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
                    trial_end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                    subscription_status: 'trial'
                };
            }

            const { data: dbBotSettings } = await supabaseAdmin
                .from('bot_settings')
                .select('*')
                .eq('business_id', business.id)
                .single();

            if (dbBotSettings) {
                botSettings = dbBotSettings;
            } else {
                botSettings = {
                    welcome_message: 'Hi there! 👋 Welcome to our business. How can I help you today?',
                    default_reply: 'Thanks for your message! Our team will get back to you shortly.',
                    after_hours_message: 'We are currently closed. We will respond when we reopen!'
                };
            }

            // Find or create conversation
            let conversation;
            const { data: existingConv } = await supabaseAdmin
                .from('conversations')
                .select('*')
                .eq('business_id', business.id)
                .eq('customer_phone', customerPhone)
                .single();

            if (existingConv) {
                conversation = existingConv;
                await supabaseAdmin
                    .from('conversations')
                    .update({
                        last_message_text: messageText,
                        last_message_time: new Date().toISOString(),
                        unread_count: existingConv.unread_count + 1
                    })
                    .eq('id', existingConv.id);
            } else {
                const { data: newConv } = await supabaseAdmin
                    .from('conversations')
                    .insert([{
                        business_id: business.id,
                        customer_phone: customerPhone,
                        customer_name: customerName,
                        last_message_text: messageText,
                        last_message_time: new Date().toISOString(),
                        unread_count: 1
                    }])
                    .select()
                    .single();
                conversation = newConv;
            }

            // Store incoming message
            await supabaseAdmin
                .from('messages')
                .insert([{
                    conversation_id: conversation.id,
                    business_id: business.id,
                    direction: 'incoming',
                    content: messageText,
                    whatsapp_message_id: whatsappMessageId,
                    status: 'received'
                }]);

            // Process through bot logic (now returns structured response)
            const botResponse = await processMessage({
                messageText,
                business,
                botSettings,
                conversationId: conversation.id,
                interactionType,
                interactionId,
                customerPhone,
                customerName
            });

            console.log('[DEV MODE] Bot response type:', Array.isArray(botResponse) ? `array[${botResponse.length}]` : botResponse.type);

            // Send response(s) — may be an array for multi-message replies
            const responses = Array.isArray(botResponse) ? botResponse : [botResponse];
            let lastDisplayText = '';

            for (const resp of responses) {
                const sendResult = await sendStructuredResponse(incomingPhoneId, customerPhone, resp);
                if (!sendResult.success) {
                    console.error('[DEV MODE] Failed to send WhatsApp message:', sendResult.error);
                    continue;
                }
                const displayText = getResponseDisplayText(resp);
                lastDisplayText = displayText;
                await supabaseAdmin.from('messages').insert([{
                    conversation_id: conversation.id,
                    business_id: business.id,
                    direction: 'outgoing',
                    content: displayText,
                    whatsapp_message_id: sendResult.messageId,
                    status: 'sent'
                }]);
            }

            await supabaseAdmin.from('conversations').update({
                last_message_text: lastDisplayText,
                last_message_time: new Date().toISOString()
            }).eq('id', conversation.id);

            console.log('[DEV MODE] Processing complete');
            await markMessageAsRead(incomingPhoneId, whatsappMessageId);
            return;
        }

        // ============================================================
        // PRODUCTION MODE
        // ============================================================

        const { data: dbBusiness, error: businessError } = await supabaseAdmin
            .from('businesses')
            .select('*')
            .eq('whatsapp_phone_id', phoneNumberId)
            .single();

        if (businessError || !dbBusiness) {
            console.error('Business not found for phone_number_id:', phoneNumberId);
            return;
        }

        business = dbBusiness;

        if (!business.bot_active) {
            console.log('Bot is disabled for business:', business.id);
            return;
        }

        const now = new Date();
        const trialEnd = new Date(business.trial_end_date);
        if (now >= trialEnd && business.subscription_status !== 'active') {
            console.log('Trial expired and no paid subscription');
            return;
        }

        const { data: dbBotSettings } = await supabaseAdmin
            .from('bot_settings')
            .select('*')
            .eq('business_id', business.id)
            .single();

        if (!dbBotSettings) {
            console.error('Bot settings not found for business:', business.id);
            return;
        }

        botSettings = dbBotSettings;

        // Find or create conversation
        let conversation;
        const { data: existingConv } = await supabaseAdmin
            .from('conversations')
            .select('*')
            .eq('business_id', business.id)
            .eq('customer_phone', customerPhone)
            .single();

        if (existingConv) {
            conversation = existingConv;
            await supabaseAdmin
                .from('conversations')
                .update({
                    last_message_text: messageText,
                    last_message_time: new Date().toISOString(),
                    unread_count: existingConv.unread_count + 1
                })
                .eq('id', existingConv.id);
        } else {
            const { data: newConv } = await supabaseAdmin
                .from('conversations')
                .insert([{
                    business_id: business.id,
                    customer_phone: customerPhone,
                    customer_name: customerName,
                    last_message_text: messageText,
                    last_message_time: new Date().toISOString(),
                    unread_count: 1
                }])
                .select()
                .single();
            conversation = newConv;
        }

        // Store incoming message
        await supabaseAdmin
            .from('messages')
            .insert([{
                conversation_id: conversation.id,
                business_id: business.id,
                direction: 'incoming',
                content: messageText,
                whatsapp_message_id: whatsappMessageId,
                status: 'received'
            }]);

        // Process through bot logic (structured response)
        const botResponse = await processMessage({
            messageText,
            business,
            botSettings,
            conversationId: conversation.id,
            interactionType,
            interactionId,
            customerPhone,
            customerName
        });

        // Send response(s) — may be array for multi-message replies
        const responses = Array.isArray(botResponse) ? botResponse : [botResponse];
        let lastDisplayText = '';

        for (const resp of responses) {
            const sendResult = await sendStructuredResponse(phoneNumberId, customerPhone, resp);
            if (!sendResult.success) {
                console.error('Failed to send WhatsApp message:', sendResult.error);
                continue;
            }
            const displayText = getResponseDisplayText(resp);
            lastDisplayText = displayText;
            await supabaseAdmin.from('messages').insert([{
                conversation_id: conversation.id,
                business_id: business.id,
                direction: 'outgoing',
                content: displayText,
                whatsapp_message_id: sendResult.messageId,
                status: 'sent'
            }]);
        }

        await supabaseAdmin.from('conversations').update({
            last_message_text: lastDisplayText,
            last_message_time: new Date().toISOString()
        }).eq('id', conversation.id);

        console.log('Processing complete');
        await markMessageAsRead(phoneNumberId, whatsappMessageId);
    } catch (error) {
        console.error('Async webhook processing error:', error);
    }
}

module.exports = {
    verifyWebhook,
    receiveMessage
};
