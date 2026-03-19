import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Calendar, Plus, Clock, DollarSign, Trash2, X, Loader2,
  RefreshCw, CheckCircle, XCircle, AlertCircle, Save,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { serviceAPI, bookingAPI } from "@/lib/api";

interface Service {
  id: string;
  service_name: string;
  duration_minutes: number;
  price: number;
  is_active: boolean;
}

interface Booking {
  id: string;
  customer_name: string;
  customer_phone: string;
  service_id: string;
  service_name?: string;
  booking_date: string;
  booking_time: string;
  status: string;
  notes?: string;
}

const Bookings = () => {
  const { toast } = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoadingServices, setIsLoadingServices] = useState(false);
  const [isLoadingBookings, setIsLoadingBookings] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showAddService, setShowAddService] = useState(false);
  const [newService, setNewService] = useState({ name: "", duration: "", price: "" });

  useEffect(() => {
    fetchServices();
    fetchBookings();
  }, []);

  const fetchServices = async () => {
    setIsLoadingServices(true);
    try {
      const response = await serviceAPI.getAll();
      if (response.success) {
        setServices(response.data.services);
      }
    } catch (error: any) {
      toast({
        title: "Failed to load services",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoadingServices(false);
    }
  };

  const fetchBookings = async () => {
    setIsLoadingBookings(true);
    try {
      const response = await bookingAPI.getAll();
      if (response.success) {
        setBookings(response.data.bookings);
      }
    } catch (error: any) {
      toast({
        title: "Failed to load bookings",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoadingBookings(false);
    }
  };

  const handleAddService = async () => {
    if (!newService.name || !newService.duration || !newService.price) {
      toast({
        title: "Missing information",
        description: "Please fill in all service details.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const response = await serviceAPI.create({
        name: newService.name.trim(),
        duration: parseInt(newService.duration),
        price: parseFloat(newService.price),
      });

      if (response.success) {
        setServices([response.data.service, ...services]);
        setNewService({ name: "", duration: "", price: "" });
        setShowAddService(false);
        toast({
          title: "Service added! ✅",
          description: `${response.data.service.service_name} has been added.`,
        });
      }
    } catch (error: any) {
      toast({
        title: "Failed to add service",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteService = async (id: string) => {
    try {
      const response = await serviceAPI.delete(id);
      if (response.success) {
        setServices(services.filter((s) => s.id !== id));
        toast({ title: "Service removed", description: "The service has been deleted." });
      }
    } catch (error: any) {
      toast({
        title: "Failed to delete service",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleUpdateBookingStatus = async (id: string, status: string) => {
    try {
      const response = await bookingAPI.updateStatus(id, status);
      if (response.success) {
        setBookings(bookings.map((b) => (b.id === id ? response.data.booking : b)));
        toast({
          title: `Booking ${status}`,
          description: `Booking has been marked as ${status}.`,
        });
      }
    } catch (error: any) {
      toast({
        title: "Failed to update booking",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDeleteBooking = async (id: string) => {
    try {
      const response = await bookingAPI.delete(id);
      if (response.success) {
        setBookings(bookings.filter((b) => b.id !== id));
        toast({ title: "Booking deleted", description: "The booking has been removed." });
      }
    } catch (error: any) {
      toast({
        title: "Failed to delete booking",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getServiceName = (serviceId: string) => {
    const service = services.find((s) => s.id === serviceId);
    return service?.service_name || "Unknown Service";
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "confirmed":
        return "bg-green-500/20 text-green-400";
      case "pending":
        return "bg-yellow-500/20 text-yellow-400";
      case "completed":
        return "bg-blue-500/20 text-blue-400";
      case "cancelled":
        return "bg-red-500/20 text-red-400";
      default:
        return "bg-gray-500/20 text-gray-400";
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString([], {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">
            Services & Bookings
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your services and customer appointments.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => { fetchServices(); fetchBookings(); }}
          disabled={isLoadingServices || isLoadingBookings}
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${(isLoadingServices || isLoadingBookings) ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Services Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-display font-semibold text-foreground">
            Services
            {services.length > 0 && (
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                ({services.length})
              </span>
            )}
          </h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAddService(true)}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Service
          </Button>
        </div>

        {showAddService && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card variant="cosmic">
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  <div className="space-y-2">
                    <Label>Service Name</Label>
                    <Input
                      placeholder="e.g., Beard Trim"
                      value={newService.name}
                      onChange={(e) => setNewService({ ...newService, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Duration (minutes)</Label>
                    <Input
                      type="number"
                      placeholder="30"
                      value={newService.duration}
                      onChange={(e) => setNewService({ ...newService, duration: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Price ($)</Label>
                    <Input
                      type="number"
                      placeholder="25"
                      value={newService.price}
                      onChange={(e) => setNewService({ ...newService, price: e.target.value })}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleAddService} disabled={isSaving}>
                      {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Save className="w-4 h-4 mr-1" />}
                      {isSaving ? "Saving..." : "Save"}
                    </Button>
                    <Button variant="outline" onClick={() => { setShowAddService(false); setNewService({ name: "", duration: "", price: "" }); }}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {isLoadingServices ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Loading services...</span>
          </div>
        ) : services.length === 0 ? (
          <Card variant="glass">
            <CardContent className="p-8 text-center">
              <Calendar className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No services yet. Add your first service above.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {services.map((service, index) => (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card variant="glass" className={`group ${!service.is_active ? 'opacity-60' : ''}`}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-foreground">{service.service_name}</h3>
                        {!service.is_active && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                            Inactive
                          </span>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {service.duration_minutes} min
                          </span>
                          <span className="flex items-center gap-1">
                            <DollarSign className="w-4 h-4" />
                            {service.price}
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteService(service.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Bookings Section */}
      <div className="space-y-4">
        <h2 className="text-xl font-display font-semibold text-foreground">
          Bookings
          {bookings.length > 0 && (
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              ({bookings.length})
            </span>
          )}
        </h2>

        {isLoadingBookings ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Loading bookings...</span>
          </div>
        ) : bookings.length === 0 ? (
          <Card variant="glass">
            <CardContent className="p-8 text-center">
              <Calendar className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No bookings yet. Bookings will appear here when customers schedule appointments.</p>
            </CardContent>
          </Card>
        ) : (
          <Card variant="glass">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-4 text-sm font-medium text-muted-foreground">Customer</th>
                      <th className="text-left p-4 text-sm font-medium text-muted-foreground">Service</th>
                      <th className="text-left p-4 text-sm font-medium text-muted-foreground">Date</th>
                      <th className="text-left p-4 text-sm font-medium text-muted-foreground">Time</th>
                      <th className="text-left p-4 text-sm font-medium text-muted-foreground">Status</th>
                      <th className="text-left p-4 text-sm font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((booking) => (
                      <tr key={booking.id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                        <td className="p-4">
                          <div>
                            <p className="font-medium text-foreground">{booking.customer_name}</p>
                            <p className="text-sm text-muted-foreground">{booking.customer_phone}</p>
                          </div>
                        </td>
                        <td className="p-4 text-foreground">
                          {booking.service_name || getServiceName(booking.service_id)}
                        </td>
                        <td className="p-4 text-foreground">{formatDate(booking.booking_date)}</td>
                        <td className="p-4 text-foreground">{booking.booking_time}</td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusStyle(booking.status)}`}>
                            {booking.status}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-1">
                            {booking.status === "pending" && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleUpdateBookingStatus(booking.id, "confirmed")}
                                title="Confirm"
                                className="text-green-400 hover:text-green-300"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                            )}
                            {(booking.status === "confirmed" || booking.status === "pending") && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleUpdateBookingStatus(booking.id, "cancelled")}
                                title="Cancel"
                                className="text-red-400 hover:text-red-300"
                              >
                                <XCircle className="w-4 h-4" />
                              </Button>
                            )}
                            {booking.status === "confirmed" && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleUpdateBookingStatus(booking.id, "completed")}
                                title="Mark Completed"
                                className="text-blue-400 hover:text-blue-300"
                              >
                                <AlertCircle className="w-4 h-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteBooking(booking.id)}
                              className="text-destructive hover:text-destructive"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Bookings;
