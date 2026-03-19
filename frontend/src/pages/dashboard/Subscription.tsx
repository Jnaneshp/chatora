import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreditCard, Check, Zap, Crown, AlertTriangle } from "lucide-react";

const plans = [
  {
    name: "Free Trial",
    price: "$0",
    period: "14 days",
    features: [
      "100 messages/day",
      "Basic analytics",
      "3 FAQ responses",
      "Email support",
    ],
    current: true,
  },
  {
    name: "Starter",
    price: "$29",
    period: "/month",
    features: [
      "500 messages/day",
      "Full analytics",
      "Unlimited FAQs",
      "Booking system",
      "Priority support",
    ],
    recommended: true,
  },
  {
    name: "Professional",
    price: "$79",
    period: "/month",
    features: [
      "Unlimited messages",
      "Advanced analytics",
      "Multiple phone numbers",
      "API access",
      "24/7 support",
      "Custom integrations",
    ],
  },
];

const Subscription = () => {
  const [isTrialActive] = useState(true);
  const [trialDaysLeft] = useState(10);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">
          Subscription
        </h1>
        <p className="text-muted-foreground mt-1">
          Manage your subscription and billing.
        </p>
      </div>

      {/* Trial Status */}
      {isTrialActive && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card variant="cosmic" className="border-primary/30">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                    <Zap className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Free Trial Active</h3>
                    <p className="text-sm text-muted-foreground">
                      {trialDaysLeft} days remaining in your trial
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-2 w-32 rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-500"
                      style={{ width: `${(trialDaysLeft / 14) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-foreground">{trialDaysLeft}/14</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Pricing Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan, index) => (
          <motion.div
            key={plan.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card
              variant={plan.recommended ? "cosmic" : "glass"}
              className={`relative h-full flex flex-col ${
                plan.recommended ? "border-primary/50 shadow-glow" : ""
              }`}
            >
              {plan.recommended && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-primary to-accent text-primary-foreground">
                    Recommended
                  </span>
                </div>
              )}
              {plan.current && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground border border-border">
                    Current Plan
                  </span>
                </div>
              )}
              <CardHeader className="pt-8">
                <CardTitle className="flex items-center gap-2">
                  {plan.name === "Professional" && <Crown className="w-5 h-5 text-primary" />}
                  {plan.name}
                </CardTitle>
                <div className="flex items-baseline gap-1 mt-2">
                  <span className="text-3xl font-bold font-display text-foreground">{plan.price}</span>
                  <span className="text-muted-foreground">{plan.period}</span>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                <ul className="space-y-3 flex-1">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm text-foreground">
                      <Check className="w-4 h-4 text-primary flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  variant={plan.current ? "outline" : plan.recommended ? "cosmic" : "secondary"}
                  className="w-full mt-6"
                  disabled={plan.current}
                >
                  {plan.current ? "Current Plan" : "Upgrade"}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Bot Status Warning */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card variant="glass" className="border-yellow-500/30">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Bot Status</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  When your trial expires, automatic replies will be disabled until you subscribe to a paid plan. 
                  Your data and settings will be preserved.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default Subscription;
