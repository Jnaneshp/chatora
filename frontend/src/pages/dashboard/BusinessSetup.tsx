import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Building2, Phone, Clock, Save, Loader2, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { businessAPI } from "@/lib/api";

const WORKING_DAYS_OPTIONS = [
  { value: "mon", label: "Mon" },
  { value: "tue", label: "Tue" },
  { value: "wed", label: "Wed" },
  { value: "thu", label: "Thu" },
  { value: "fri", label: "Fri" },
  { value: "sat", label: "Sat" },
  { value: "sun", label: "Sun" },
];

const BusinessSetup = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [formData, setFormData] = useState({
    business_name: "",
    business_type: "",
    whatsapp_phone_id: "",
    working_hours_start: "09:00",
    working_hours_end: "18:00",
    working_days: ["mon", "tue", "wed", "thu", "fri"] as string[],
  });

  // Load existing business data on mount
  useEffect(() => {
    fetchBusiness();
  }, []);

  const fetchBusiness = async () => {
    setIsFetching(true);
    try {
      const response = await businessAPI.getProfile();
      if (response.success && response.data.business) {
        const b = response.data.business;
        setFormData({
          business_name: b.business_name || "",
          business_type: b.business_type || "",
          whatsapp_phone_id: b.whatsapp_phone_id || "",
          working_hours_start: b.working_hours_start?.slice(0, 5) || "09:00",
          working_hours_end: b.working_hours_end?.slice(0, 5) || "18:00",
          working_days: b.working_days || ["mon", "tue", "wed", "thu", "fri"],
        });
      }
    } catch (error: any) {
      toast({
        title: "Failed to load business settings",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsFetching(false);
    }
  };

  const toggleDay = (day: string) => {
    setFormData((prev) => ({
      ...prev,
      working_days: prev.working_days.includes(day)
        ? prev.working_days.filter((d) => d !== day)
        : [...prev.working_days, day],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await businessAPI.updateProfile({
        business_name: formData.business_name,
        business_type: formData.business_type,
        whatsapp_phone_id: formData.whatsapp_phone_id,
        working_hours_start: formData.working_hours_start,
        working_hours_end: formData.working_hours_end,
        working_days: formData.working_days,
      });

      if (response.success) {
        toast({
          title: "✅ Settings saved!",
          description: "Your business details have been updated successfully.",
        });
      }
    } catch (error: any) {
      toast({
        title: "Failed to save settings",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading business settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">
            Business Setup
          </h1>
          <p className="text-muted-foreground mt-1">
            Configure your business details and WhatsApp integration.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchBusiness} disabled={isFetching}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Business Information */}
          <Card variant="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" />
                Business Information
              </CardTitle>
              <CardDescription>Basic details about your business</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="business_name">Business Name</Label>
                <Input
                  id="business_name"
                  placeholder="e.g., Maria's Salon"
                  value={formData.business_name}
                  onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="business_type">Business Type</Label>
                <Select
                  value={formData.business_type}
                  onValueChange={(value) => setFormData({ ...formData, business_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select your business type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="salon">Salon / Barbershop</SelectItem>
                    <SelectItem value="clinic">Clinic / Healthcare</SelectItem>
                    <SelectItem value="restaurant">Restaurant / Cafe</SelectItem>
                    <SelectItem value="gym">Gym / Fitness</SelectItem>
                    <SelectItem value="spa">Spa / Wellness</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* WhatsApp Configuration */}
          <Card variant="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Phone className="w-5 h-5 text-primary" />
                WhatsApp Configuration
              </CardTitle>
              <CardDescription>Connect your WhatsApp Business account</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="whatsapp_phone_id">WhatsApp Phone Number ID</Label>
                <Input
                  id="whatsapp_phone_id"
                  placeholder="e.g., 123456789012345"
                  value={formData.whatsapp_phone_id}
                  onChange={(e) => setFormData({ ...formData, whatsapp_phone_id: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  You can find this in your Meta Business Suite under WhatsApp settings.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Working Hours */}
          <Card variant="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                Working Hours
              </CardTitle>
              <CardDescription>Set your business operating hours</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="working_hours_start">Opening Time</Label>
                  <Input
                    id="working_hours_start"
                    type="time"
                    value={formData.working_hours_start}
                    onChange={(e) => setFormData({ ...formData, working_hours_start: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="working_hours_end">Closing Time</Label>
                  <Input
                    id="working_hours_end"
                    type="time"
                    value={formData.working_hours_end}
                    onChange={(e) => setFormData({ ...formData, working_hours_end: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Working Days</Label>
                <div className="flex flex-wrap gap-2">
                  {WORKING_DAYS_OPTIONS.map((day) => {
                    const active = formData.working_days.includes(day.value);
                    return (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => toggleDay(day.value)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                          active
                            ? "bg-primary/20 border-primary/40 text-primary"
                            : "bg-secondary border-border text-muted-foreground hover:border-primary/30"
                        }`}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          <Button type="submit" variant="cosmic" size="lg" disabled={isLoading} className="w-full">
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Save className="w-4 h-4" />
                Save Settings
              </span>
            )}
          </Button>
        </form>
      </motion.div>
    </div>
  );
};

export default BusinessSetup;
