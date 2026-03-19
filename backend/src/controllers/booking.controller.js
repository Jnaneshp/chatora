/**
 * Booking Controller
 * 
 * Handles booking operations:
 * - Create booking
 * - Get all bookings
 * - Get single booking
 * - Update booking
 * - Delete booking
 * - Update booking status
 */

const { supabaseAdmin } = require('../config/supabase');

/**
 * Get All Bookings
 * 
 * Returns all bookings for the authenticated business.
 * Supports filtering by date, status, and customer phone.
 * 
 * @route GET /api/booking
 * @access Private
 */
async function getAllBookings(req, res) {
    try {
        const businessId = req.business.id;
        const { date, status, customer_phone } = req.query;

        let query = supabaseAdmin
            .from('bookings')
            .select('*, services(service_name)')
            .eq('business_id', businessId)
            .order('booking_date', { ascending: true })
            .order('booking_time', { ascending: true });

        // Filter by date if provided
        if (date) {
            query = query.eq('booking_date', date);
        }

        // Filter by status if provided
        if (status) {
            query = query.eq('status', status);
        }

        // Filter by customer phone if provided
        if (customer_phone) {
            query = query.eq('customer_phone', customer_phone);
        }

        const { data: bookings, error } = await query;

        if (error) {
            console.error('Error fetching bookings:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch bookings'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                bookings,
                count: bookings.length
            }
        });
    } catch (error) {
        console.error('Get bookings error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Get Single Booking
 * 
 * Returns a specific booking by ID.
 * 
 * @route GET /api/booking/:id
 * @access Private
 */
async function getBookingById(req, res) {
    try {
        const businessId = req.business.id;
        const { id } = req.params;

        const { data: booking, error } = await supabaseAdmin
            .from('bookings')
            .select('*, services(service_name, duration_minutes, price)')
            .eq('id', id)
            .eq('business_id', businessId)
            .single();

        if (error || !booking) {
            return res.status(404).json({
                success: false,
                error: 'Booking not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: { booking }
        });
    } catch (error) {
        console.error('Get booking by ID error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Create Booking
 * 
 * Creates a new booking for the authenticated business.
 * 
 * @route POST /api/booking
 * @access Private
 */
async function createBooking(req, res) {
    try {
        const businessId = req.business.id;
        const {
            service_id,
            customer_name,
            customer_phone,
            booking_date,
            booking_time,
            status,
            notes
        } = req.body;

        // Validate required fields
        if (!customer_name || !customer_phone || !booking_date || !booking_time) {
            return res.status(400).json({
                success: false,
                error: 'Customer name, phone, date, and time are required'
            });
        }

        // Validate service_id if provided
        if (service_id) {
            const { data: service } = await supabaseAdmin
                .from('services')
                .select('id')
                .eq('id', service_id)
                .eq('business_id', businessId)
                .single();

            if (!service) {
                return res.status(400).json({
                    success: false,
                    error: 'Invalid service ID'
                });
            }
        }

        // Create booking
        const { data: booking, error } = await supabaseAdmin
            .from('bookings')
            .insert([
                {
                    business_id: businessId,
                    service_id: service_id || null,
                    customer_name: customer_name.trim(),
                    customer_phone: customer_phone.trim(),
                    booking_date,
                    booking_time,
                    status: status || 'pending',
                    notes: notes ? notes.trim() : null
                }
            ])
            .select('*, services(service_name)')
            .single();

        if (error) {
            console.error('Error creating booking:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to create booking'
            });
        }

        return res.status(201).json({
            success: true,
            data: { booking },
            message: 'Booking created successfully'
        });
    } catch (error) {
        console.error('Create booking error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Update Booking
 * 
 * Updates an existing booking.
 * 
 * @route PUT /api/booking/:id
 * @access Private
 */
async function updateBooking(req, res) {
    try {
        const businessId = req.business.id;
        const { id } = req.params;
        const {
            service_id,
            customer_name,
            customer_phone,
            booking_date,
            booking_time,
            status,
            notes
        } = req.body;

        // Build update object
        const updates = {};

        if (service_id !== undefined) {
            if (service_id) {
                // Validate service belongs to business
                const { data: service } = await supabaseAdmin
                    .from('services')
                    .select('id')
                    .eq('id', service_id)
                    .eq('business_id', businessId)
                    .single();

                if (!service) {
                    return res.status(400).json({
                        success: false,
                        error: 'Invalid service ID'
                    });
                }
            }
            updates.service_id = service_id;
        }

        if (customer_name !== undefined) {
            if (!customer_name.trim()) {
                return res.status(400).json({
                    success: false,
                    error: 'Customer name cannot be empty'
                });
            }
            updates.customer_name = customer_name.trim();
        }

        if (customer_phone !== undefined) {
            if (!customer_phone.trim()) {
                return res.status(400).json({
                    success: false,
                    error: 'Customer phone cannot be empty'
                });
            }
            updates.customer_phone = customer_phone.trim();
        }

        if (booking_date !== undefined) updates.booking_date = booking_date;
        if (booking_time !== undefined) updates.booking_time = booking_time;
        if (status !== undefined) updates.status = status;
        if (notes !== undefined) updates.notes = notes ? notes.trim() : null;

        // Check if there are any updates
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No fields to update'
            });
        }

        // Update booking
        const { data: booking, error } = await supabaseAdmin
            .from('bookings')
            .update(updates)
            .eq('id', id)
            .eq('business_id', businessId)
            .select('*, services(service_name)')
            .single();

        if (error || !booking) {
            console.error('Error updating booking:', error);
            return res.status(404).json({
                success: false,
                error: 'Booking not found or update failed'
            });
        }

        return res.status(200).json({
            success: true,
            data: { booking },
            message: 'Booking updated successfully'
        });
    } catch (error) {
        console.error('Update booking error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Delete Booking
 * 
 * Deletes a booking permanently.
 * 
 * @route DELETE /api/booking/:id
 * @access Private
 */
async function deleteBooking(req, res) {
    try {
        const businessId = req.business.id;
        const { id } = req.params;

        const { error } = await supabaseAdmin
            .from('bookings')
            .delete()
            .eq('id', id)
            .eq('business_id', businessId);

        if (error) {
            console.error('Error deleting booking:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to delete booking'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Booking deleted successfully'
        });
    } catch (error) {
        console.error('Delete booking error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Update Booking Status
 * 
 * Updates only the status of a booking.
 * 
 * @route PATCH /api/booking/:id/status
 * @access Private
 */
async function updateBookingStatus(req, res) {
    try {
        const businessId = req.business.id;
        const { id } = req.params;
        const { status } = req.body;

        if (!status) {
            return res.status(400).json({
                success: false,
                error: 'Status is required'
            });
        }

        // Validate status value
        const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                error: `Status must be one of: ${validStatuses.join(', ')}`
            });
        }

        const { data: booking, error } = await supabaseAdmin
            .from('bookings')
            .update({ status })
            .eq('id', id)
            .eq('business_id', businessId)
            .select('*, services(service_name)')
            .single();

        if (error || !booking) {
            console.error('Error updating booking status:', error);
            return res.status(404).json({
                success: false,
                error: 'Booking not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: { booking },
            message: `Booking status updated to ${status}`
        });
    } catch (error) {
        console.error('Update booking status error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

module.exports = {
    getAllBookings,
    getBookingById,
    createBooking,
    updateBooking,
    deleteBooking,
    updateBookingStatus
};
