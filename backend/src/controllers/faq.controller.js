/**
 * FAQ Controller
 * 
 * Handles FAQ operations:
 * - Create FAQ
 * - Get all FAQs for business
 * - Get single FAQ
 * - Update FAQ
 * - Delete FAQ
 * - Toggle active status
 */

const { supabaseAdmin } = require('../config/supabase');

/**
 * Get All FAQs
 * 
 * Returns all FAQs for the authenticated business.
 * Optionally filter by active status.
 * Orders by priority (desc) then created_at (asc).
 * 
 * @route GET /api/faq
 * @access Private
 */
async function getAllFAQs(req, res) {
    try {
        const businessId = req.business.id;
        const { active_only } = req.query;

        let query = supabaseAdmin
            .from('faqs')
            .select('*')
            .eq('business_id', businessId)
            .order('priority', { ascending: false })
            .order('created_at', { ascending: true });

        // Filter by active status if requested
        if (active_only === 'true') {
            query = query.eq('is_active', true);
        }

        const { data: faqs, error } = await query;

        if (error) {
            console.error('Error fetching FAQs:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch FAQs'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                faqs,
                count: faqs.length
            }
        });
    } catch (error) {
        console.error('Get FAQs error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Get Single FAQ
 * 
 * Returns a specific FAQ by ID.
 * 
 * @route GET /api/faq/:id
 * @access Private
 */
async function getFAQById(req, res) {
    try {
        const businessId = req.business.id;
        const { id } = req.params;

        const { data: faq, error } = await supabaseAdmin
            .from('faqs')
            .select('*')
            .eq('id', id)
            .eq('business_id', businessId)
            .single();

        if (error || !faq) {
            return res.status(404).json({
                success: false,
                error: 'FAQ not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: { faq }
        });
    } catch (error) {
        console.error('Get FAQ by ID error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Create FAQ
 * 
 * Creates a new FAQ for the authenticated business.
 * 
 * @route POST /api/faq
 * @access Private
 */
async function createFAQ(req, res) {
    try {
        const businessId = req.business.id;
        const { keywords, answer, priority, is_active } = req.body;

        // Validate required fields
        if (!keywords || !answer) {
            return res.status(400).json({
                success: false,
                error: 'Keywords and answer are required'
            });
        }

        // Validate keywords format (comma-separated)
        if (typeof keywords !== 'string' || keywords.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Keywords must be a non-empty comma-separated string'
            });
        }

        // Create FAQ
        const { data: faq, error } = await supabaseAdmin
            .from('faqs')
            .insert([
                {
                    business_id: businessId,
                    keywords: keywords.trim(),
                    answer: answer.trim(),
                    priority: priority !== undefined ? priority : 0,
                    is_active: is_active !== undefined ? is_active : true
                }
            ])
            .select()
            .single();

        if (error) {
            console.error('Error creating FAQ:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to create FAQ'
            });
        }

        return res.status(201).json({
            success: true,
            data: { faq },
            message: 'FAQ created successfully'
        });
    } catch (error) {
        console.error('Create FAQ error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Update FAQ
 * 
 * Updates an existing FAQ.
 * 
 * @route PUT /api/faq/:id
 * @access Private
 */
async function updateFAQ(req, res) {
    try {
        const businessId = req.business.id;
        const { id } = req.params;
        const { keywords, answer, priority, is_active } = req.body;

        // Build update object with only provided fields
        const updates = {};

        if (keywords !== undefined) {
            if (typeof keywords !== 'string' || keywords.trim().length === 0) {
                return res.status(400).json({
                    success: false,
                    error: 'Keywords must be a non-empty comma-separated string'
                });
            }
            updates.keywords = keywords.trim();
        }

        if (answer !== undefined) {
            if (!answer.trim()) {
                return res.status(400).json({
                    success: false,
                    error: 'Answer cannot be empty'
                });
            }
            updates.answer = answer.trim();
        }

        if (priority !== undefined) updates.priority = priority;
        if (is_active !== undefined) updates.is_active = is_active;

        // Check if there are any updates
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No fields to update'
            });
        }

        // Update FAQ
        const { data: faq, error } = await supabaseAdmin
            .from('faqs')
            .update(updates)
            .eq('id', id)
            .eq('business_id', businessId)
            .select()
            .single();

        if (error || !faq) {
            console.error('Error updating FAQ:', error);
            return res.status(404).json({
                success: false,
                error: 'FAQ not found or update failed'
            });
        }

        return res.status(200).json({
            success: true,
            data: { faq },
            message: 'FAQ updated successfully'
        });
    } catch (error) {
        console.error('Update FAQ error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Delete FAQ
 * 
 * Deletes a FAQ permanently.
 * 
 * @route DELETE /api/faq/:id
 * @access Private
 */
async function deleteFAQ(req, res) {
    try {
        const businessId = req.business.id;
        const { id } = req.params;

        const { error } = await supabaseAdmin
            .from('faqs')
            .delete()
            .eq('id', id)
            .eq('business_id', businessId);

        if (error) {
            console.error('Error deleting FAQ:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to delete FAQ'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'FAQ deleted successfully'
        });
    } catch (error) {
        console.error('Delete FAQ error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Toggle FAQ Active Status
 * 
 * Enables or disables a FAQ.
 * 
 * @route PATCH /api/faq/:id/toggle
 * @access Private
 */
async function toggleFAQStatus(req, res) {
    try {
        const businessId = req.business.id;
        const { id } = req.params;

        // Get current FAQ
        const { data: currentFAQ, error: fetchError } = await supabaseAdmin
            .from('faqs')
            .select('is_active')
            .eq('id', id)
            .eq('business_id', businessId)
            .single();

        if (fetchError || !currentFAQ) {
            return res.status(404).json({
                success: false,
                error: 'FAQ not found'
            });
        }

        // Toggle status
        const { data: faq, error: updateError } = await supabaseAdmin
            .from('faqs')
            .update({ is_active: !currentFAQ.is_active })
            .eq('id', id)
            .eq('business_id', businessId)
            .select()
            .single();

        if (updateError) {
            console.error('Error toggling FAQ status:', updateError);
            return res.status(500).json({
                success: false,
                error: 'Failed to toggle FAQ status'
            });
        }

        return res.status(200).json({
            success: true,
            data: { faq },
            message: `FAQ ${faq.is_active ? 'enabled' : 'disabled'} successfully`
        });
    } catch (error) {
        console.error('Toggle FAQ status error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

module.exports = {
    getAllFAQs,
    getFAQById,
    createFAQ,
    updateFAQ,
    deleteFAQ,
    toggleFAQStatus
};
