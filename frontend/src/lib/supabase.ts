/**
 * Supabase Client
 *
 * Singleton Supabase client for the frontend.
 * Handles session persistence and automatic token refresh via Supabase's
 * built-in PKCE flow — no manual token management needed.
 *
 * Usage:
 *   import { supabase } from '@/lib/supabase';
 *   const { data: { session } } = await supabase.auth.getSession();
 *
 * Required env vars:
 *   VITE_SUPABASE_URL  — your project URL (https://xxx.supabase.co)
 *   VITE_SUPABASE_ANON_KEY — your project anon/public key
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
        'Missing Supabase environment variables.\n' +
        'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.'
    );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        // Persist session across page reloads using localStorage
        persistSession: true,
        // Automatically refresh access_token before it expires
        autoRefreshToken: true,
        // Detect sessions from URL hash (for magic links / OAuth)
        detectSessionInUrl: true,
        // Storage key for the session
        storageKey: 'chatflow-session',
    },
});

export default supabase;
