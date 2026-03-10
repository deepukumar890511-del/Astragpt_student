import { Link } from "wouter";
import { BrainCircuit, AlertCircle, CheckCircle2, XCircle, Clock, Mail } from "lucide-react";

export default function RefundPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-background/95 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <Link href="/">
            <a className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
                <BrainCircuit className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-foreground">AstraGpt</span>
            </a>
          </Link>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link>
            <Link href="/login" className="hover:text-foreground transition-colors">Login</Link>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-foreground mb-3">Refund Policy</h1>
          <p className="text-muted-foreground">Last updated: March 2025</p>
        </div>

        <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">

          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-5">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-amber-700 dark:text-amber-400 mb-1">Important Notice</p>
                <p>
                  AstraGpt processes all payments manually via UPI. Please read this policy carefully before making a payment. All purchases are subject to the terms outlined below.
                </p>
              </div>
            </div>
          </div>

          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">1. Payment Processing</h2>
            <p>
              All payments on AstraGpt are processed via UPI (Unified Payments Interface). After you make a payment and submit your UTR (Unique Transaction Reference) number, our admin team manually verifies and activates your plan within 1–24 hours.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">2. Refund Eligibility</h2>
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 rounded-xl border border-border bg-card">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground mb-1">Eligible for Refund</p>
                  <ul className="space-y-1 list-disc list-inside">
                    <li>Payment was made but plan was not activated within 48 hours</li>
                    <li>Duplicate payment made by mistake for the same plan</li>
                    <li>Technical error caused incorrect amount to be charged</li>
                    <li>Payment verified by admin but coins/plan not credited to account</li>
                  </ul>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-xl border border-border bg-card">
                <XCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground mb-1">Not Eligible for Refund</p>
                  <ul className="space-y-1 list-disc list-inside">
                    <li>Change of mind after plan activation</li>
                    <li>Coins that have been used for AI generation</li>
                    <li>Partial month usage of a subscription plan</li>
                    <li>Requests made more than 7 days after payment</li>
                    <li>Account suspended due to violation of Terms of Service</li>
                    <li>Incorrect UTR number submitted leading to payment mismatch</li>
                  </ul>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">3. How to Request a Refund</h2>
            <p className="mb-4">To request a refund, please contact us at <a href="mailto:support@astragpt.ai" className="text-primary underline">support@astragpt.ai</a> with the following information:</p>
            <div className="bg-card border border-border rounded-xl p-4 space-y-2">
              <p className="font-medium text-foreground">Required Information:</p>
              <ul className="space-y-1 list-disc list-inside">
                <li>Your registered email address</li>
                <li>UTR number of the payment</li>
                <li>Amount paid and plan purchased</li>
                <li>Date and time of payment</li>
                <li>Reason for refund request</li>
                <li>Screenshot of the payment from your UPI app (if available)</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">4. Refund Timeline</h2>
            <div className="flex items-start gap-3 p-4 rounded-xl border border-border bg-card">
              <Clock className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground mb-1">Processing Time</p>
                <ul className="space-y-1">
                  <li><span className="font-medium text-foreground">Review:</span> 2–3 business days to review your refund request</li>
                  <li><span className="font-medium text-foreground">Processing:</span> 5–7 business days to process the refund</li>
                  <li><span className="font-medium text-foreground">Credit:</span> Additional 3–5 business days for the amount to reflect in your bank account</li>
                </ul>
                <p className="mt-2 text-xs">Refunds are processed to the original UPI account used for payment.</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">5. Plan Cancellation</h2>
            <p>
              AstraGpt plans are monthly subscriptions. You can choose not to renew your plan at any time. Since our system does not auto-debit, your plan simply expires at the end of the month. There is no need to "cancel" — just don't repurchase. Unused coins from the current month will remain in your account for 30 days after plan expiry.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">6. Coin Pack Refunds</h2>
            <p>
              Coin packs (one-time top-ups) are non-refundable once activated. If coins have not been activated due to a technical error or non-verification, you may request a full refund within 7 days of purchase.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">7. Contact Us</h2>
            <div className="flex items-start gap-3 p-4 rounded-xl border border-border bg-card">
              <Mail className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-foreground font-medium">For any payment or refund queries:</p>
                <p className="mt-1">Email: <a href="mailto:support@astragpt.ai" className="text-primary underline">support@astragpt.ai</a></p>
                <p>Response time: Within 24–48 hours on business days</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">8. Changes to This Policy</h2>
            <p>
              We reserve the right to modify this Refund Policy at any time. Changes will be effective immediately upon posting on this page. Continued use of AstraGpt after changes constitutes acceptance of the updated policy.
            </p>
          </section>
        </div>
      </div>

      <footer className="border-t border-border mt-12 py-8 px-4 text-center">
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
          <Link href="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link>
          <Link href="/faq" className="hover:text-foreground transition-colors">FAQ</Link>
          <Link href="/contact" className="hover:text-foreground transition-colors">Contact</Link>
        </div>
        <p className="text-xs text-muted-foreground mt-4">© 2025 AstraGpt. All rights reserved.</p>
      </footer>
    </div>
  );
}
