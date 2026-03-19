/**
 * Conversation Routes
 * 
 * Endpoints for conversation management.
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const conversationController = require('../controllers/conversation.controller');

/**
 * @route   GET /api/conversation
 * @desc    Get all conversations for authenticated business
 * @query   page=1 (optional) - page number
 * @query   limit=20 (optional) - items per page (max 100)
 * @access  Private
 * @returns { conversations: [], pagination: { page, limit, total, totalPages } }
 */
router.get('/', authenticate, conversationController.getAllConversations);

/**
 * @route   GET /api/conversation/:id
 * @desc    Get single conversation with messages
 * @access  Private
 * @returns { conversation: {}, messages: [] }
 */
router.get('/:id', authenticate, conversationController.getConversationById);

/**
 * @route   GET /api/conversation/phone/:phone
 * @desc    Get conversation by customer phone number
 * @access  Private
 * @returns { conversation: {}, messages: [] }
 */
router.get('/phone/:phone', authenticate, conversationController.getConversationByPhone);

module.exports = router;
