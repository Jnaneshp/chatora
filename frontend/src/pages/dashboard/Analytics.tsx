import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, MessageSquare, Calendar, Users, Loader2, RefreshCw, Bot } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { useToast } from "@/hooks/use-toast";
import { analyticsAPI } from "@/lib/api";

const COLORS = [
  "hsl(263, 70%, 58%)",
  "hsl(220, 90%, 56%)",
  "hsl(187, 94%, 43%)",
  "hsl(330, 80%, 60%)",
];

const Analytics = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({
    totalMessages: 0,
    totalConversations: 0,
    totalBookings: 0,
    activeFaqs: 0,
    activeServices: 0,
  });
  const [dailyMessages, setDailyMessages] = useState<any[]>([]);
  const [bookingsByStatus, setBookingsByStatus] = useState<any[]>([]);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setIsLoading(true);
    try {
      const [dashRes, msgRes, bookRes] = await Promise.all([
        analyticsAPI.getDashboard(),
        analyticsAPI.getMessages(),
        analyticsAPI.getBookings(),
      ]);

      if (dashRes.success) {
        setStats(dashRes.data.stats);
      }

      if (msgRes.success) {
        setDailyMessages(msgRes.data.dailyMessages);
      }

      if (bookRes.success) {
        const statusData = bookRes.data.bookingsByStatus;
        const pieData = [
          { name: "Pending", value: statusData.pending, color: "#F59E0B" },
          { name: "Confirmed", value: statusData.confirmed, color: "#22C55E" },
          { name: "Completed", value: statusData.completed, color: "#3B82F6" },
          { name: "Cancelled", value: statusData.cancelled, color: "#EF4444" },
        ].filter((d) => d.value > 0);
        setBookingsByStatus(pieData);
      }
    } catch (error: any) {
      toast({
        title: "Failed to load analytics",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const statCards = [
    { label: "Total Messages", value: stats.totalMessages, icon: MessageSquare },
    { label: "Conversations", value: stats.totalConversations, icon: Users },
    { label: "Total Bookings", value: stats.totalBookings, icon: Calendar },
    { label: "Active FAQs", value: stats.activeFaqs, icon: Bot },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading analytics...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">
            Analytics
          </h1>
          <p className="text-muted-foreground mt-1">
            Track your business performance and customer engagement.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchAllData} disabled={isLoading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card variant="glass">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <stat.icon className="w-5 h-5 text-primary" />
                  </div>
                </div>
                <p className="text-2xl font-bold font-display text-foreground">
                  {stat.value.toLocaleString()}
                </p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Messages Bar Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card variant="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary" />
                Daily Messages (Last 7 Days)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {dailyMessages.length === 0 || dailyMessages.every((d) => d.total === 0) ? (
                <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                  No message data yet. Send some WhatsApp messages to see charts!
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={dailyMessages}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
                    <YAxis stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        borderColor: "hsl(var(--border))",
                        color: "hsl(var(--card-foreground))",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="incoming" name="Received" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} stackId="a" />
                    <Bar dataKey="outgoing" name="Sent" fill="hsl(var(--sidebar-ring))" radius={[4, 4, 0, 0]} stackId="a" opacity={0.5} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Booking Status Pie Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card variant="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                Booking Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              {bookingsByStatus.length === 0 ? (
                <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                  No bookings yet. Create bookings to see the distribution.
                </div>
              ) : (
                <div className="flex flex-col lg:flex-row items-center gap-8">
                  <div className="w-full lg:w-1/2">
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={bookingsByStatus}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {bookingsByStatus.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            borderColor: "hsl(var(--border))",
                            color: "hsl(var(--card-foreground))",
                            borderRadius: "8px",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="w-full lg:w-1/2 space-y-4">
                    {bookingsByStatus.map((item) => (
                      <div key={item.name} className="flex items-center gap-4">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-foreground font-medium">{item.name}</span>
                            <span className="text-muted-foreground">{item.value}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default Analytics;
