import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, Calendar, TrendingUp, Users, ArrowUpRight, Loader2, RefreshCw, Bot, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { analyticsAPI } from "@/lib/api";

const DashboardOverview = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({
    totalMessages: 0,
    totalConversations: 0,
    totalBookings: 0,
    activeFaqs: 0,
    activeServices: 0,
  });
  const [business, setBusiness] = useState<{ name: string; type?: string } | null>(null);
  const [recentConversations, setRecentConversations] = useState<any[]>([]);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    setIsLoading(true);
    try {
      const response = await analyticsAPI.getDashboard();
      if (response.success) {
        setStats(response.data.stats);
        setBusiness(response.data.business || null);
        setRecentConversations(response.data.recentConversations);
      }
    } catch (error: any) {
      toast({
        title: "Failed to load dashboard",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / (1000 * 60));
    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin} min ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const getInitials = (name: string) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const statCards = [
    { label: "Total Messages", value: stats.totalMessages, icon: MessageSquare, color: "text-violet-400", bg: "from-violet-500/20 to-violet-600/5", border: "border-violet-500/20" },
    { label: "Conversations", value: stats.totalConversations, icon: Users, color: "text-cyan-400", bg: "from-cyan-500/20 to-cyan-600/5", border: "border-cyan-500/20" },
    { label: "Total Bookings", value: stats.totalBookings, icon: Calendar, color: "text-emerald-400", bg: "from-emerald-500/20 to-emerald-600/5", border: "border-emerald-500/20" },
    { label: "Active FAQs", value: stats.activeFaqs, icon: Bot, color: "text-purple-400", bg: "from-purple-500/20 to-purple-600/5", border: "border-purple-500/20" },
    { label: "Active Services", value: stats.activeServices, icon: Briefcase, color: "text-amber-400", bg: "from-amber-500/20 to-amber-600/5", border: "border-amber-500/20" },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">
            Dashboard
          </h1>
          {business ? (
            <div className="flex items-center gap-2 mt-1">
              <p className="text-muted-foreground">
                Welcome back, <span className="text-foreground font-semibold">{business.name}</span>!
              </p>
              {business.type && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/20 capitalize">
                  {business.type}
                </span>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground mt-1">
              Welcome back! Here's what's happening with your business.
            </p>
          )}
        </div>
        <Button variant="outline" size="sm" onClick={fetchDashboard} disabled={isLoading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card variant="glass" className={`hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 border ${stat.border}`}>
              <CardContent className={`p-6 bg-gradient-to-br ${stat.bg} rounded-xl`}>
                <div className="flex items-center justify-between">
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${stat.bg} flex items-center justify-center ring-1 ring-white/10`}>
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                </div>
                <div className="mt-4">
                  <p className="text-3xl font-bold font-display text-foreground">
                    {stat.value.toLocaleString()}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Recent Conversations */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card variant="glass">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              Recent Conversations
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentConversations.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">
                No conversations yet. Messages will appear here when customers contact you on WhatsApp.
              </p>
            ) : (
              <div className="space-y-4">
                {recentConversations.map((conv, index) => (
                  <div
                    key={conv.id || index}
                    className="flex items-start gap-3 p-3 rounded-lg hover:bg-secondary/50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-medium text-foreground">
                        {getInitials(conv.customer_name || conv.customer_phone)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-foreground truncate">
                          {conv.customer_name || conv.customer_phone}
                        </p>
                        <span className="text-xs text-muted-foreground flex-shrink-0">
                          {formatTime(conv.last_message_time)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {conv.last_message_text || "No messages"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default DashboardOverview;
