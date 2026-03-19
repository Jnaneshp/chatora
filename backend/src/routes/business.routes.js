/**
 * Business Routes
 * 
 * Endpoints for business profile management.
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const businessController = require('../controllers/business.controller');

/**
 * @route   POST /api/business/create
 * @desc    Create a new business (internal use during signup)
 * @access  Public (but should only be called from auth signup flow)
 * @body    { business_name, business_type, whatsapp_phone_id, working_hours_start, working_hours_end, working_days, timezone }
 */
router.post('/create', businessController.createBusiness);

/**
 * @route   GET /api/business/profile
 * @desc    Get authenticated business profile
 * @access  Private
 * @returns { business: { id, business_name, ... } }
 */
router.get('/profile', authenticate, businessController.getBusinessProfile);

/**
 * @route   PUT /api/business/profile
 * @desc    Update business profile
 * @access  Private
 * @body    { business_name?, business_type?, whatsapp_phone_id?, working_hours_start?, working_hours_end?, working_days?, timezone? }
 * @returns { business: { id, business_name, ... } }
 */
router.put('/profile', authenticate, businessController.updateBusinessProfile);

module.exports = router;
