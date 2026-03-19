/**
 * Business Controller
 * 
 * Handles business profile operations:
 * - Create business (called during signup)
 * - Get business profile
 * - Update business details
 */

const { supabaseAdmin } = require('../config/supabase');

/**
 * Create Business
 * 
 * Called during signup process to create a new business tenant.
 * 
 * @route POST /api/business/create
 * @access Internal (called from auth signup flow)
 */
async function createBusiness(req, res) {
    try {
        const {
            business_name,
            business_type,
            whatsapp_phone_id,
            working_hours_start,
            working_hours_end,
            working_days,
            timezone
        } = req.body;

        // Validate required fields
        if (!business_name || !whatsapp_phone_id) {
            return res.status(400).json({
                success: false,
                error: 'Business name and WhatsApp Phone ID are required'
            });
        }

        // Check if WhatsApp phone ID already exists
        const { data: existing } = await supabaseAdmin
            .from('businesses')
            .select('id')
            .eq('whatsapp_phone_id', whatsapp_phone_id)
            .single();

        if (existing) {
            return res.status(409).json({
                success: false,
                error: 'WhatsApp Phone ID already registered'
            });
        }

        // Create business
        const { data: business, error: businessError } = await supabaseAdmin
            .from('businesses')
            .insert([
                {
                    business_name,
                    business_type,
                    whatsapp_phone_id,
                    working_hours_start: working_hours_start || '09:00:00',
                    working_hours_end: working_hours_end || '18:00:00',
                    working_days: working_days || ['mon', 'tue', 'wed', 'thu', 'fri'],
                    timezone: timezone || 'UTC',
                    trial_start_date: new Date().toISOString(),
                    trial_end_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 14 days
                    subscription_status: 'trial',
                    bot_active: true
                }
            ])
            .select()
            .single();

        if (businessError) {
            console.error('Error creating business:', businessError);
            return res.status(500).json({
                success: false,
                error: 'Failed to create business'
            });
        }

        // Create default bot settings for this business
        const { error: botError } = await supabaseAdmin
            .from('bot_settings')
            .insert([
                {
                    business_id: business.id,
                    welcome_message: 'Hello! 👋 Welcome to our business. How can I help you today?',
                    default_reply: 'Thank you for your message! Our team will get back to you shortly.',
                    after_hours_message: 'Hi! We\'re currently closed. We\'ll respond when we reopen. Thank you!'
                }
            ]);

        if (botError) {
            console.error('Error creating bot settings:', botError);
            // Don't fail the request, bot settings can be created later
        }

        return res.status(201).json({
            success: true,
            data: {
                business
            }
        });
    } catch (error) {
        console.error('Create business error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Get Business Profile
 * 
 * Returns the authenticated business's profile information.
 * 
 * @route GET /api/business/profile
 * @access Private (requires authenticate middleware)
 */
async function getBusinessProfile(req, res) {
    try {
        // req.business is already attached by authenticate middleware
        const business = req.business;

        if (!business) {
            return res.status(404).json({
                success: false,
                error: 'Business not found'
            });
        }

        // Calculate trial status
        const now = new Date();
        const trialEnd = new Date(business.trial_end_date);
        const trialDaysLeft = Math.max(0, Math.ceil((trialEnd - now) / (1000 * 60 * 60 * 24)));
        const isTrialActive = now < trialEnd;

        return res.status(200).json({
            success: true,
            data: {
                business: {
                    id: business.id,
                    business_name: business.business_name,
                    business_type: business.business_type,
                    whatsapp_phone_id: business.whatsapp_phone_id,
                    working_hours_start: business.working_hours_start,
                    working_hours_end: business.working_hours_end,
                    working_days: business.working_days,
                    timezone: business.timezone,
                    trial_start_date: business.trial_start_date,
                    trial_end_date: business.trial_end_date,
                    trial_days_left: trialDaysLeft,
                    is_trial_active: isTrialActive,
                    subscription_status: business.subscription_status,
                    subscription_plan: business.subscription_plan,
                    bot_active: business.bot_active,
                    created_at: business.created_at,
                    updated_at: business.updated_at
                }
            }
        });
    } catch (error) {
        console.error('Get business profile error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Update Business Details
 * 
 * Updates business profile information.
 * 
 * @route PUT /api/business/profile
 * @access Private (requires authenticate middleware)
 */
async function updateBusinessProfile(req, res) {
    try {
        const businessId = req.business.id;
        const {
            business_name,
            business_type,
            whatsapp_phone_id,
            working_hours_start,
            working_hours_end,
            working_days,
            timezone
        } = req.body;

        // Build update object with only provided fields
        const updates = {};

        if (business_name !== undefined) updates.business_name = business_name;
        if (business_type !== undefined) updates.business_type = business_type;
        if (whatsapp_phone_id !== undefined) updates.whatsapp_phone_id = whatsapp_phone_id;
        if (working_hours_start !== undefined) updates.working_hours_start = working_hours_start;
        if (working_hours_end !== undefined) updates.working_hours_end = working_hours_end;
        if (working_days !== undefined) updates.working_days = working_days;
        if (timezone !== undefined) updates.timezone = timezone;

        // Check if there are any updates
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No fields to update'
            });
        }

        // If updating WhatsApp phone ID, check for conflicts
        if (whatsapp_phone_id) {
            const { data: existing } = await supabaseAdmin
                .from('businesses')
                .select('id')
                .eq('whatsapp_phone_id', whatsapp_phone_id)
                .neq('id', businessId)
                .single();

            if (existing) {
                return res.status(409).json({
                    success: false,
                    error: 'WhatsApp Phone ID already in use by another business'
                });
            }
        }

        // Update business
        const { data: business, error: updateError } = await supabaseAdmin
            .from('businesses')
            .update(updates)
            .eq('id', businessId)
            .select()
            .single();

        if (updateError) {
            console.error('Error updating business:', updateError);
            return res.status(500).json({
                success: false,
                error: 'Failed to update business'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                business
            }
        });
    } catch (error) {
        console.error('Update business error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

module.exports = {
    createBusiness,
    getBusinessProfile,
    updateBusinessProfile
};
