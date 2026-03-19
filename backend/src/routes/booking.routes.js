/**
 * Booking Routes
 * 
 * Endpoints for booking management.
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const bookingController = require('../controllers/booking.controller');

/**
 * @route   GET /api/booking
 * @desc    Get all bookings for authenticated business
 * @query   date=YYYY-MM-DD (optional) - filter by date
 * @query   status=pending|confirmed|completed|cancelled (optional) - filter by status
 * @query   customer_phone=+1234567890 (optional) - filter by customer phone
 * @access  Private
 * @returns { bookings: [], count: number }
 */
router.get('/', authenticate, bookingController.getAllBookings);

/**
 * @route   GET /api/booking/:id
 * @desc    Get single booking by ID
 * @access  Private
 * @returns { booking: { id, customer_name, service, ... } }
 */
router.get('/:id', authenticate, bookingController.getBookingById);

/**
 * @route   POST /api/booking
 * @desc    Create a new booking
 * @access  Private
 * @body    { service_id?, customer_name: string, customer_phone: string, booking_date: string, booking_time: string, status?: string, notes?: string }
 * @returns { booking: { id, customer_name, ... } }
 */
router.post('/', authenticate, bookingController.createBooking);

/**
 * @route   PUT /api/booking/:id
 * @desc    Update booking
 * @access  Private
 * @body    { service_id?, customer_name?, customer_phone?, booking_date?, booking_time?, status?, notes? }
 * @returns { booking: { id, customer_name, ... } }
 */
router.put('/:id', authenticate, bookingController.updateBooking);

/**
 * @route   DELETE /api/booking/:id
 * @desc    Delete booking permanently
 * @access  Private
 * @returns { message: string }
 */
router.delete('/:id', authenticate, bookingController.deleteBooking);

/**
 * @route   PATCH /api/booking/:id/status
 * @desc    Update booking status
 * @access  Private
 * @body    { status: 'pending' | 'confirmed' | 'completed' | 'cancelled' }
 * @returns { booking: { id, status, ... }, message: string }
 */
router.patch('/:id/status', authenticate, bookingController.updateBookingStatus);

module.exports = router;
