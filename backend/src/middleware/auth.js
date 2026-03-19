/**
 * Authentication Middleware
 *
 * Stateless JWT validation using supabase.auth.getUser(token).
 * Differentiates between expired tokens and truly invalid tokens
 * so the frontend can handle each case correctly.
 *
 * Designed to work correctly across load-balanced, multi-server deployments
 * because it stores NO session state in memory.
 */

const { supabaseAdmin } = require('../config/supabase');

// ─────────────────────────────────────────────────────────────────────────────
// Extract JWT token from "Authorization: Bearer <token>" header
// ─────────────────────────────────────────────────────────────────────────────

function extractToken(req) {
    const authHeader = req.headers.authorization;
    if (!authHeader) return null;

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') return null;

    return parts[1];
}

// ─────────────────────────────────────────────────────────────────────────────
// Determine specific error code from Supabase auth error
// ─────────────────────────────────────────────────────────────────────────────

function classifyAuthError(error) {
    if (!error) return null;

    const msg = (error.message || '').toLowerCase();

    if (
        msg.includes('token is expired') ||
        msg.includes('jwt expired') ||
        msg.includes('invalid jwt: token is expired')
    ) {
        return {
            code: 'TOKEN_EXPIRED',
            message: 'Session expired. Please login again.'
        };
    }

    if (
        msg.includes('invalid jwt') ||
        msg.includes('invalid token') ||
        msg.includes('malformed') ||
        msg.includes('signature')
    ) {
        return {
            code: 'INVALID_TOKEN',
            message: 'Invalid authentication token.'
        };
    }

    return {
        code: 'AUTH_ERROR',
        message: 'Authentication failed.'
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// authenticate — Main middleware for protected routes
//
// Attaches to req:
//   req.user          — Supabase auth user object
//   req.businessOwner — business_owners table row
//   req.business      — businesses table row
// ─────────────────────────────────────────────────────────────────────────────

async function authenticate(req, res, next) {
    try {
        const token = extractToken(req);

        if (!token) {
            return res.status(401).json({
                success: false,
                error: 'No authorization token provided',
                code: 'NO_TOKEN'
            });
        }

        // Use Supabase getUser — validates the JWT against Supabase Auth
        // This is stateless: no session stored, safe across multiple servers
        const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

        if (authError || !user) {
            const classified = classifyAuthError(authError);
            console.log('JWT error:', authError?.message);

            return res.status(401).json({
                success: false,
                error: classified.message,
                code: classified.code
            });
        }

        req.user = user;

        // Lookup business_owner by Supabase auth user ID
        const { data: businessOwner, error: ownerError } = await supabaseAdmin
            .from('business_owners')
            .select('*')
            .eq('auth_user_id', user.id)
            .single();

        if (ownerError || !businessOwner) {
            console.log('Business owner lookup failed for user:', user.id, ownerError?.message);
            return res.status(403).json({
                success: false,
                error: 'Business account not found',
                code: 'BUSINESS_NOT_FOUND'
            });
        }

        req.businessOwner = businessOwner;

        // Lookup business record
        const { data: business, error: businessError } = await supabaseAdmin
            .from('businesses')
            .select('*')
            .eq('id', businessOwner.business_id)
            .single();

        if (businessError || !business) {
            console.log('Business lookup failed:', businessError?.message);
            return res.status(403).json({
                success: false,
                error: 'Business not found',
                code: 'BUSINESS_NOT_FOUND'
            });
        }

        req.business = business;
        next();
    } catch (error) {
        console.error('Unexpected authentication error:', error.message);
        return res.status(500).json({
            success: false,
            error: 'Authentication service error',
            code: 'AUTH_ERROR'
        });
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// optionalAuthenticate — For endpoints that work with or without auth
// ─────────────────────────────────────────────────────────────────────────────

async function optionalAuthenticate(req, res, next) {
    try {
        const token = extractToken(req);
        if (!token) return next();

        const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
        if (authError || !user) {
            console.log('Optional auth — invalid/expired token:', authError?.message);
            return next(); // Silent fail — continue without user context
        }

        const { data: businessOwner } = await supabaseAdmin
            .from('business_owners')
            .select('*')
            .eq('auth_user_id', user.id)
            .single();

        if (businessOwner) {
            const { data: business } = await supabaseAdmin
                .from('businesses')
                .select('*')
                .eq('id', businessOwner.business_id)
                .single();

            req.user = user;
            req.businessOwner = businessOwner;
            req.business = business;
        }

        next();
    } catch (error) {
        console.error('Optional auth error:', error.message);
        next(); // Never block the request in optional auth
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// requireActiveSubscription — Must run AFTER authenticate
// ─────────────────────────────────────────────────────────────────────────────

function requireActiveSubscription(req, res, next) {
    if (!req.business) {
        return res.status(403).json({
            success: false,
            error: 'Business context not found',
            code: 'BUSINESS_NOT_FOUND'
        });
    }

    const { trial_end_date, subscription_status } = req.business;
    const now = new Date();
    const trialEnd = new Date(trial_end_date);

    const isTrialActive = now < trialEnd;
    const hasPaidSubscription = subscription_status === 'active';

    if (!isTrialActive && !hasPaidSubscription) {
        return res.status(402).json({
            success: false,
            error: 'Subscription required. Your trial has expired.',
            code: 'SUBSCRIPTION_EXPIRED'
        });
    }

    next();
}

module.exports = {
    authenticate,
    optionalAuthenticate,
    requireActiveSubscription,
    extractToken
};
