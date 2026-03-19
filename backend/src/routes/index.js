/**
 * Route Aggregator
 * 
 * Combines all route modules and exports as single router.
 */

const express = require('express');
const router = express.Router();

// Import route modules
const authRoutes = require('./auth.routes');
const businessRoutes = require('./business.routes');
const botRoutes = require('./bot.routes');
const faqRoutes = require('./faq.routes');
const serviceRoutes = require('./service.routes');
const bookingRoutes = require('./booking.routes');
const conversationRoutes = require('./conversation.routes');
const messageRoutes = require('./message.routes');
const webhookRoutes = require('./webhook.routes');
const analyticsRoutes = require('./analytics.routes');

// Mount routes
router.use('/auth', authRoutes);
router.use('/business', businessRoutes);
router.use('/bot', botRoutes);
router.use('/faq', faqRoutes);
router.use('/service', serviceRoutes);
router.use('/booking', bookingRoutes);
router.use('/conversation', conversationRoutes);
router.use('/message', messageRoutes);
router.use('/webhook', webhookRoutes);
router.use('/analytics', analyticsRoutes);

// API info endpoint
router.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Business Buddy Chat API',
        version: '1.0.0',
        endpoints: {
            auth: '/api/auth',
            business: '/api/business',
            bot: '/api/bot',
            faq: '/api/faq',
            service: '/api/service',
            booking: '/api/booking',
            conversation: '/api/conversation',
            message: '/api/message',
            webhook: '/api/webhook',
            analytics: '/api/analytics',
            health: '/health'
        }
    });
});

module.exports = router;
