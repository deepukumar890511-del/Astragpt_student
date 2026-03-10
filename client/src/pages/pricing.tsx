import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useUser } from "@/hooks/use-user";
import { BrainCircuit, CheckCircle, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { PLAN_FEATURES, PLAN_PRICES } from "@shared/schema";

const PLAN_NAMES = ["free", "basic", "pro", "premium", "ultra"];

const planColors: Record<string, string> = {
  free: "border-card-border",
  basic: "border-blue-200 dark:border-blue-800",
  pro: "border-primary ring-1 ring-primary/20 shadow-lg",
  premium: "border-amber-200 dark:border-amber-800",
  ultra: "border-emerald-200 dark:border-emerald-800",
};

const planBadgeColors: Record<string, string> = {
  free: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  basic: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  pro: "bg-primary text-primary-foreground",
  premium: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  ultra: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
};

export default function PricingPage() {
  const { user } = useUser();

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <Link href="/">
            <a className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <BrainCircuit className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground">AstraGpt</span>
            </a>
          </Link>
          <div className="flex items-center gap-3">
            {user ? (
              <Button size="sm" asChild><Link href="/dashboard"><a>Dashboard</a></Link></Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" asChild><Link href="/login"><a>Login</a></Link></Button>
                <Button size="sm" asChild><Link href="/register"><a>Get Started</a></Link></Button>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h1 className="text-4xl font-bold text-foreground mb-4">Simple, affordable pricing</h1>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              Start free and scale as you grow. All plans include access to our core AI tools.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {PLAN_NAMES.map((plan) => {
              const price = PLAN_PRICES[plan];
              const features = PLAN_FEATURES[plan] || [];
              const isPopular = plan === "pro";
              const isCurrent = user?.plan === plan;

              return (
                <div
                  key={plan}
                  className={cn("relative flex flex-col rounded-2xl border bg-card p-6 transition-all hover:shadow-md", planColors[plan])}
                  data-testid={`card-pricing-${plan}`}
                >
                  {isPopular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="bg-primary text-primary-foreground px-3 text-xs">Most Popular</Badge>
                    </div>
                  )}
                  <div className="mb-4">
                    <Badge className={cn("text-xs capitalize mb-3", planBadgeColors[plan])}>{plan}</Badge>
                    <div className="flex items-baseline gap-1">
                      {price === 0 ? (
                        <span className="text-3xl font-bold text-foreground">Free</span>
                      ) : (
                        <>
                          <span className="text-3xl font-bold text-foreground">₹{price}</span>
                          <span className="text-sm text-muted-foreground">/mo</span>
                        </>
                      )}
                    </div>
                  </div>
                  <ul className="flex-1 space-y-2.5 mb-6">
                    {features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-muted-foreground">{f}</span>
                      </li>
                    ))}
                  </ul>
                  {isCurrent ? (
                    <Button className="w-full" variant="secondary" disabled>Current Plan</Button>
                  ) : price === 0 ? (
                    <Button className="w-full" variant={isPopular ? "default" : "outline"} asChild>
                      <Link href="/register"><a>Get Started Free</a></Link>
                    </Button>
                  ) : (
                    <Button className="w-full" variant={isPopular ? "default" : "outline"} asChild data-testid={`button-upgrade-${plan}`}>
                      <Link href={`/payment?plan=${plan}`}><a>Get {plan.charAt(0).toUpperCase() + plan.slice(1)}</a></Link>
                    </Button>
                  )}
                </div>
              );
            })}
          </div>

          {/* FAQ */}
          <div className="mt-20 max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold text-foreground text-center mb-8">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {[
                { q: "How does UPI payment work?", a: "Select a plan, scan the QR code with any UPI app, enter your UTR number, and we'll activate your plan within a few hours after admin verification." },
                { q: "Can I switch plans?", a: "Yes, you can upgrade your plan at any time. Contact admin to downgrade." },
                { q: "Is there a free trial?", a: "The Free plan is permanently free with no credit card required. You can use Hindi transcripts, basic chat, and up to 3 notes." },
                { q: "What languages are supported?", a: "Basic plan and above support 12+ languages including English, Hindi, Spanish, French, German, Japanese, Korean, Chinese, Arabic, Russian, Italian, and Portuguese." },
              ].map((item) => (
                <div key={item.q} className="p-5 rounded-xl bg-card border border-card-border">
                  <p className="font-semibold text-foreground mb-2">{item.q}</p>
                  <p className="text-sm text-muted-foreground">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
