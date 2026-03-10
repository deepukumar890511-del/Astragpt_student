import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useUser } from "@/hooks/use-user";
import {
  BrainCircuit, CheckCircle2, Zap, Shield, Crown, Star, Sparkles, Coins,
  ArrowRight, ChevronDown, ChevronUp, Bot,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PLAN_FEATURES, PLAN_PRICES, PLAN_NAMES, PLAN_COINS, AGENT_LIMITS } from "@shared/schema";

const PLANS = [
  {
    key: "free",
    icon: Zap,
    iconColor: "text-gray-500",
    iconBg: "bg-gray-100 dark:bg-gray-800",
    border: "border-border",
    badge: "",
    cta: "Start Free",
    highlight: false,
  },
  {
    key: "basic",
    icon: Star,
    iconColor: "text-blue-500",
    iconBg: "bg-blue-50 dark:bg-blue-900/30",
    border: "border-blue-200 dark:border-blue-800",
    badge: "",
    cta: "Get Starter",
    highlight: false,
  },
  {
    key: "pro",
    icon: Sparkles,
    iconColor: "text-primary",
    iconBg: "bg-primary/10",
    border: "border-primary",
    badge: "Most Popular",
    cta: "Get Pro",
    highlight: true,
  },
  {
    key: "premium",
    icon: Crown,
    iconColor: "text-amber-500",
    iconBg: "bg-amber-50 dark:bg-amber-900/30",
    border: "border-amber-300 dark:border-amber-700",
    badge: "Best Value",
    cta: "Get Growth",
    highlight: false,
  },
  {
    key: "ultra",
    icon: Shield,
    iconColor: "text-emerald-500",
    iconBg: "bg-emerald-50 dark:bg-emerald-900/30",
    border: "border-emerald-300 dark:border-emerald-700",
    badge: "Unlimited",
    cta: "Get Ultra",
    highlight: false,
  },
];

const FAQ = [
  {
    q: "How does UPI payment work?",
    a: "Select a plan, go to the payment page, scan the QR code with any UPI app (GPay, PhonePe, Paytm), enter your UTR/reference number, and we'll activate your plan within a few hours after admin verification.",
  },
  {
    q: "What are coins and how do I use them?",
    a: "Coins are credits used to access AI features. Each plan gets a monthly coin allocation: YouTube transcript costs 10, Flashcards/Quiz/Mind Map cost 15, AI Writer costs 10, Document Summary costs 20, Image Generation costs 30, and Thumbnail costs 40 coins. AI Chat is always free. Ultra plan users have unlimited coins.",
  },
  {
    q: "Can I switch plans?",
    a: "Yes, you can upgrade to any higher plan at any time. Contact admin support to downgrade. Unused coins do not roll over between billing cycles.",
  },
  {
    q: "Is there a free trial?",
    a: "The Free plan is permanently free with 100 starter coins and no credit card required. You can use YouTube transcripts, basic AI chat, and up to 3 notes.",
  },
  {
    q: "How quickly is my plan activated?",
    a: "After you submit your UTR number, our admin team verifies and activates your plan within 1–24 hours (typically within 2–3 hours during business hours).",
  },
];

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-5 text-left hover:bg-accent/40 transition-colors"
      >
        <span className="font-semibold text-foreground text-sm">{q}</span>
        {open ? <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
      </button>
      {open && (
        <div className="px-5 pb-5">
          <p className="text-sm text-muted-foreground leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  );
}

export default function PricingPage() {
  const { user } = useUser();
  const [, setLocation] = useLocation();

  function handleUpgrade(planKey: string) {
    if (!user) {
      setLocation("/register");
      return;
    }
    setLocation(`/payment?plan=${planKey}`);
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <Link href="/">
            <a className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <BrainCircuit className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground">AstraGpt</span>
            </a>
          </Link>
          <div className="flex items-center gap-3">
            {user ? (
              <Button size="sm" asChild>
                <Link href="/dashboard"><a>Dashboard</a></Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/login"><a>Login</a></Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href="/register"><a>Get Started Free</a></Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="py-16 px-4 sm:px-6">
        {/* Hero */}
        <div className="text-center mb-16 max-w-3xl mx-auto">
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">Pricing</Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground mb-5 leading-tight">
            Simple, transparent pricing
          </h1>
          <p className="text-lg text-muted-foreground">
            Start free, scale with your needs. All plans include full access to AstraGpt's AI tools.
            Pay once per month via UPI — no hidden fees.
          </p>
        </div>

        {/* Coin Cost Quick Reference */}
        <div className="max-w-3xl mx-auto mb-12">
          <div className="bg-card border border-border rounded-2xl p-5">
            <p className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-500" />Coin Costs per Feature
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {[
                { label: "YT Transcript", cost: 10 },
                { label: "Flashcards", cost: 15 },
                { label: "Quiz", cost: 15 },
                { label: "Mind Map", cost: 15 },
                { label: "Doc Summary", cost: 20 },
                { label: "AI Writer", cost: 10 },
                { label: "Image Gen", cost: 30 },
                { label: "Thumbnail", cost: 40 },
              ].map((item) => (
                <div key={item.label} className="text-center bg-muted rounded-lg px-2 py-2">
                  <p className="text-xs font-bold text-amber-600 dark:text-amber-400">{item.cost} coins</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Plan cards */}
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mb-20">
          {PLANS.map((plan) => {
            const price = PLAN_PRICES[plan.key];
            const features = PLAN_FEATURES[plan.key] || [];
            const coins = PLAN_COINS[plan.key];
            const agentLimit = AGENT_LIMITS[plan.key];
            const isCurrent = user?.plan === plan.key;
            const planName = PLAN_NAMES[plan.key];
            const Icon = plan.icon;

            return (
              <div
                key={plan.key}
                className={cn(
                  "relative flex flex-col rounded-2xl border-2 bg-card p-6 transition-all",
                  plan.highlight ? "shadow-xl scale-[1.02]" : "hover:shadow-md",
                  isCurrent && "ring-2 ring-primary/30",
                  plan.border
                )}
                data-testid={`card-pricing-${plan.key}`}
              >
                {/* Badge */}
                {plan.badge && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap">
                    <Badge className={cn(
                      "text-xs px-3 py-1",
                      plan.highlight ? "bg-primary text-primary-foreground" : "bg-amber-500 text-white"
                    )}>
                      {plan.badge}
                    </Badge>
                  </div>
                )}
                {isCurrent && (
                  <div className="absolute -top-3.5 right-4">
                    <Badge className="bg-emerald-500 text-white text-xs px-2 py-1">Current</Badge>
                  </div>
                )}

                {/* Icon + Name */}
                <div className="flex items-center gap-3 mb-4">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", plan.iconBg)}>
                    <Icon className={cn("w-5 h-5", plan.iconColor)} />
                  </div>
                  <div>
                    <p className="font-bold text-foreground">{planName}</p>
                    <p className="text-xs text-muted-foreground capitalize">{plan.key} tier</p>
                  </div>
                </div>

                {/* Price */}
                <div className="mb-4">
                  {price === 0 ? (
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-foreground">Free</span>
                      <span className="text-sm text-muted-foreground">forever</span>
                    </div>
                  ) : (
                    <div className="flex items-baseline gap-1">
                      <span className="text-sm font-medium text-muted-foreground">₹</span>
                      <span className="text-3xl font-extrabold text-foreground">{price}</span>
                      <span className="text-sm text-muted-foreground">/mo</span>
                    </div>
                  )}
                </div>

                {/* Coin highlight */}
                <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-900/20 rounded-xl px-3 py-2 mb-5">
                  <Coins className="w-4 h-4 text-amber-500 flex-shrink-0" />
                  <span className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                    {coins >= 999999 ? "Unlimited coins" : `${coins.toLocaleString()} coins/mo`}
                  </span>
                </div>

                {/* Features */}
                <ul className="flex-1 space-y-2.5 mb-6">
                  {features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                  {agentLimit > 0 && (
                    <li className="flex items-start gap-2 text-sm text-muted-foreground">
                      <Bot className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                      <span>{agentLimit >= 999 ? "Unlimited custom agents" : `${agentLimit} custom agent${agentLimit > 1 ? "s" : ""}`}</span>
                    </li>
                  )}
                </ul>

                {/* CTA */}
                {isCurrent ? (
                  <Button className="w-full" variant="secondary" disabled>
                    ✓ Current Plan
                  </Button>
                ) : price === 0 ? (
                  <Button className="w-full" variant="outline" asChild>
                    <Link href="/register"><a>{plan.cta}</a></Link>
                  </Button>
                ) : (
                  <Button
                    className="w-full gap-2"
                    variant={plan.highlight ? "default" : "outline"}
                    onClick={() => handleUpgrade(plan.key)}
                    data-testid={`button-upgrade-${plan.key}`}
                  >
                    {plan.cta}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        {/* Coin Top-Up Packs */}
        <div className="max-w-4xl mx-auto mb-20">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-2">Need More Coins?</h2>
            <p className="text-sm text-muted-foreground">Top up your coin balance without changing your plan</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {[
              { coins: 500, price: 99, label: "Starter Pack", desc: "Great for light use", popular: false },
              { coins: 2000, price: 299, label: "Power Pack", desc: "Best value for regulars", popular: true },
              { coins: 10000, price: 999, label: "Mega Pack", desc: "For heavy AI users", popular: false },
            ].map((pack) => (
              <div
                key={pack.coins}
                className={cn(
                  "relative bg-card border-2 rounded-2xl p-5 text-center transition-all hover:shadow-md",
                  pack.popular ? "border-primary shadow-lg" : "border-border"
                )}
              >
                {pack.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground text-xs px-3">Best Value</Badge>
                  </div>
                )}
                <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mx-auto mb-3">
                  <Coins className="w-6 h-6 text-amber-500" />
                </div>
                <p className="text-2xl font-extrabold text-foreground">{pack.coins.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground mb-1">coins</p>
                <p className="text-xs text-muted-foreground mb-4">{pack.desc}</p>
                <div className="text-xl font-bold text-foreground mb-4">₹{pack.price}</div>
                <Button
                  className="w-full"
                  variant={pack.popular ? "default" : "outline"}
                  onClick={() => handleUpgrade(`coins_${pack.coins}_${pack.price}`)}
                  data-testid={`button-buy-coins-${pack.coins}`}
                >
                  Buy {pack.label}
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold text-foreground text-center mb-8">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {FAQ.map((item) => <FAQItem key={item.q} q={item.q} a={item.a} />)}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="max-w-xl mx-auto mt-16 text-center">
          <div className="bg-card border border-border rounded-2xl p-8">
            <BrainCircuit className="w-10 h-10 text-primary mx-auto mb-3" />
            <h3 className="text-xl font-bold text-foreground mb-2">Not sure which plan to choose?</h3>
            <p className="text-sm text-muted-foreground mb-5">
              Start with the free plan and upgrade when you're ready. No commitments.
            </p>
            <Button asChild>
              <Link href={user ? "/dashboard" : "/register"}>
                <a className="gap-2 inline-flex items-center">
                  Get Started <ArrowRight className="w-4 h-4" />
                </a>
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
