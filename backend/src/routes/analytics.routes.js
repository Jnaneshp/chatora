/**
 * Analytics Routes
 * 
 * Endpoints for business analytics and reporting.
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const analyticsController = require('../controllers/analytics.controller');

/**
 * @route   GET /api/analytics/dashboard
 * @desc    Get summary stats for dashboard
 * @access  Private
 */
router.get('/dashboard', authenticate, analyticsController.getDashboardStats);

/**
 * @route   GET /api/analytics/messages
 * @desc    Get daily message counts (last 7 days)
 * @access  Private
 */
router.get('/messages', authenticate, analyticsController.getMessageAnalytics);

/**
 * @route   GET /api/analytics/bookings
 * @desc    Get booking analytics by status
 * @access  Private
 */
router.get('/bookings', authenticate, analyticsController.getBookingAnalytics);

module.exports = router;
