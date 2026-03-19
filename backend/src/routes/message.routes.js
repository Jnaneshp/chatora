/**
 * Message Routes
 * 
 * Endpoints for message viewing (read-only).
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const messageController = require('../controllers/message.controller');

/**
 * @route   GET /api/message/conversation/:conversationId
 * @desc    Get all messages for a specific conversation
 * @query   page=1 (optional) - page number
 * @query   limit=50 (optional) - items per page (max 200)
 * @access  Private
 * @returns { messages: [], pagination: { page, limit, total, totalPages } }
 */
router.get('/conversation/:conversationId', authenticate, messageController.getMessagesByConversation);

/**
 * @route   GET /api/message/recent
 * @desc    Get recent messages across all conversations
 * @query   limit=20 (optional) - number of messages (max 100)
 * @access  Private
 * @returns { messages: [], count: number }
 */
router.get('/recent', authenticate, messageController.getRecentMessages);

/**
 * @route   POST /api/message/send
 * @desc    Send a WhatsApp message to a customer
 * @body    { conversationId, message }
 * @access  Private
 */
router.post('/send', authenticate, messageController.sendMessage);

module.exports = router;
