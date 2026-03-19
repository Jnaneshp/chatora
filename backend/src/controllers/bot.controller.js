/**
 * Bot Settings Controller
 * 
 * Handles bot configuration operations:
 * - Get bot settings
 * - Update bot messages (welcome, default, after-hours)
 */

const { supabaseAdmin } = require('../config/supabase');

/**
 * Get Bot Settings
 * 
 * Returns the bot configuration for the authenticated business.
 * 
 * @route GET /api/bot/settings
 * @access Private (requires authenticate middleware)
 */
async function getBotSettings(req, res) {
    try {
        const businessId = req.business.id;

        // Fetch bot settings for this business
        const { data: settings, error } = await supabaseAdmin
            .from('bot_settings')
            .select('*')
            .eq('business_id', businessId)
            .single();

        if (error) {
            // If no settings found, create default ones
            if (error.code === 'PGRST116') {
                const { data: newSettings, error: createError } = await supabaseAdmin
                    .from('bot_settings')
                    .insert([
                        {
                            business_id: businessId,
                            welcome_message: 'Hello! 👋 Welcome to our business. How can I help you today?',
                            default_reply: 'Thank you for your message! Our team will get back to you shortly.',
                            after_hours_message: 'Hi! We\'re currently closed. We\'ll respond when we reopen. Thank you!'
                        }
                    ])
                    .select()
                    .single();

                if (createError) {
                    console.error('Error creating bot settings:', createError);
                    return res.status(500).json({
                        success: false,
                        error: 'Failed to create bot settings'
                    });
                }

                return res.status(200).json({
                    success: true,
                    data: {
                        settings: newSettings
                    }
                });
            }

            console.error('Error fetching bot settings:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch bot settings'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                settings
            }
        });
    } catch (error) {
        console.error('Get bot settings error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Update Bot Settings
 * 
 * Updates bot message configurations.
 * Can update individual messages or all at once.
 * 
 * @route PUT /api/bot/settings
 * @access Private (requires authenticate middleware)
 */
async function updateBotSettings(req, res) {
    try {
        const businessId = req.business.id;
        const {
            welcome_message,
            default_reply,
            after_hours_message
        } = req.body;

        // Build update object with only provided fields
        const updates = {};

        if (welcome_message !== undefined) updates.welcome_message = welcome_message;
        if (default_reply !== undefined) updates.default_reply = default_reply;
        if (after_hours_message !== undefined) updates.after_hours_message = after_hours_message;

        // Check if there are any updates
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No fields to update'
            });
        }

        // Update bot settings
        const { data: settings, error: updateError } = await supabaseAdmin
            .from('bot_settings')
            .update(updates)
            .eq('business_id', businessId)
            .select()
            .single();

        if (updateError) {
            console.error('Error updating bot settings:', updateError);
            return res.status(500).json({
                success: false,
                error: 'Failed to update bot settings'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                settings
            },
            message: 'Bot settings updated successfully'
        });
    } catch (error) {
        console.error('Update bot settings error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Update Welcome Message
 * 
 * Updates only the welcome message.
 * 
 * @route PUT /api/bot/settings/welcome
 * @access Private (requires authenticate middleware)
 */
async function updateWelcomeMessage(req, res) {
    try {
        const businessId = req.business.id;
        const { welcome_message } = req.body;

        if (!welcome_message) {
            return res.status(400).json({
                success: false,
                error: 'Welcome message is required'
            });
        }

        const { data: settings, error: updateError } = await supabaseAdmin
            .from('bot_settings')
            .update({ welcome_message })
            .eq('business_id', businessId)
            .select()
            .single();

        if (updateError) {
            console.error('Error updating welcome message:', updateError);
            return res.status(500).json({
                success: false,
                error: 'Failed to update welcome message'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                settings
            },
            message: 'Welcome message updated successfully'
        });
    } catch (error) {
        console.error('Update welcome message error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Update Default Reply
 * 
 * Updates only the default reply message.
 * 
 * @route PUT /api/bot/settings/default
 * @access Private (requires authenticate middleware)
 */
async function updateDefaultReply(req, res) {
    try {
        const businessId = req.business.id;
        const { default_reply } = req.body;

        if (!default_reply) {
            return res.status(400).json({
                success: false,
                error: 'Default reply is required'
            });
        }

        const { data: settings, error: updateError } = await supabaseAdmin
            .from('bot_settings')
            .update({ default_reply })
            .eq('business_id', businessId)
            .select()
            .single();

        if (updateError) {
            console.error('Error updating default reply:', updateError);
            return res.status(500).json({
                success: false,
                error: 'Failed to update default reply'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                settings
            },
            message: 'Default reply updated successfully'
        });
    } catch (error) {
        console.error('Update default reply error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

/**
 * Update After-Hours Message
 * 
 * Updates only the after-hours message.
 * 
 * @route PUT /api/bot/settings/after-hours
 * @access Private (requires authenticate middleware)
 */
async function updateAfterHoursMessage(req, res) {
    try {
        const businessId = req.business.id;
        const { after_hours_message } = req.body;

        if (!after_hours_message) {
            return res.status(400).json({
                success: false,
                error: 'After-hours message is required'
            });
        }

        const { data: settings, error: updateError } = await supabaseAdmin
            .from('bot_settings')
            .update({ after_hours_message })
            .eq('business_id', businessId)
            .select()
            .single();

        if (updateError) {
            console.error('Error updating after-hours message:', updateError);
            return res.status(500).json({
                success: false,
                error: 'Failed to update after-hours message'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                settings
            },
            message: 'After-hours message updated successfully'
        });
    } catch (error) {
        console.error('Update after-hours message error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
}

module.exports = {
    getBotSettings,
    updateBotSettings,
    updateWelcomeMessage,
    updateDefaultReply,
    updateAfterHoursMessage
};
