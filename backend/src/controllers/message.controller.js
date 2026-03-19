/**
 * Message Controller
 * 
 * Handles message operations (read-only):
 * - Get messages for a conversation
 * - Get messages with pagination
 */

const { supabaseAdmin } = require('../config/supabase');

/**
 * Get Messages for Conversation
 * 
 * Returns all messages for a specific conversation.
 * Supports pagination and sorting by created_at asc (chronological order).
 * 
 * @route GET /api/message/conversation/:conversationId
 * @query page=1 (optional) - page number, default 1
 * @query limit=50 (optional) - items per page, default 50, max 200
 * @access Private
 */
async function getMessagesByConversation(req, res) {
    try {
        const businessId = req.business.id;
        const { conversationId } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 50, 200);
        const offset = (page - 1) * limit;

        // Verify conversation belongs to business
        const { data: conversation } = await supabaseAdmin
            .from('conversations')
            .select('id')
            .eq('id', conversationId)
            .eq('business_id', businessId)
            .single();

        if (!conversation) {
            return res.status(404).json({
                success: false,
                error: 'Conversation not found'
            });
        }

        // Get total count
        const { count, error: countError } = await supabaseAdmin
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('conversation_id', conversationId)
            .eq('business_id', businessId);

        if (countError) {
            console.error('Error counting messages:', countError);
        }

        // Get messages with pagination
        const { data: messages, error } = await supabaseAdmin
            .from('messages')
            .select('*')
            .eq('conversation_id', conversationId)
            .eq('business_id', businessId)
            .order('created_at', { ascending: true })
            .range(offset, offset + limit - 1);

        if (error) {
            console.error('Error fetching messages:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch messages'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                messages,
                pagination: {
                    page,
                    limit,
                    total: count || 0,
                    totalPages: Math.ceil((count || 0) / limit)
                }
            }
        });
    } catch (error) {
        console.error('Get messages error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Get Recent Messages
 * 
 * Returns recent messages across all conversations for the business.
 * Useful for dashboard/overview.
 * 
 * @route GET /api/message/recent
 * @query limit=20 (optional) - number of recent messages, default 20, max 100
 * @access Private
 */
async function getRecentMessages(req, res) {
    try {
        const businessId = req.business.id;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);

        const { data: messages, error } = await supabaseAdmin
            .from('messages')
            .select('*, conversations(customer_name, customer_phone)')
            .eq('business_id', businessId)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) {
            console.error('Error fetching recent messages:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch recent messages'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                messages,
                count: messages.length
            }
        });
    } catch (error) {
        console.error('Get recent messages error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Send Message
 * 
 * Sends a WhatsApp message to a customer and stores it in DB.
 * 
 * @route POST /api/message/send
 * @body { conversationId, message }
 * @access Private
 */
async function sendMessage(req, res) {
    try {
        const businessId = req.business.id;
        const { conversationId, message } = req.body;

        if (!conversationId || !message) {
            return res.status(400).json({
                success: false,
                error: 'conversationId and message are required'
            });
        }

        // Get conversation to find customer phone
        const { data: conversation, error: convError } = await supabaseAdmin
            .from('conversations')
            .select('*')
            .eq('id', conversationId)
            .eq('business_id', businessId)
            .single();

        if (convError || !conversation) {
            return res.status(404).json({
                success: false,
                error: 'Conversation not found'
            });
        }

        // Get business phone number ID
        const { data: botSettings } = await supabaseAdmin
            .from('bot_settings')
            .select('whatsapp_phone_id')
            .eq('business_id', businessId)
            .single();

        const phoneNumberId = botSettings?.whatsapp_phone_id || process.env.WHATSAPP_PHONE_NUMBER_ID;

        if (!phoneNumberId) {
            return res.status(400).json({
                success: false,
                error: 'WhatsApp phone number ID not configured'
            });
        }

        // Send via WhatsApp Cloud API
        const { sendTextMessage } = require('../services/whatsapp.service');
        const waResult = await sendTextMessage(phoneNumberId, conversation.customer_phone, message);

        if (!waResult.success) {
            return res.status(500).json({
                success: false,
                error: 'Failed to send WhatsApp message',
                details: waResult.error
            });
        }

        // Store message in DB
        const { data: newMessage, error: msgError } = await supabaseAdmin
            .from('messages')
            .insert({
                conversation_id: conversationId,
                business_id: businessId,
                content: message,
                direction: 'outgoing',
                message_type: 'text',
                whatsapp_message_id: waResult.messageId,
            })
            .select()
            .single();

        if (msgError) {
            console.error('Error storing sent message:', msgError);
        }

        // Update conversation last message
        await supabaseAdmin
            .from('conversations')
            .update({
                last_message_text: message,
                last_message_time: new Date().toISOString(),
            })
            .eq('id', conversationId);

        return res.status(200).json({
            success: true,
            data: { message: newMessage },
            message: 'Message sent successfully'
        });
    } catch (error) {
        console.error('Send message error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

module.exports = {
    getMessagesByConversation,
    getRecentMessages,
    sendMessage
};

