/**
 * Webhook Routes
 * 
 * WhatsApp Cloud API webhook endpoints.
 */

const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhook.controller');

/**
 * @route   GET /api/webhook/whatsapp
 * @desc    Verify webhook (WhatsApp setup)
 * @query   hub.mode=subscribe
 * @query   hub.verify_token=<WEBHOOK_VERIFY_TOKEN>
 * @query   hub.challenge=<challenge_string>
 * @access  Public
 * @returns challenge string if verified
 */
router.get('/whatsapp', webhookController.verifyWebhook);

/**
 * @route   POST /api/webhook/whatsapp
 * @desc    Receive incoming WhatsApp messages
 * @access  Public
 * @body    WhatsApp webhook payload
 * @returns { success: true }
 */
router.post('/whatsapp', webhookController.receiveMessage);

module.exports = router;
