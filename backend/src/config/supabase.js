/**
 * Supabase Admin Client Configuration
 * 
 * Uses Service Role Key for server-side operations.
 * This client bypasses Row Level Security (RLS) and has full admin access.
 * 
 * SECURITY WARNING:
 * - NEVER expose this client to the frontend
 * - NEVER use anon key on the server
 * - Service Role Key grants full database access
 */

const { createClient } = require('@supabase/supabase-js');

// Validate required environment variables
if (!process.env.SUPABASE_URL) {
    throw new Error('Missing SUPABASE_URL environment variable');
}

if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY environment variable');
}

/**
 * Supabase Admin Client
 * 
 * Capabilities:
 * - Full database access (bypasses RLS)
 * - User management (create, update, delete auth users)
 * - Storage operations
 * - Realtime subscriptions
 * 
 * Use for:
 * - Creating new auth users during signup
 * - Server-side database queries
 * - Admin operations
 */
const supabaseAdmin = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
            detectSessionInUrl: false
        }
    }
);

/**
 * Helper: Create a new Supabase Auth user
 * 
 * @param {string} email - User email
 * @param {string} password - User password
 * @param {object} metadata - Optional user metadata
 * @returns {Promise<{user: object, error: object}>}
 */
async function createAuthUser(email, password, metadata = {}) {
    try {
        const { data, error } = await supabaseAdmin.auth.admin.createUser({
            email,
            password,
            email_confirm: true, // Auto-confirm email for business signups
            user_metadata: metadata
        });

        if (error) {
            throw error;
        }

        return { user: data.user, error: null };
    } catch (error) {
        console.error('Error creating auth user:', error);
        return { user: null, error };
    }
}

/**
 * Helper: Get user by ID
 * 
 * @param {string} userId - Supabase Auth user ID
 * @returns {Promise<{user: object, error: object}>}
 */
async function getUserById(userId) {
    try {
        const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);

        if (error) {
            throw error;
        }

        return { user: data.user, error: null };
    } catch (error) {
        console.error('Error getting user by ID:', error);
        return { user: null, error };
    }
}

/**
 * Helper: Delete auth user
 * 
 * @param {string} userId - Supabase Auth user ID
 * @returns {Promise<{success: boolean, error: object}>}
 */
async function deleteAuthUser(userId) {
    try {
        const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);

        if (error) {
            throw error;
        }

        return { success: true, error: null };
    } catch (error) {
        console.error('Error deleting auth user:', error);
        return { success: false, error };
    }
}

/**
 * Helper: Update user email
 * 
 * @param {string} userId - Supabase Auth user ID
 * @param {string} newEmail - New email address
 * @returns {Promise<{user: object, error: object}>}
 */
async function updateUserEmail(userId, newEmail) {
    try {
        const { data, error } = await supabaseAdmin.auth.admin.updateUserById(
            userId,
            { email: newEmail }
        );

        if (error) {
            throw error;
        }

        return { user: data.user, error: null };
    } catch (error) {
        console.error('Error updating user email:', error);
        return { user: null, error };
    }
}

module.exports = {
    supabaseAdmin,
    createAuthUser,
    getUserById,
    deleteAuthUser,
    updateUserEmail
};
