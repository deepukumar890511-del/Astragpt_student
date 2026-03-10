import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/use-user";
import { apiRequest } from "@/lib/queryClient";
import { BrainCircuit, CheckCircle, QrCode, ArrowLeft } from "lucide-react";
import { PLAN_FEATURES, PLAN_PRICES } from "@shared/schema";
import { cn } from "@/lib/utils";

const paymentSchema = z.object({
  utrNumber: z.string().min(8, "Enter a valid UTR number"),
});

const planColors: Record<string, string> = {
  free: "bg-gray-100 text-gray-700",
  basic: "bg-blue-100 text-blue-700",
  pro: "bg-purple-100 text-purple-700",
  premium: "bg-amber-100 text-amber-700",
  ultra: "bg-emerald-100 text-emerald-700",
};

export default function PaymentPage() {
  const [location] = useLocation();
  const { user } = useUser();
  const { toast } = useToast();
  const plan = new URLSearchParams(location.split("?")[1] || "").get("plan") || "pro";
  const amount = PLAN_PRICES[plan] || 499;
  const [success, setSuccess] = useState(false);

  const { data: publicSettings } = useQuery<{ upi_id: string; google_login_enabled: string }>({
    queryKey: ["/api/settings/public"],
  });

  const upiId = publicSettings?.upi_id || "astragpt@upi";
  const upiUrl = `upi://pay?pa=${upiId}&pn=AstraGpt&am=${amount}&cu=INR&tn=AstraGpt+${plan}+Plan`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(upiUrl)}&size=200x200&bgcolor=ffffff`;

  const form = useForm({
    resolver: zodResolver(paymentSchema),
    defaultValues: { utrNumber: "" },
  });

  const submitMutation = useMutation({
    mutationFn: async (data: { utrNumber: string }) => {
      const res = await apiRequest("POST", "/api/payments", { plan, amount, utrNumber: data.utrNumber });
      return res.json();
    },
    onSuccess: () => {
      setSuccess(true);
      toast({ title: "Payment submitted! Admin will verify and activate your plan." });
    },
    onError: () => toast({ title: "Failed to submit payment", variant: "destructive" }),
  });

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-sm border-card-border">
          <CardContent className="p-8 text-center">
            <p className="text-foreground font-medium mb-3">Please login to continue</p>
            <Button asChild><Link href="/login"><a>Login</a></Link></Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-sm border-card-border">
          <CardContent className="p-8 text-center space-y-4">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
            <h2 className="text-xl font-bold text-foreground">Payment Submitted!</h2>
            <p className="text-sm text-muted-foreground">Your {plan.toUpperCase()} plan payment has been submitted. Admin will verify and activate your subscription.</p>
            <Button asChild className="w-full"><Link href="/dashboard"><a>Go to Dashboard</a></Link></Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-10 px-4">
      {/* Header */}
      <div className="max-w-xl mx-auto mb-8">
        <Link href="/pricing">
          <a className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4">
            <ArrowLeft className="w-4 h-4" />Back to Pricing
          </a>
        </Link>
        <div className="flex items-center gap-2 mb-1">
          <BrainCircuit className="w-6 h-6 text-primary" />
          <span className="text-xl font-bold text-foreground">AstraGpt</span>
        </div>
        <h1 className="text-2xl font-bold text-foreground">Complete Your Payment</h1>
      </div>

      <div className="max-w-xl mx-auto grid grid-cols-1 gap-5">
        {/* Plan Summary */}
        <Card className="border-card-border">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <Badge className={cn("capitalize text-xs mb-1", planColors[plan])}>{plan}</Badge>
                <p className="text-2xl font-bold text-foreground">₹{amount}<span className="text-sm font-normal text-muted-foreground">/month</span></p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Upgrading to</p>
                <p className="font-semibold text-foreground capitalize">{plan} Plan</p>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-xs font-medium text-muted-foreground mb-2">Included features:</p>
              <ul className="space-y-1">
                {(PLAN_FEATURES[plan] || []).map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CheckCircle className="w-3.5 h-3.5 text-primary flex-shrink-0" />{f}
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* UPI QR Code */}
        <Card className="border-card-border" data-testid="card-payment-qr">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <QrCode className="w-4 h-4" />Pay via UPI
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="flex-shrink-0">
                <img src={qrUrl} alt="UPI QR Code" className="w-48 h-48 rounded-lg border border-border" data-testid="img-upi-qr" />
              </div>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">UPI ID</p>
                  <p className="font-mono font-semibold text-foreground">{upiId}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Amount</p>
                  <p className="font-bold text-foreground text-lg">₹{amount}</p>
                </div>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>1. Scan QR with any UPI app</p>
                  <p>2. Pay ₹{amount} to <span className="font-mono font-medium text-foreground">{upiId}</span></p>
                  <p>3. Copy the UTR/transaction number</p>
                  <p>4. Enter it below and submit</p>
                </div>
              </div>
            </div>

            {/* UTR Form */}
            <Form {...form}>
              <form onSubmit={form.handleSubmit((d) => submitMutation.mutate(d))} className="space-y-3 pt-3 border-t border-border">
                <FormField
                  control={form.control}
                  name="utrNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>UTR / Transaction Reference Number</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter 12-digit UTR number" {...field} data-testid="input-utr-number" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={submitMutation.isPending} data-testid="button-submit-payment">
                  {submitMutation.isPending ? "Submitting..." : "Submit Payment"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Payments are verified by admin within 1-24 hours. For support, contact admin.
        </p>
      </div>
    </div>
  );
}
