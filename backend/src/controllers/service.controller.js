/**
 * Service Controller
 * 
 * Handles service operations:
 * - Create service
 * - Get all services
 * - Get single service
 * - Update service
 * - Delete service
 * - Toggle active status
 */

const { supabaseAdmin } = require('../config/supabase');

/**
 * Get All Services
 * 
 * Returns all services for the authenticated business.
 * Optionally filter by active status.
 * 
 * @route GET /api/service
 * @access Private
 */
async function getAllServices(req, res) {
    try {
        const businessId = req.business.id;
        const { active_only } = req.query;

        let query = supabaseAdmin
            .from('services')
            .select('*')
            .eq('business_id', businessId)
            .order('created_at', { ascending: true });

        // Filter by active status if requested
        if (active_only === 'true') {
            query = query.eq('is_active', true);
        }

        const { data: services, error } = await query;

        if (error) {
            console.error('Error fetching services:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch services'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                services,
                count: services.length
            }
        });
    } catch (error) {
        console.error('Get services error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Get Single Service
 * 
 * Returns a specific service by ID.
 * 
 * @route GET /api/service/:id
 * @access Private
 */
async function getServiceById(req, res) {
    try {
        const businessId = req.business.id;
        const { id } = req.params;

        const { data: service, error } = await supabaseAdmin
            .from('services')
            .select('*')
            .eq('id', id)
            .eq('business_id', businessId)
            .single();

        if (error || !service) {
            return res.status(404).json({
                success: false,
                error: 'Service not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: { service }
        });
    } catch (error) {
        console.error('Get service by ID error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Create Service
 * 
 * Creates a new service for the authenticated business.
 * 
 * @route POST /api/service
 * @access Private
 */
async function createService(req, res) {
    try {
        const businessId = req.business.id;
        const { service_name, duration_minutes, price, is_active } = req.body;

        // Validate required fields
        if (!service_name || !duration_minutes || price === undefined) {
            return res.status(400).json({
                success: false,
                error: 'Service name, duration, and price are required'
            });
        }

        // Validate duration and price
        if (duration_minutes <= 0) {
            return res.status(400).json({
                success: false,
                error: 'Duration must be greater than 0'
            });
        }

        if (price < 0) {
            return res.status(400).json({
                success: false,
                error: 'Price cannot be negative'
            });
        }

        // Create service
        const { data: service, error } = await supabaseAdmin
            .from('services')
            .insert([
                {
                    business_id: businessId,
                    service_name: service_name.trim(),
                    duration_minutes: parseInt(duration_minutes),
                    price: parseFloat(price),
                    is_active: is_active !== undefined ? is_active : true
                }
            ])
            .select()
            .single();

        if (error) {
            console.error('Error creating service:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to create service'
            });
        }

        return res.status(201).json({
            success: true,
            data: { service },
            message: 'Service created successfully'
        });
    } catch (error) {
        console.error('Create service error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Update Service
 * 
 * Updates an existing service.
 * 
 * @route PUT /api/service/:id
 * @access Private
 */
async function updateService(req, res) {
    try {
        const businessId = req.business.id;
        const { id } = req.params;
        const { service_name, duration_minutes, price, is_active } = req.body;

        // Build update object
        const updates = {};

        if (service_name !== undefined) {
            if (!service_name.trim()) {
                return res.status(400).json({
                    success: false,
                    error: 'Service name cannot be empty'
                });
            }
            updates.service_name = service_name.trim();
        }

        if (duration_minutes !== undefined) {
            if (duration_minutes <= 0) {
                return res.status(400).json({
                    success: false,
                    error: 'Duration must be greater than 0'
                });
            }
            updates.duration_minutes = parseInt(duration_minutes);
        }

        if (price !== undefined) {
            if (price < 0) {
                return res.status(400).json({
                    success: false,
                    error: 'Price cannot be negative'
                });
            }
            updates.price = parseFloat(price);
        }

        if (is_active !== undefined) updates.is_active = is_active;

        // Check if there are any updates
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No fields to update'
            });
        }

        // Update service
        const { data: service, error } = await supabaseAdmin
            .from('services')
            .update(updates)
            .eq('id', id)
            .eq('business_id', businessId)
            .select()
            .single();

        if (error || !service) {
            console.error('Error updating service:', error);
            return res.status(404).json({
                success: false,
                error: 'Service not found or update failed'
            });
        }

        return res.status(200).json({
            success: true,
            data: { service },
            message: 'Service updated successfully'
        });
    } catch (error) {
        console.error('Update service error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Delete Service
 * 
 * Deletes a service permanently.
 * 
 * @route DELETE /api/service/:id
 * @access Private
 */
async function deleteService(req, res) {
    try {
        const businessId = req.business.id;
        const { id } = req.params;

        const { error } = await supabaseAdmin
            .from('services')
            .delete()
            .eq('id', id)
            .eq('business_id', businessId);

        if (error) {
            console.error('Error deleting service:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to delete service'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Service deleted successfully'
        });
    } catch (error) {
        console.error('Delete service error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Toggle Service Active Status
 * 
 * Enables or disables a service.
 * 
 * @route PATCH /api/service/:id/toggle
 * @access Private
 */
async function toggleServiceStatus(req, res) {
    try {
        const businessId = req.business.id;
        const { id } = req.params;

        // Get current service
        const { data: currentService, error: fetchError } = await supabaseAdmin
            .from('services')
            .select('is_active')
            .eq('id', id)
            .eq('business_id', businessId)
            .single();

        if (fetchError || !currentService) {
            return res.status(404).json({
                success: false,
                error: 'Service not found'
            });
        }

        // Toggle status
        const { data: service, error: updateError } = await supabaseAdmin
            .from('services')
            .update({ is_active: !currentService.is_active })
            .eq('id', id)
            .eq('business_id', businessId)
            .select()
            .single();

        if (updateError) {
            console.error('Error toggling service status:', updateError);
            return res.status(500).json({
                success: false,
                error: 'Failed to toggle service status'
            });
        }

        return res.status(200).json({
            success: true,
            data: { service },
            message: `Service ${service.is_active ? 'enabled' : 'disabled'} successfully`
        });
    } catch (error) {
        console.error('Toggle service status error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

module.exports = {
    getAllServices,
    getServiceById,
    createService,
    updateService,
    deleteService,
    toggleServiceStatus
};
