/**
 * Analytics Controller
 * 
 * Provides aggregated business metrics:
 * - Dashboard summary stats
 * - Daily message counts (last 7 days)
 * - Recent conversations
 * - Booking stats
 */

const { supabaseAdmin } = require('../config/supabase');

/**
 * Get Dashboard Stats
 * 
 * Returns summary stats and chart data for the authenticated business.
 * 
 * @route GET /api/analytics/dashboard
 * @access Private
 */
async function getDashboardStats(req, res) {
    try {
        const businessId = req.business.id;

        // Run all queries in parallel
        const [
            messagesResult,
            conversationsResult,
            bookingsResult,
            faqsResult,
            servicesResult,
            recentConversationsResult
        ] = await Promise.all([
            // Total messages count
            supabaseAdmin
                .from('messages')
                .select('*', { count: 'exact', head: true })
                .eq('business_id', businessId),

            // Total conversations count
            supabaseAdmin
                .from('conversations')
                .select('*', { count: 'exact', head: true })
                .eq('business_id', businessId),

            // Total bookings count
            supabaseAdmin
                .from('bookings')
                .select('*', { count: 'exact', head: true })
                .eq('business_id', businessId),

            // Active FAQs count
            supabaseAdmin
                .from('faqs')
                .select('*', { count: 'exact', head: true })
                .eq('business_id', businessId)
                .eq('is_active', true),

            // Services count
            supabaseAdmin
                .from('services')
                .select('*', { count: 'exact', head: true })
                .eq('business_id', businessId)
                .eq('is_active', true),

            // Recent conversations (last 5)
            supabaseAdmin
                .from('conversations')
                .select('*')
                .eq('business_id', businessId)
                .order('last_message_time', { ascending: false, nullsFirst: false })
                .limit(5)
        ]);

        return res.status(200).json({
            success: true,
            data: {
                business: {
                    name: req.business.business_name,
                    type: req.business.business_type,
                },
                stats: {
                    totalMessages: messagesResult.count || 0,
                    totalConversations: conversationsResult.count || 0,
                    totalBookings: bookingsResult.count || 0,
                    activeFaqs: faqsResult.count || 0,
                    activeServices: servicesResult.count || 0,
                },
                recentConversations: recentConversationsResult.data || []
            }
        });
    } catch (error) {
        console.error('Dashboard stats error:', error);
        return res.status(500).json({
            success: false,
            error: 'Failed to fetch dashboard stats'
        });
    }
}

/**
 * Get Message Analytics
 * 
 * Returns daily message counts for the last 7 days.
 * 
 * @route GET /api/analytics/messages
 * @access Private
 */
async function getMessageAnalytics(req, res) {
    try {
        const businessId = req.business.id;

        // Get messages from last 7 days
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const { data: messages, error } = await supabaseAdmin
            .from('messages')
            .select('created_at, direction')
            .eq('business_id', businessId)
            .gte('created_at', sevenDaysAgo.toISOString())
            .order('created_at', { ascending: true });

        if (error) {
            console.error('Message analytics error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch message analytics'
            });
        }

        // Group by day
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const dailyCounts = {};

        // Initialize last 7 days
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const key = date.toISOString().split('T')[0];
            dailyCounts[key] = { name: dayNames[date.getDay()], incoming: 0, outgoing: 0, total: 0 };
        }

        // Count messages per day
        (messages || []).forEach((msg) => {
            const key = msg.created_at.split('T')[0];
            if (dailyCounts[key]) {
                dailyCounts[key].total++;
                if (msg.direction === 'incoming') {
                    dailyCounts[key].incoming++;
                } else {
                    dailyCounts[key].outgoing++;
                }
            }
        });

        const chartData = Object.values(dailyCounts);

        return res.status(200).json({
            success: true,
            data: { dailyMessages: chartData }
        });
    } catch (error) {
        console.error('Message analytics error:', error);
        return res.status(500).json({
            success: false,
            error: 'Failed to fetch message analytics'
        });
    }
}

/**
 * Get Booking Analytics
 * 
 * Returns booking counts by status and recent bookings.
 * 
 * @route GET /api/analytics/bookings
 * @access Private
 */
async function getBookingAnalytics(req, res) {
    try {
        const businessId = req.business.id;

        const { data: bookings, error } = await supabaseAdmin
            .from('bookings')
            .select('status, booking_date')
            .eq('business_id', businessId);

        if (error) {
            console.error('Booking analytics error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch booking analytics'
            });
        }

        // Count by status
        const statusCounts = { pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
        (bookings || []).forEach((b) => {
            if (statusCounts[b.status] !== undefined) {
                statusCounts[b.status]++;
            }
        });

        return res.status(200).json({
            success: true,
            data: {
                bookingsByStatus: statusCounts,
                totalBookings: bookings?.length || 0
            }
        });
    } catch (error) {
        console.error('Booking analytics error:', error);
        return res.status(500).json({
            success: false,
            error: 'Failed to fetch booking analytics'
        });
    }
}

module.exports = {
    getDashboardStats,
    getMessageAnalytics,
    getBookingAnalytics
};
