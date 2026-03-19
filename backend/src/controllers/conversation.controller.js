/**
 * Conversation Controller
 * 
 * Handles conversation operations:
 * - Get all conversations for business
 * - Get single conversation with messages
 * - Get conversation by customer phone
 */

const { supabaseAdmin } = require('../config/supabase');

/**
 * Get All Conversations
 * 
 * Returns all conversations for the authenticated business.
 * Supports pagination and sorting by last_message_time desc.
 * 
 * @route GET /api/conversation
 * @query page=1 (optional) - page number, default 1
 * @query limit=20 (optional) - items per page, default 20, max 100
 * @access Private
 */
async function getAllConversations(req, res) {
    try {
        const businessId = req.business.id;
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;

        // Get total count
        const { count, error: countError } = await supabaseAdmin
            .from('conversations')
            .select('*', { count: 'exact', head: true })
            .eq('business_id', businessId);

        if (countError) {
            console.error('Error counting conversations:', countError);
            return res.status(500).json({
                success: false,
                error: 'Failed to count conversations'
            });
        }

        // Get conversations with pagination
        const { data: conversations, error } = await supabaseAdmin
            .from('conversations')
            .select('*')
            .eq('business_id', businessId)
            .order('last_message_time', { ascending: false, nullsFirst: false })
            .range(offset, offset + limit - 1);

        if (error) {
            console.error('Error fetching conversations:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch conversations'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                conversations,
                pagination: {
                    page,
                    limit,
                    total: count || 0,
                    totalPages: Math.ceil((count || 0) / limit)
                }
            }
        });
    } catch (error) {
        console.error('Get conversations error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Get Conversation by ID
 * 
 * Returns a specific conversation with its messages.
 * 
 * @route GET /api/conversation/:id
 * @access Private
 */
async function getConversationById(req, res) {
    try {
        const businessId = req.business.id;
        const { id } = req.params;

        // Get conversation
        const { data: conversation, error: convError } = await supabaseAdmin
            .from('conversations')
            .select('*')
            .eq('id', id)
            .eq('business_id', businessId)
            .single();

        if (convError || !conversation) {
            return res.status(404).json({
                success: false,
                error: 'Conversation not found'
            });
        }

        // Get messages for this conversation
        const { data: messages, error: msgError } = await supabaseAdmin
            .from('messages')
            .select('*')
            .eq('conversation_id', id)
            .eq('business_id', businessId)
            .order('created_at', { ascending: true });

        if (msgError) {
            console.error('Error fetching messages:', msgError);
            // Don't fail if messages fetch fails
        }

        return res.status(200).json({
            success: true,
            data: {
                conversation,
                messages: messages || []
            }
        });
    } catch (error) {
        console.error('Get conversation by ID error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Get Conversation by Customer Phone
 * 
 * Returns a conversation for a specific customer phone number.
 * 
 * @route GET /api/conversation/phone/:phone
 * @access Private
 */
async function getConversationByPhone(req, res) {
    try {
        const businessId = req.business.id;
        const { phone } = req.params;

        // Get conversation
        const { data: conversation, error: convError } = await supabaseAdmin
            .from('conversations')
            .select('*')
            .eq('business_id', businessId)
            .eq('customer_phone', phone)
            .single();

        if (convError || !conversation) {
            return res.status(404).json({
                success: false,
                error: 'Conversation not found for this phone number'
            });
        }

        // Get messages for this conversation
        const { data: messages, error: msgError } = await supabaseAdmin
            .from('messages')
            .select('*')
            .eq('conversation_id', conversation.id)
            .eq('business_id', businessId)
            .order('created_at', { ascending: true });

        if (msgError) {
            console.error('Error fetching messages:', msgError);
        }

        return res.status(200).json({
            success: true,
            data: {
                conversation,
                messages: messages || []
            }
        });
    } catch (error) {
        console.error('Get conversation by phone error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

module.exports = {
    getAllConversations,
    getConversationById,
    getConversationByPhone
};
