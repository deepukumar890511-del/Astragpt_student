import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Check, Zap } from "lucide-react";
import { PLAN_PRICES, PLAN_FEATURES } from "@shared/schema";

const plans = [
  { id: "free", name: "Free", description: "Perfect for getting started", popular: false },
  { id: "basic", name: "Basic", description: "For casual creators", popular: false },
  { id: "pro", name: "Pro", description: "For growing channels", popular: true },
  { id: "premium", name: "Premium", description: "For serious creators", popular: false },
  { id: "ultra", name: "Ultra", description: "For agencies and power users", popular: false },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <Badge variant="secondary" className="mb-4 text-xs">Pricing</Badge>
            <h1 className="text-5xl font-bold text-foreground mb-4">Simple, Transparent Pricing</h1>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              Choose the plan that fits your needs. Upgrade anytime. Cancel anytime.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {plans.map((plan) => {
              const features = PLAN_FEATURES[plan.id] || [];
              const price = PLAN_PRICES[plan.id] || 0;
              return (
                <Card
                  key={plan.id}
                  className={`p-6 flex flex-col border-card-border relative ${
                    plan.popular ? "ring-2 ring-primary shadow-lg" : ""
                  }`}
                  data-testid={`card-pricing-${plan.id}`}
                >
                  {plan.popular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                      <Badge className="text-xs px-3 gap-1">
                        <Zap className="w-2.5 h-2.5" />
                        Most Popular
                      </Badge>
                    </div>
                  )}
                  <div className="mb-5">
                    <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{plan.description}</p>
                    <div className="mt-3">
                      {price === 0 ? (
                        <div>
                          <span className="text-3xl font-bold text-foreground">Free</span>
                        </div>
                      ) : (
                        <div>
                          <span className="text-3xl font-bold text-foreground">₹{price}</span>
                          <span className="text-sm text-muted-foreground">/month</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <ul className="space-y-2.5 flex-1 mb-6">
                    {features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  <Button
                    variant={plan.popular ? "default" : "outline"}
                    asChild
                    className="w-full"
                    data-testid={`button-choose-${plan.id}`}
                  >
                    <Link href={price === 0 ? "/register" : `/payment?plan=${plan.id}`}>
                      {price === 0 ? "Start Free" : "Get Started"}
                    </Link>
                  </Button>
                </Card>
              );
            })}
          </div>

          <div className="mt-12 text-center">
            <p className="text-sm text-muted-foreground">
              All payments via UPI. Subscription activated within 24 hours after payment verification.
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Questions?{" "}
              <a href="mailto:support@astragpt.ai" className="text-primary underline underline-offset-2">
                Contact us
              </a>
            </p>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
