import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import DashboardLayout from "./components/DashboardLayout";
import DashboardOverview from "./pages/dashboard/Overview";
import BusinessSetup from "./pages/dashboard/BusinessSetup";
import BotSettings from "./pages/dashboard/BotSettings";
import FAQManager from "./pages/dashboard/FAQManager";
import Bookings from "./pages/dashboard/Bookings";
import Conversations from "./pages/dashboard/Conversations";
import Analytics from "./pages/dashboard/Analytics";
import Subscription from "./pages/dashboard/Subscription";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

/**
 * Auth listener — placed inside BrowserRouter so useNavigate is available.
 * Handles SIGNED_OUT and TOKEN_REFRESHED events from Supabase.
 */
function AuthListener() {
  const navigate = useNavigate();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        // Clear React Query cache so stale data isn't shown after logout
        queryClient.clear();
        navigate('/login', { replace: true });
      }
      if (event === 'TOKEN_REFRESHED') {
        console.log('[Auth] Token refreshed automatically');
      }
    });

    // Cleanup listener on unmount
    return () => subscription.unsubscribe();
  }, [navigate]);

  return null;
}

import { ThemeProvider } from "./components/theme-provider";

const App = () => (
  <ThemeProvider defaultTheme="dark" storageKey="chatflow-theme" attribute="class">
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        {/* Global auth state listener */}
        <AuthListener />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<DashboardOverview />} />
            <Route path="setup" element={<BusinessSetup />} />
            <Route path="bot" element={<BotSettings />} />
            <Route path="faqs" element={<FAQManager />} />
            <Route path="bookings" element={<Bookings />} />
            <Route path="conversations" element={<Conversations />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="subscription" element={<Subscription />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ThemeProvider>
);

export default App;
