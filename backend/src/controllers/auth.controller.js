/**
 * Auth Controller
 * 
 * Handles user authentication:
 * - Signup (create Supabase Auth user + business + business_owner)
 * - Login (authenticate with Supabase)
 */

const { supabaseAdmin, createAuthUser } = require('../config/supabase');
const { seedDefaultFaqs } = require('../services/faq.seed.service');

/**
 * Signup
 * 
 * Creates a new business account with owner.
 * 
 * Flow:
 * 1. Create Supabase Auth user
 * 2. Create business record
 * 3. Create business_owner record linking auth user to business
 * 4. Create default bot_settings
 * 5. Return JWT token
 * 
 * @route POST /api/auth/signup
 * @access Public
 */
async function signup(req, res) {
    try {
        const {
            email,
            password,
            businessName,
            businessType,
            whatsappPhoneId,
            fullName
        } = req.body;

        // Validate required fields
        if (!email || !password || !businessName) {
            return res.status(400).json({
                success: false,
                error: 'Email, password, and business name are required'
            });
        }

        // Validate password strength
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                error: 'Password must be at least 8 characters long'
            });
        }

        // Check if WhatsApp Phone ID already exists (if provided)
        if (whatsappPhoneId) {
            const { data: existingBusiness } = await supabaseAdmin
                .from('businesses')
                .select('id')
                .eq('whatsapp_phone_id', whatsappPhoneId)
                .single();

            if (existingBusiness) {
                return res.status(409).json({
                    success: false,
                    error: 'WhatsApp Phone ID already registered'
                });
            }
        }

        // Step 1: Create Supabase Auth user
        const { user: authUser, error: authError } = await createAuthUser(
            email,
            password,
            {
                full_name: fullName || businessName,
                business_name: businessName
            }
        );

        if (authError || !authUser) {
            console.error('Auth user creation error:', authError);

            // Handle duplicate email
            if (authError?.message?.includes('already registered')) {
                return res.status(409).json({
                    success: false,
                    error: 'Email already registered'
                });
            }

            return res.status(500).json({
                success: false,
                error: 'Failed to create account'
            });
        }

        // Step 2: Create business record
        const { data: business, error: businessError } = await supabaseAdmin
            .from('businesses')
            .insert([
                {
                    business_name: businessName,
                    business_type: businessType || null,
                    whatsapp_phone_id: whatsappPhoneId || `temp_${authUser.id}`, // Temporary ID if not provided
                    working_hours_start: '09:00:00',
                    working_hours_end: '18:00:00',
                    working_days: ['mon', 'tue', 'wed', 'thu', 'fri'],
                    timezone: 'UTC',
                    trial_start_date: new Date().toISOString(),
                    trial_end_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
                    subscription_status: 'trial',
                    bot_active: true
                }
            ])
            .select()
            .single();

        if (businessError) {
            console.error('Business creation error:', businessError);

            // Rollback: Delete auth user
            await supabaseAdmin.auth.admin.deleteUser(authUser.id);

            return res.status(500).json({
                success: false,
                error: 'Failed to create business account'
            });
        }

        // Step 3: Create business_owner record
        const { error: ownerError } = await supabaseAdmin
            .from('business_owners')
            .insert([
                {
                    business_id: business.id,
                    auth_user_id: authUser.id,
                    email: email,
                    full_name: fullName || businessName
                }
            ]);

        if (ownerError) {
            console.error('Business owner creation error:', ownerError);

            // Rollback: Delete business and auth user
            await supabaseAdmin.from('businesses').delete().eq('id', business.id);
            await supabaseAdmin.auth.admin.deleteUser(authUser.id);

            return res.status(500).json({
                success: false,
                error: 'Failed to create business owner account'
            });
        }

        // Step 4: Create default bot settings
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
            console.error('Bot settings creation error (non-critical):', botError);
            // Don't fail signup if bot settings creation fails
        }

        // Step 5: Seed default FAQs for the new business
        const seedResult = await seedDefaultFaqs(business.id, businessType);
        if (seedResult.success && seedResult.count > 0) {
            console.log(`Seeded ${seedResult.count} default FAQs for business: ${business.business_name}`);
        }

        // Step 6: Generate session/token for the user
        const { data: sessionData, error: sessionError } = await supabaseAdmin.auth.signInWithPassword({
            email,
            password
        });

        if (sessionError || !sessionData) {
            console.error('Session creation error:', sessionError);
            // Don't fail - user can login manually
        }

        return res.status(201).json({
            success: true,
            data: {
                user: {
                    id: authUser.id,
                    email: authUser.email,
                    business_id: business.id,
                    business_name: business.business_name
                },
                session: sessionData?.session || null,
                access_token: sessionData?.session?.access_token || null
            },
            message: 'Account created successfully! Your 14-day trial has started.'
        });

    } catch (error) {
        console.error('Signup error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error during signup'
        });
    }
}

/**
 * Login
 * 
 * Authenticates existing user with email/password.
 * 
 * @route POST /api/auth/login
 * @access Public
 */
async function login(req, res) {
    try {
        const { email, password } = req.body;

        // Validate required fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                error: 'Email and password are required'
            });
        }

        // Authenticate with Supabase
        const { data, error } = await supabaseAdmin.auth.signInWithPassword({
            email,
            password
        });

        if (error || !data.user) {
            console.error('Login error:', error);
            return res.status(401).json({
                success: false,
                error: 'Invalid email or password'
            });
        }

        // Get business_owner record
        const { data: businessOwner, error: ownerError } = await supabaseAdmin
            .from('business_owners')
            .select('*, businesses(*)')
            .eq('auth_user_id', data.user.id)
            .single();

        if (ownerError || !businessOwner) {
            console.error('Business owner lookup error:', ownerError);
            return res.status(403).json({
                success: false,
                error: 'Business account not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                user: {
                    id: data.user.id,
                    email: data.user.email,
                    business_id: businessOwner.business_id,
                    business_name: businessOwner.businesses.business_name
                },
                session: data.session,
                access_token: data.session.access_token,
                refresh_token: data.session.refresh_token
            },
            message: 'Login successful'
        });

    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error during login'
        });
    }
}

/**
 * Get Current User
 * 
 * Returns the currently authenticated user's information.
 * 
 * @route GET /api/auth/me
 * @access Private (requires authenticate middleware)
 */
async function getCurrentUser(req, res) {
    try {
        // User info already attached by authenticate middleware
        return res.status(200).json({
            success: true,
            data: {
                user: {
                    id: req.user.id,
                    email: req.user.email,
                    business_id: req.businessOwner.business_id,
                    business_name: req.business.business_name,
                    full_name: req.businessOwner.full_name
                },
                business: req.business
            }
        });
    } catch (error) {
        console.error('Get current user error:', error);
        return res.status(500).json({
            success: false,
            error: 'Failed to get user information'
        });
    }
}

/**
 * Refresh Session
 *
 * Exchanges a refresh_token for a new access_token.
 * Called automatically by the frontend when access_token expires.
 *
 * @route POST /api/auth/refresh
 * @access Public (no JWT needed)
 */
async function refresh(req, res) {
    try {
        const { refresh_token } = req.body;

        if (!refresh_token) {
            return res.status(400).json({
                success: false,
                error: 'refresh_token is required',
                code: 'NO_REFRESH_TOKEN'
            });
        }

        const { data, error } = await supabaseAdmin.auth.refreshSession({ refresh_token });

        if (error || !data.session) {
            console.log('Token refresh failed:', error?.message);
            return res.status(401).json({
                success: false,
                error: 'Session expired. Please login again.',
                code: 'REFRESH_FAILED'
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                access_token: data.session.access_token,
                refresh_token: data.session.refresh_token
            }
        });
    } catch (error) {
        console.error('Refresh error:', error.message);
        return res.status(500).json({
            success: false,
            error: 'Token refresh failed',
            code: 'AUTH_ERROR'
        });
    }
}

module.exports = {
    signup,
    login,
    getCurrentUser,
    refresh
};
