/**
 * FAQ Routes
 * 
 * Endpoints for FAQ management.
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const faqController = require('../controllers/faq.controller');

/**
 * @route   GET /api/faq
 * @desc    Get all FAQs for authenticated business
 * @query   active_only=true (optional) - filter only active FAQs
 * @access  Private
 * @returns { faqs: [], count: number }
 */
router.get('/', authenticate, faqController.getAllFAQs);

/**
 * @route   GET /api/faq/:id
 * @desc    Get single FAQ by ID
 * @access  Private
 * @returns { faq: { id, keywords, answer, priority, is_active, ... } }
 */
router.get('/:id', authenticate, faqController.getFAQById);

/**
 * @route   POST /api/faq
 * @desc    Create a new FAQ
 * @access  Private
 * @body    { keywords: string, answer: string, priority?: number, is_active?: boolean }
 * @returns { faq: { id, keywords, answer, ... } }
 */
router.post('/', authenticate, faqController.createFAQ);

/**
 * @route   PUT /api/faq/:id
 * @desc    Update FAQ
 * @access  Private
 * @body    { keywords?: string, answer?: string, priority?: number, is_active?: boolean }
 * @returns { faq: { id, keywords, answer, ... } }
 */
router.put('/:id', authenticate, faqController.updateFAQ);

/**
 * @route   DELETE /api/faq/:id
 * @desc    Delete FAQ permanently
 * @access  Private
 * @returns { message: string }
 */
router.delete('/:id', authenticate, faqController.deleteFAQ);

/**
 * @route   PATCH /api/faq/:id/toggle
 * @desc    Toggle FAQ active status (enable/disable)
 * @access  Private
 * @returns { faq: { id, is_active, ... }, message: string }
 */
router.patch('/:id/toggle', authenticate, faqController.toggleFAQStatus);

module.exports = router;
