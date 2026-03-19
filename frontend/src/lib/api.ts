/**
 * API Client
 *
 * All backend requests authenticated via Supabase session.
 *
 * Before every request:
 *   - Calls supabase.auth.getSession() to get current (auto-refreshed) token
 *   - Attaches access_token to Authorization header
 *
 * On TOKEN_EXPIRED from backend:
 *   - Calls supabase.auth.signOut() to clear stale session
 *   - Redirects to /login
 *
 * This is the production-grade Supabase approach:
 *   ✅ No manual refresh_token handling
 *   ✅ No manual localStorage token storage
 *   ✅ Token is always fresh — Supabase auto-refreshes before expiry
 *   ✅ onAuthStateChange handles SIGNED_OUT globally in App.tsx
 */

import { supabase } from './supabase';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// ─────────────────────────────────────────────────────────────────────────────
// Core API Request
// ─────────────────────────────────────────────────────────────────────────────

async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    // Always fetch the latest session — Supabase auto-refreshes if needed
    const { data: { session } } = await supabase.auth.getSession();

    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string>),
    };

    if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
    });

    const data = await response.json();

    // Backend returned TOKEN_EXPIRED — session is irrecoverably gone
    if (!response.ok && data.code === 'TOKEN_EXPIRED') {
        await supabase.auth.signOut();
        if (!window.location.pathname.includes('/login')) {
            window.location.href = '/login';
        }
        throw new Error('Session expired. Please login again.');
    }

    if (!response.ok) {
        throw new Error(data.error || 'Request failed');
    }

    return data;
}

// ─────────────────────────────────────────────────────────────────────────────
// Auth API — login/signup still go through our backend for business context
// ─────────────────────────────────────────────────────────────────────────────

export const authAPI = {
    signup: async (data: {
        email: string;
        password: string;
        businessName: string;
        businessType?: string;
        whatsappPhoneId?: string;
        fullName?: string;
    }) => {
        // Call our backend which creates the Supabase Auth user + business records
        const response = await fetch(`${API_URL}/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Signup failed');

        // After backend creates the user, sign in via Supabase directly
        // This establishes the Supabase session (stored + auto-refreshed)
        if (data.email && data.password) {
            await supabase.auth.signInWithPassword({
                email: data.email,
                password: data.password,
            });
        }

        return result;
    },

    login: async (data: { email: string; password: string }) => {
        // Sign in via Supabase directly — this sets up the auto-managed session
        const { data: authData, error } = await supabase.auth.signInWithPassword({
            email: data.email,
            password: data.password,
        });

        if (error || !authData.session) {
            throw new Error(error?.message || 'Login failed');
        }

        // Also call our backend to get business context (name, type, etc.)
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authData.session.access_token}`,
            },
            body: JSON.stringify(data),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Login failed');

        return result;
    },

    getCurrentUser: async () => {
        return apiRequest<{
            success: boolean;
            data: { user: any; business: any };
        }>('/auth/me');
    },

    logout: async () => {
        await supabase.auth.signOut();
        // onAuthStateChange SIGNED_OUT will redirect automatically
    },
};

// ─────────────────────────────────────────────────────────────────────────────
// Business API
// ─────────────────────────────────────────────────────────────────────────────

export const businessAPI = {
    getProfile: async () => {
        return apiRequest<{ success: boolean; data: { business: any } }>('/business/profile');
    },

    updateProfile: async (data: {
        business_name?: string;
        business_type?: string;
        whatsapp_phone_id?: string;
        working_hours_start?: string;
        working_hours_end?: string;
        working_days?: string[];
        timezone?: string;
    }) => {
        return apiRequest<{ success: boolean; data: { business: any } }>('/business/profile', {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },
};

// ─────────────────────────────────────────────────────────────────────────────
// Bot API
// ─────────────────────────────────────────────────────────────────────────────

export const botAPI = {
    getSettings: async () => {
        return apiRequest<{ success: boolean; data: { settings: any } }>('/bot/settings');
    },

    updateSettings: async (data: {
        welcome_message?: string;
        default_reply?: string;
        after_hours_message?: string;
    }) => {
        return apiRequest<{ success: boolean; data: { settings: any }; message: string }>(
            '/bot/settings',
            { method: 'PUT', body: JSON.stringify(data) }
        );
    },
};

// ─────────────────────────────────────────────────────────────────────────────
// FAQ API
// ─────────────────────────────────────────────────────────────────────────────

export const faqAPI = {
    getAll: async () => {
        return apiRequest<{ success: boolean; data: { faqs: any[] } }>('/faq');
    },

    create: async (data: { keywords: string; answer: string; priority?: number }) => {
        return apiRequest<{ success: boolean; data: { faq: any }; message: string }>(
            '/faq',
            { method: 'POST', body: JSON.stringify(data) }
        );
    },

    update: async (id: string, data: { keywords?: string; answer?: string; priority?: number }) => {
        return apiRequest<{ success: boolean; data: { faq: any }; message: string }>(
            `/faq/${id}`,
            { method: 'PUT', body: JSON.stringify(data) }
        );
    },

    delete: async (id: string) => {
        return apiRequest<{ success: boolean; message: string }>(
            `/faq/${id}`,
            { method: 'DELETE' }
        );
    },

    toggle: async (id: string) => {
        return apiRequest<{ success: boolean; data: { faq: any }; message: string }>(
            `/faq/${id}/toggle`,
            { method: 'PATCH' }
        );
    },
};

// ─────────────────────────────────────────────────────────────────────────────
// Conversation API
// ─────────────────────────────────────────────────────────────────────────────

export const conversationAPI = {
    getAll: async (page = 1, limit = 50) => {
        return apiRequest<{
            success: boolean;
            data: {
                conversations: any[];
                pagination: { page: number; limit: number; total: number; totalPages: number };
            };
        }>(`/conversation?page=${page}&limit=${limit}`);
    },

    getById: async (id: string) => {
        return apiRequest<{
            success: boolean;
            data: { conversation: any; messages: any[] };
        }>(`/conversation/${id}`);
    },

    sendMessage: async (conversationId: string, message: string) => {
        return apiRequest<{ success: boolean; data: { message: any }; message: string }>(
            '/message/send',
            { method: 'POST', body: JSON.stringify({ conversationId, message }) }
        );
    },
};

// ─────────────────────────────────────────────────────────────────────────────
// Service API
// ─────────────────────────────────────────────────────────────────────────────

export const serviceAPI = {
    getAll: async () => {
        return apiRequest<{ success: boolean; data: { services: any[] } }>('/service');
    },

    create: async (data: { name: string; duration: number; price: number; description?: string }) => {
        return apiRequest<{ success: boolean; data: { service: any }; message: string }>(
            '/service',
            {
                method: 'POST',
                body: JSON.stringify({
                    service_name: data.name,
                    duration_minutes: data.duration,
                    price: data.price,
                }),
            }
        );
    },

    update: async (id: string, data: { name?: string; duration?: number; price?: number }) => {
        return apiRequest<{ success: boolean; data: { service: any }; message: string }>(
            `/service/${id}`,
            { method: 'PUT', body: JSON.stringify(data) }
        );
    },

    delete: async (id: string) => {
        return apiRequest<{ success: boolean; message: string }>(
            `/service/${id}`,
            { method: 'DELETE' }
        );
    },

    toggle: async (id: string) => {
        return apiRequest<{ success: boolean; data: { service: any }; message: string }>(
            `/service/${id}/toggle`,
            { method: 'PATCH' }
        );
    },
};

// ─────────────────────────────────────────────────────────────────────────────
// Booking API
// ─────────────────────────────────────────────────────────────────────────────

export const bookingAPI = {
    getAll: async (filters?: { status?: string; date?: string }) => {
        const params = new URLSearchParams();
        if (filters?.status) params.set('status', filters.status);
        if (filters?.date) params.set('date', filters.date);
        const query = params.toString() ? `?${params.toString()}` : '';
        return apiRequest<{ success: boolean; data: { bookings: any[] } }>(`/booking${query}`);
    },

    create: async (data: {
        customer_name: string;
        customer_phone: string;
        service_id: string;
        booking_date: string;
        booking_time: string;
        notes?: string;
    }) => {
        return apiRequest<{ success: boolean; data: { booking: any }; message: string }>(
            '/booking',
            { method: 'POST', body: JSON.stringify(data) }
        );
    },

    updateStatus: async (id: string, status: string) => {
        return apiRequest<{ success: boolean; data: { booking: any }; message: string }>(
            `/booking/${id}/status`,
            { method: 'PATCH', body: JSON.stringify({ status }) }
        );
    },

    delete: async (id: string) => {
        return apiRequest<{ success: boolean; message: string }>(
            `/booking/${id}`,
            { method: 'DELETE' }
        );
    },
};

// ─────────────────────────────────────────────────────────────────────────────
// Analytics API
// ─────────────────────────────────────────────────────────────────────────────

export const analyticsAPI = {
    getDashboard: async () => {
        return apiRequest<{
            success: boolean;
            data: {
                stats: {
                    totalMessages: number;
                    totalConversations: number;
                    totalBookings: number;
                    activeFaqs: number;
                    activeServices: number;
                };
                recentConversations: any[];
            };
        }>('/analytics/dashboard');
    },

    getMessages: async () => {
        return apiRequest<{
            success: boolean;
            data: {
                dailyMessages: { name: string; incoming: number; outgoing: number; total: number }[];
            };
        }>('/analytics/messages');
    },

    getBookings: async () => {
        return apiRequest<{
            success: boolean;
            data: {
                bookingsByStatus: { pending: number; confirmed: number; completed: number; cancelled: number };
                totalBookings: number;
            };
        }>('/analytics/bookings');
    },
};
