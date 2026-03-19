import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Bot, MessageCircle, Moon, Save, Loader2, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { botAPI } from "@/lib/api";

const BotSettings = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [settings, setSettings] = useState({
    welcomeMessage: "",
    defaultReply: "",
    afterHoursMessage: "",
  });

  // Fetch bot settings from API on mount
  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const response = await botAPI.getSettings();
      if (response.success && response.data.settings) {
        const s = response.data.settings;
        setSettings({
          welcomeMessage: s.welcome_message || "",
          defaultReply: s.default_reply || "",
          afterHoursMessage: s.after_hours_message || "",
        });
      }
    } catch (error: any) {
      toast({
        title: "Failed to load settings",
        description: error.message || "Could not fetch bot settings.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const response = await botAPI.updateSettings({
        welcome_message: settings.welcomeMessage,
        default_reply: settings.defaultReply,
        after_hours_message: settings.afterHoursMessage,
      });

      if (response.success) {
        toast({
          title: "Bot settings saved! ✅",
          description: "Your auto-reply messages have been updated.",
        });
      }
    } catch (error: any) {
      toast({
        title: "Failed to save settings",
        description: error.message || "Could not update bot settings.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading bot settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">
            Bot Settings
          </h1>
          <p className="text-muted-foreground mt-1">
            Configure your automated reply messages.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchSettings} disabled={isLoading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card variant="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-primary" />
                Welcome Message
              </CardTitle>
              <CardDescription>
                Sent when a customer contacts you for the first time
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="welcomeMessage">Message</Label>
                <Textarea
                  id="welcomeMessage"
                  rows={4}
                  value={settings.welcomeMessage}
                  onChange={(e) => setSettings({ ...settings, welcomeMessage: e.target.value })}
                  placeholder="Enter your welcome message..."
                />
              </div>
            </CardContent>
          </Card>

          <Card variant="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-primary" />
                Default Reply
              </CardTitle>
              <CardDescription>
                Sent when no FAQ matches the customer's question
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="defaultReply">Message</Label>
                <Textarea
                  id="defaultReply"
                  rows={4}
                  value={settings.defaultReply}
                  onChange={(e) => setSettings({ ...settings, defaultReply: e.target.value })}
                  placeholder="Enter your default reply..."
                />
              </div>
            </CardContent>
          </Card>

          <Card variant="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Moon className="w-5 h-5 text-primary" />
                After-Hours Message
              </CardTitle>
              <CardDescription>
                Sent when customers message outside working hours
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="afterHoursMessage">Message</Label>
                <Textarea
                  id="afterHoursMessage"
                  rows={4}
                  value={settings.afterHoursMessage}
                  onChange={(e) => setSettings({ ...settings, afterHoursMessage: e.target.value })}
                  placeholder="Enter your after-hours message..."
                />
              </div>
            </CardContent>
          </Card>

          <Button type="submit" variant="cosmic" size="lg" disabled={isSaving} className="w-full">
            {isSaving ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Save className="w-4 h-4" />
                Save Bot Settings
              </span>
            )}
          </Button>
        </form>
      </motion.div>
    </div>
  );
};

export default BotSettings;
