/**
 * Bot Settings Routes
 * 
 * Endpoints for bot configuration management.
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const botController = require('../controllers/bot.controller');

/**
 * @route   GET /api/bot/settings
 * @desc    Get bot settings for authenticated business
 * @access  Private
 * @returns { settings: { welcome_message, default_reply, after_hours_message } }
 */
router.get('/settings', authenticate, botController.getBotSettings);

/**
 * @route   PUT /api/bot/settings
 * @desc    Update bot settings (can update one or multiple messages)
 * @access  Private
 * @body    { welcome_message?, default_reply?, after_hours_message? }
 * @returns { settings: { welcome_message, default_reply, after_hours_message } }
 */
router.put('/settings', authenticate, botController.updateBotSettings);

/**
 * @route   PUT /api/bot/settings/welcome
 * @desc    Update welcome message only
 * @access  Private
 * @body    { welcome_message: string }
 * @returns { settings: { welcome_message, default_reply, after_hours_message } }
 */
router.put('/settings/welcome', authenticate, botController.updateWelcomeMessage);

/**
 * @route   PUT /api/bot/settings/default
 * @desc    Update default reply only
 * @access  Private
 * @body    { default_reply: string }
 * @returns { settings: { welcome_message, default_reply, after_hours_message } }
 */
router.put('/settings/default', authenticate, botController.updateDefaultReply);

/**
 * @route   PUT /api/bot/settings/after-hours
 * @desc    Update after-hours message only
 * @access  Private
 * @body    { after_hours_message: string }
 * @returns { settings: { welcome_message, default_reply, after_hours_message } }
 */
router.put('/settings/after-hours', authenticate, botController.updateAfterHoursMessage);

module.exports = router;
