/**
 * Service Routes
 * 
 * Endpoints for service management.
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const serviceController = require('../controllers/service.controller');

/**
 * @route   GET /api/service
 * @desc    Get all services for authenticated business
 * @query   active_only=true (optional) - filter only active services
 * @access  Private
 * @returns { services: [], count: number }
 */
router.get('/', authenticate, serviceController.getAllServices);

/**
 * @route   GET /api/service/:id
 * @desc    Get single service by ID
 * @access  Private
 * @returns { service: { id, service_name, duration_minutes, price, is_active, ... } }
 */
router.get('/:id', authenticate, serviceController.getServiceById);

/**
 * @route   POST /api/service
 * @desc    Create a new service
 * @access  Private
 * @body    { service_name: string, duration_minutes: number, price: number, is_active?: boolean }
 * @returns { service: { id, service_name, ... } }
 */
router.post('/', authenticate, serviceController.createService);

/**
 * @route   PUT /api/service/:id
 * @desc    Update service
 * @access  Private
 * @body    { service_name?: string, duration_minutes?: number, price?: number, is_active?: boolean }
 * @returns { service: { id, service_name, ... } }
 */
router.put('/:id', authenticate, serviceController.updateService);

/**
 * @route   DELETE /api/service/:id
 * @desc    Delete service permanently
 * @access  Private
 * @returns { message: string }
 */
router.delete('/:id', authenticate, serviceController.deleteService);

/**
 * @route   PATCH /api/service/:id/toggle
 * @desc    Toggle service active status (enable/disable)
 * @access  Private
 * @returns { service: { id, is_active, ... }, message: string }
 */
router.patch('/:id/toggle', authenticate, serviceController.toggleServiceStatus);

module.exports = router;
