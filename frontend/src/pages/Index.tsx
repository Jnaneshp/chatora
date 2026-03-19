import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { GalaxyBackground } from "@/components/GalaxyBackground";
import { Button } from "@/components/ui/button";
import { MessageSquare, Calendar, BarChart3, Settings, Zap, Shield } from "lucide-react";

const features = [
  {
    icon: MessageSquare,
    title: "Smart Auto-Replies",
    description: "Automatically respond to customer inquiries 24/7 with customizable messages.",
  },
  {
    icon: Calendar,
    title: "Booking Management",
    description: "Let customers book appointments directly through WhatsApp conversations.",
  },
  {
    icon: BarChart3,
    title: "Analytics Dashboard",
    description: "Track messages, bookings, and customer engagement in real-time.",
  },
  {
    icon: Settings,
    title: "Easy Configuration",
    description: "Set up FAQs, working hours, and bot responses without any coding.",
  },
  {
    icon: Zap,
    title: "Instant Setup",
    description: "Connect your WhatsApp Business account and start automating in minutes.",
  },
  {
    icon: Shield,
    title: "Secure & Reliable",
    description: "Enterprise-grade security with 99.9% uptime guarantee.",
  },
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

const Index = () => {
  return (
    <div className="min-h-screen relative overflow-hidden">
      <GalaxyBackground />
      
      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4 md:px-12 lg:px-20">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary via-cosmic-blue to-accent flex items-center justify-center">
            <MessageSquare className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-display font-bold text-foreground">ChatFlow</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login">
            <Button variant="ghost" size="sm">Sign In</Button>
          </Link>
          <Link to="/signup">
            <Button variant="cosmic" size="sm">Get Started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 px-6 py-20 md:py-32 lg:py-40 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="text-center"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border/50 bg-card/30 backdrop-blur-sm mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <span className="text-sm text-muted-foreground">Now with WhatsApp Cloud API Integration</span>
          </motion.div>
          
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-bold mb-6 leading-tight">
            <span className="text-foreground">Automate Your</span>
            <br />
            <span className="bg-gradient-to-r from-primary via-cosmic-blue to-accent bg-clip-text text-transparent">
              WhatsApp Business
            </span>
          </h1>
          
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
            The all-in-one platform for local businesses to manage customer conversations, 
            automate replies, and handle bookings through WhatsApp.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/signup">
              <Button variant="cosmic" size="xl" className="min-w-[200px]">
                Start Free Trial
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="glass" size="xl" className="min-w-[200px]">
                View Demo
              </Button>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="relative z-10 px-6 py-20 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-display font-bold mb-4 text-foreground">
            Everything You Need to Scale
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Powerful features designed specifically for salons, clinics, and restaurants.
          </p>
        </motion.div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              variants={item}
              className="group p-6 rounded-2xl bg-card/40 backdrop-blur-xl border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-glow"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <feature.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold font-display mb-2 text-foreground">
                {feature.title}
              </h3>
              <p className="text-muted-foreground text-sm">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 px-6 py-20 max-w-4xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="p-12 rounded-3xl bg-gradient-to-br from-primary/10 via-card/50 to-accent/10 backdrop-blur-xl border border-border/50"
        >
          <h2 className="text-3xl md:text-4xl font-display font-bold mb-4 text-foreground">
            Ready to Transform Your Business?
          </h2>
          <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
            Join thousands of local businesses already using ChatFlow to automate their WhatsApp communications.
          </p>
          <Link to="/signup">
            <Button variant="cosmic" size="xl">
              Start Your Free Trial
            </Button>
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 px-6 py-8 border-t border-border/30">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-sm font-display font-semibold text-foreground">ChatFlow</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2024 ChatFlow. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
