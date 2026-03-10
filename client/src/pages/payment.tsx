import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useUser } from "@/hooks/use-user";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Check, CreditCard, QrCode, Loader2, CheckCircle, AlertCircle, Info } from "lucide-react";
import { PLAN_PRICES, PLAN_FEATURES } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

const paymentSchema = z.object({
  utrNumber: z.string().min(6, "UTR number must be at least 6 characters").max(50, "Invalid UTR"),
});

type PaymentForm = z.infer<typeof paymentSchema>;

const PLAN_NAMES: Record<string, string> = {
  basic: "Basic",
  pro: "Pro",
  premium: "Premium",
  ultra: "Ultra",
};

export default function PaymentPage() {
  const [location] = useLocation();
  const plan = new URLSearchParams(location.split("?")[1] || "").get("plan") || "pro";
  const { user } = useUser();
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);

  const { data: settings } = useQuery<Record<string, string>>({
    queryKey: ["/api/settings/public"],
  });

  const upiId = settings?.upi_id || "astragpt@upi";
  const amount = PLAN_PRICES[plan] || 499;
  const planFeatures = PLAN_FEATURES[plan] || [];
  const upiLink = `upi://pay?pa=${upiId}&pn=AstraGpt&am=${amount}&cu=INR&tn=${PLAN_NAMES[plan] || plan} Plan`;

  const form = useForm<PaymentForm>({
    resolver: zodResolver(paymentSchema),
    defaultValues: { utrNumber: "" },
  });

  const submitPayment = useMutation({
    mutationFn: async (data: PaymentForm) => {
      const r = await apiRequest("POST", "/api/payments", {
        plan,
        amount,
        utrNumber: data.utrNumber,
      });
      return r.json();
    },
    onSuccess: () => {
      setSubmitted(true);
      toast({ title: "Payment submitted!", description: "Admin will verify and activate your subscription." });
    },
    onError: (err: any) => {
      toast({ title: "Failed to submit", description: err.message, variant: "destructive" });
    },
  });

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
          <div className="text-center max-w-sm px-4">
            <p className="text-muted-foreground mb-4">Please login to make a payment.</p>
            <Button asChild><Link href="/login">Login</Link></Button>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
          <div className="text-center max-w-md px-4">
            <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-5">
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-2">Payment Submitted!</h2>
            <p className="text-muted-foreground mb-6">
              Your payment is being reviewed. Admin will verify and activate your <strong className="capitalize">{plan}</strong> plan within 24 hours.
            </p>
            <Button asChild><Link href="/dashboard">Go to Dashboard</Link></Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-10">
          <Badge variant="secondary" className="mb-3 text-xs">
            <CreditCard className="w-3 h-3 mr-1.5" />
            Secure Payment
          </Badge>
          <h1 className="text-3xl font-bold text-foreground">Complete Your Purchase</h1>
          <p className="text-muted-foreground mt-1">Pay via UPI to unlock your plan</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left: QR Code & UPI Info */}
          <div className="space-y-4">
            <Card className="border-card-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  <span className="capitalize">{plan}</span> Plan — ₹{amount}/month
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 mb-5">
                  {planFeatures.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="border-card-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-primary" />
                  Scan QR to Pay
                </CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <div className="bg-white p-4 rounded-xl inline-block mb-3">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiLink)}`}
                    alt="UPI QR Code"
                    className="w-44 h-44"
                    data-testid="img-upi-qr"
                  />
                </div>
                <p className="text-sm font-medium text-foreground">{upiId}</p>
                <p className="text-xs text-muted-foreground mt-1">Scan with any UPI app (GPay, PhonePe, Paytm)</p>
                <a
                  href={upiLink}
                  className="inline-block mt-3 text-xs text-primary underline underline-offset-2"
                  data-testid="link-upi-pay"
                >
                  Click to pay on mobile
                </a>
              </CardContent>
            </Card>
          </div>

          {/* Right: UTR Form */}
          <div className="space-y-4">
            <Card className="border-card-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Payment Amount</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-foreground">₹{amount}</div>
                <p className="text-sm text-muted-foreground capitalize">{plan} Plan - 1 Month</p>
              </CardContent>
            </Card>

            <div className="p-4 rounded-lg bg-primary/5 border border-primary/10">
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <div className="text-xs text-muted-foreground space-y-1">
                  <p><strong className="text-foreground">How to pay:</strong></p>
                  <p>1. Scan the QR code with any UPI app</p>
                  <p>2. Pay ₹{amount} to <strong className="text-foreground">{upiId}</strong></p>
                  <p>3. Note the UTR/Transaction ID from your app</p>
                  <p>4. Enter the UTR below and submit</p>
                </div>
              </div>
            </div>

            <Card className="border-card-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Confirm Payment</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit((d) => submitPayment.mutate(d))} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="utrNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>UTR / Transaction ID</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="e.g. 123456789012"
                              data-testid="input-utr"
                            />
                          </FormControl>
                          <FormMessage />
                          <p className="text-xs text-muted-foreground">
                            Find this in your UPI app's transaction history
                          </p>
                        </FormItem>
                      )}
                    />
                    <Button type="submit" className="w-full" disabled={submitPayment.isPending} data-testid="button-submit-payment">
                      {submitPayment.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      Submit Payment
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50">
              <AlertCircle className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
              <p className="text-xs text-muted-foreground">
                Activation within 24 hours after admin verification. Contact us if delayed.
              </p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
