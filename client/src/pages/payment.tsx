import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/use-user";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  BrainCircuit, CheckCircle2, ArrowLeft, QrCode, Copy, Check,
  Coins, Shield, Zap, Star, Crown, Sparkles, Clock, ChevronRight,
  CreditCard, Smartphone, Timer,
} from "lucide-react";
import { PLAN_FEATURES, PLAN_PRICES, PLAN_NAMES, PLAN_COINS } from "@shared/schema";
import { cn } from "@/lib/utils";

const paymentSchema = z.object({
  utrNumber: z.string().min(8, "UTR number must be at least 8 characters"),
});

const PLAN_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  free: Zap, basic: Star, pro: Sparkles, premium: Crown, ultra: Shield,
};

const PLAN_COLORS: Record<string, { badge: string; accent: string; bg: string }> = {
  free:    { badge: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",     accent: "border-gray-200",                    bg: "bg-gray-50 dark:bg-gray-900/40" },
  basic:   { badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",   accent: "border-blue-200 dark:border-blue-800", bg: "bg-blue-50 dark:bg-blue-900/20" },
  pro:     { badge: "bg-primary text-primary-foreground",                                  accent: "border-primary",                       bg: "bg-primary/5" },
  premium: { badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300", accent: "border-amber-200 dark:border-amber-700", bg: "bg-amber-50 dark:bg-amber-900/20" },
  ultra:   { badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300", accent: "border-emerald-200 dark:border-emerald-700", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
};

const UPI_APPS = [
  {
    name: "PhonePe",
    color: "bg-purple-600 hover:bg-purple-700",
    icon: "🟣",
    buildUrl: (upiUrl: string) => upiUrl.replace("upi://", "phonepe://"),
  },
  {
    name: "Google Pay",
    color: "bg-blue-500 hover:bg-blue-600",
    icon: "🔵",
    buildUrl: (upiUrl: string) => upiUrl.replace("upi://", "tez://upi/"),
  },
  {
    name: "Paytm",
    color: "bg-sky-500 hover:bg-sky-600",
    icon: "🔷",
    buildUrl: (upiUrl: string) => upiUrl.replace("upi://pay?", "paytmmp://pay?"),
  },
  {
    name: "NAVI",
    color: "bg-orange-500 hover:bg-orange-600",
    icon: "🟠",
    buildUrl: (upiUrl: string) => upiUrl,
  },
  {
    name: "BHIM",
    color: "bg-green-600 hover:bg-green-700",
    icon: "🟢",
    buildUrl: (upiUrl: string) => upiUrl.replace("upi://", "bhim://upi/"),
  },
];

const COUNTDOWN_SECONDS = 30;

export default function PaymentPage() {
  const [location] = useLocation();
  const [, setLocation] = useLocation();
  const { user } = useUser();
  const { toast } = useToast();
  const rawPlan = new URLSearchParams(location.split("?")[1] || "").get("plan") || "pro";

  const isCoinPack = rawPlan.startsWith("coins_");
  const coinPackParts = isCoinPack ? rawPlan.split("_") : null;
  const coinPackAmount = coinPackParts ? parseInt(coinPackParts[1]) : 0;
  const coinPackPrice = coinPackParts ? parseInt(coinPackParts[2]) : 0;

  const plan = isCoinPack ? "pro" : rawPlan;
  const amount = isCoinPack ? coinPackPrice : (PLAN_PRICES[plan] || 499);
  const planName = isCoinPack ? `${coinPackAmount.toLocaleString()} Coin Pack` : (PLAN_NAMES[plan] || plan);
  const planCoins = isCoinPack ? coinPackAmount : (PLAN_COINS[plan] || 0);
  const features = isCoinPack
    ? [`${coinPackAmount.toLocaleString()} coins added to your balance`, "Never expire", "Use for any AI feature", "Instant activation after approval"]
    : (PLAN_FEATURES[plan] || []);
  const colors = isCoinPack ? PLAN_COLORS.premium : (PLAN_COLORS[plan] || PLAN_COLORS.pro);
  const PlanIcon = isCoinPack ? Coins : (PLAN_ICONS[plan] || Sparkles);

  const [success, setSuccess] = useState(false);
  const [copied, setCopied] = useState(false);

  // 30-second countdown after UTR entry
  const [countdown, setCountdown] = useState<number | null>(null);
  const [countdownDone, setCountdownDone] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data: publicSettings } = useQuery<{ upi_id: string }>({
    queryKey: ["/api/settings/public"],
  });

  const upiId = publicSettings?.upi_id || "astragpt@upi";
  const upiUrl = `upi://pay?pa=${upiId}&pn=AstraGpt&am=${amount}&cu=INR&tn=AstraGpt+${planName}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(upiUrl)}&size=250x250&bgcolor=ffffff&color=000000&margin=10`;

  const form = useForm({
    resolver: zodResolver(paymentSchema),
    defaultValues: { utrNumber: "" },
  });

  const utrValue = form.watch("utrNumber");

  useEffect(() => {
    if (utrValue.length >= 8 && countdown === null && !countdownDone) {
      setCountdown(COUNTDOWN_SECONDS);
    }
  }, [utrValue, countdown, countdownDone]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdownDone(true);
      setCountdown(null);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      setCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [countdown]);

  const submitMutation = useMutation({
    mutationFn: async (data: { utrNumber: string }) => {
      const res = await apiRequest("POST", "/api/payments", {
        plan: isCoinPack ? `coins_${coinPackAmount}` : plan,
        amount,
        utrNumber: data.utrNumber,
        type: isCoinPack ? "coin_pack" : "plan_upgrade",
        coinAmount: isCoinPack ? coinPackAmount : undefined,
      });
      return res.json();
    },
    onSuccess: () => {
      setSuccess(true);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
    onError: (e: any) => toast({ title: e.message || "Failed to submit payment", variant: "destructive" }),
  });

  function copyUpiId() {
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "UPI ID copied!" });
  }

  function handleUpiAppClick(buildUrl: (url: string) => string) {
    const appUrl = buildUrl(upiUrl);
    window.location.href = appUrl;
  }

  const canSubmit = countdownDone && !submitMutation.isPending;

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-sm text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
            <CreditCard className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Login Required</h2>
          <p className="text-sm text-muted-foreground">Please login to continue with your payment.</p>
          <Button className="w-full" onClick={() => setLocation(`/login?redirect=/payment?plan=${plan}`)}>
            Login to Continue
          </Button>
          <Button variant="outline" className="w-full" asChild>
            <Link href="/pricing"><a>Back to Pricing</a></Link>
          </Button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card className="border-card-border shadow-xl">
            <CardContent className="p-8 text-center space-y-5">
              <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10 text-emerald-500" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">
                  {isCoinPack ? "Coin Purchase Submitted!" : "Payment Submitted!"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  Your{" "}
                  <span className="font-semibold text-foreground">
                    {isCoinPack ? `${coinPackAmount.toLocaleString()} Coin Pack` : `${planName} Plan`}
                  </span>{" "}
                  payment of <span className="font-semibold text-foreground">₹{amount}</span> has been submitted.
                </p>
              </div>
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-left">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-amber-500" />
                  <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">What happens next?</p>
                </div>
                <ul className="space-y-1.5 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                    Admin reviews your UTR within 1–24 hours
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                    {isCoinPack
                      ? `${coinPackAmount.toLocaleString()} coins will be added to your account`
                      : "Your plan gets upgraded automatically"}
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                    You'll receive a notification when activated
                  </li>
                </ul>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" className="w-full" asChild>
                  <Link href="/pricing"><a>View Plans</a></Link>
                </Button>
                <Button className="w-full" asChild>
                  <Link href="/dashboard"><a>Go to Dashboard</a></Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="border-b border-border bg-background/95 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <Link href="/pricing">
            <a className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />Back to Pricing
            </a>
          </Link>
          <Link href="/">
            <a className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
                <BrainCircuit className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-foreground hidden sm:block">AstraGpt</span>
            </a>
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-xs text-muted-foreground hidden sm:block">Secure Payment</span>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">
            {isCoinPack ? "Buy Coin Pack" : "Complete Your Upgrade"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isCoinPack
              ? "Pay via UPI and enter your UTR number to add coins to your account"
              : "Pay via UPI and enter your transaction number to activate your plan"}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left: Order Summary */}
          <div className="lg:col-span-2 space-y-4">
            <Card className={cn("border-2 overflow-hidden", colors.accent)}>
              <div className={cn("p-5", colors.bg)}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-xl bg-white/80 dark:bg-background/50 shadow-sm flex items-center justify-center">
                    <PlanIcon className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <Badge className={cn("text-xs mb-1", colors.badge)}>{plan}</Badge>
                    <p className="font-bold text-foreground text-lg">{planName} Plan</p>
                  </div>
                </div>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-4xl font-extrabold text-foreground">₹{amount}</span>
                  <span className="text-muted-foreground text-sm">/month</span>
                </div>
              </div>
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center gap-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3">
                  <Coins className="w-6 h-6 text-amber-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-amber-700 dark:text-amber-400">
                      {planCoins >= 999999 ? "Unlimited Coins" : `${planCoins.toLocaleString()} Coins / month`}
                    </p>
                    <p className="text-xs text-muted-foreground">Credited on activation</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Included in this plan</p>
                  <ul className="space-y-2">
                    {features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card className="border-card-border">
              <CardContent className="p-5">
                <p className="text-sm font-semibold text-foreground mb-3">Order Summary</p>
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">{isCoinPack ? "Pack" : "Plan"}</span>
                    <span className="font-medium text-foreground">{planName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Type</span>
                    <span className="font-medium text-foreground">{isCoinPack ? "One-time top-up" : "Monthly"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Account</span>
                    <span className="font-medium text-foreground truncate max-w-[160px]">{user?.email}</span>
                  </div>
                  <Separator className="my-1" />
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-foreground">Total</span>
                    <span className="text-foreground text-lg">₹{amount}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right: Payment */}
          <div className="lg:col-span-3 space-y-4">
            <Card className="border-card-border">
              <CardContent className="p-5">
                {/* UPI App Quick Pay buttons */}
                <div className="mb-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Smartphone className="w-5 h-5 text-primary" />
                    <p className="font-semibold text-foreground">Pay with UPI App</p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {UPI_APPS.map((app) => (
                      <button
                        key={app.name}
                        onClick={() => handleUpiAppClick(app.buildUrl)}
                        className={cn(
                          "flex flex-col items-center gap-1.5 rounded-xl p-3 text-white text-xs font-semibold transition-all hover:scale-105 active:scale-95",
                          app.color
                        )}
                        data-testid={`button-upi-${app.name.toLowerCase().replace(" ", "-")}`}
                      >
                        <span className="text-xl">{app.icon}</span>
                        <span>{app.name}</span>
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 text-center">
                    Tap an app above to open it directly, or scan the QR code below
                  </p>
                </div>

                <Separator className="mb-5" />

                {/* QR + UPI ID */}
                <div className="flex items-center gap-2 mb-4">
                  <QrCode className="w-5 h-5 text-primary" />
                  <p className="font-semibold text-foreground">Scan QR or Use UPI ID</p>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-6 py-4 border-y border-border">
                  <div className="flex-shrink-0">
                    <div className="p-2 bg-white rounded-xl border border-border shadow-sm">
                      <img
                        src={qrUrl}
                        alt="UPI QR Code"
                        className="w-40 h-40 sm:w-44 sm:h-44"
                        data-testid="img-upi-qr"
                      />
                    </div>
                    <p className="text-xs text-center text-muted-foreground mt-2">Scan with any UPI app</p>
                  </div>
                  <div className="flex-1 space-y-3 w-full">
                    <div className="space-y-1">
                      <p className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">UPI ID</p>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-muted rounded-lg px-3 py-2 font-mono text-sm font-semibold text-foreground truncate">
                          {upiId}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-9 px-3 flex-shrink-0"
                          onClick={copyUpiId}
                          data-testid="button-copy-upi"
                        >
                          {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                        </Button>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">Amount to Pay</p>
                      <div className="mt-1 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg px-3 py-2 inline-block">
                        <span className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">₹{amount}</span>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1 bg-muted/50 rounded-lg p-3">
                      <p className="font-medium text-foreground mb-1">Important:</p>
                      <p>• Pay exactly ₹{amount} — not more, not less</p>
                      <p>• Use "AstraGpt {planName}" as payment note</p>
                      <p>• Save the UTR/reference number after paying</p>
                    </div>
                  </div>
                </div>

                {/* UTR Form */}
                <div className="mt-5">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                      ✓
                    </div>
                    <p className="font-semibold text-foreground text-sm">Enter Your UTR / Transaction Number</p>
                  </div>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit((d) => submitMutation.mutate(d))} className="space-y-4">
                      <FormField
                        control={form.control}
                        name="utrNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium">
                              UTR Number
                              <span className="text-muted-foreground font-normal ml-1">(from your UPI app after payment)</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="e.g. 123456789012"
                                className="font-mono text-base"
                                {...field}
                                data-testid="input-utr-number"
                              />
                            </FormControl>
                            <FormMessage />
                            <p className="text-xs text-muted-foreground">
                              Find this in your UPI app → Transactions → Latest payment → Reference/UTR number
                            </p>
                          </FormItem>
                        )}
                      />

                      {/* Countdown timer */}
                      {countdown !== null && (
                        <div className="flex items-center gap-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 rounded-xl p-4">
                          <Timer className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 animate-pulse" />
                          <div>
                            <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                              Verifying your UTR — please wait <span className="font-bold text-lg">{countdown}s</span>
                            </p>
                            <p className="text-xs text-muted-foreground">This helps prevent duplicate payments</p>
                          </div>
                        </div>
                      )}

                      {countdownDone && (
                        <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-300 dark:border-emerald-700 rounded-xl p-3">
                          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                          Verification complete. You can now submit your payment.
                        </div>
                      )}

                      <Button
                        type="submit"
                        className="w-full h-12 text-base font-semibold"
                        disabled={!canSubmit}
                        data-testid="button-submit-payment"
                      >
                        {submitMutation.isPending ? (
                          <span className="flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Submitting Payment...
                          </span>
                        ) : countdown !== null ? (
                          <span className="flex items-center gap-2">
                            <Timer className="w-5 h-5" />
                            Please wait {countdown}s...
                          </span>
                        ) : !countdownDone ? (
                          <span className="flex items-center gap-2">
                            <CheckCircle2 className="w-5 h-5" />
                            Submit & Activate Plan
                          </span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <CheckCircle2 className="w-5 h-5" />
                            Submit & Activate Plan
                          </span>
                        )}
                      </Button>
                    </form>
                  </Form>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { icon: Shield, label: "Secure", sub: "Bank-grade safety" },
                { icon: Clock, label: "1–24 hrs", sub: "Activation time" },
                { icon: CheckCircle2, label: "Verified", sub: "Admin reviewed" },
              ].map((item) => (
                <div key={item.label} className="bg-card border border-border rounded-xl p-3">
                  <item.icon className="w-5 h-5 text-primary mx-auto mb-1.5" />
                  <p className="text-sm font-semibold text-foreground">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.sub}</p>
                </div>
              ))}
            </div>

            <p className="text-xs text-center text-muted-foreground">
              Need help? Contact us at{" "}
              <Link href="/contact"><a className="text-primary underline">contact page</a></Link>
              {" "}or email support@astragpt.ai
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
