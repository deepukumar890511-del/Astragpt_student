import { useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, Bug, CheckCircle, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/use-user";

const PAGES = [
  "Dashboard", "AI Chat", "YouTube Transcript", "AI Writer",
  "Image Generator", "Notes", "Flashcards", "Quiz",
  "Mind Map", "Documents", "Settings", "Admin Panel",
  "Login / Register", "Pricing / Payment", "Other",
];

export default function ReportErrorPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    page: "",
    description: "",
    steps: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.description) return;
    setLoading(true);
    try {
      const res = await fetch("/api/report-error", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setSubmitted(true);
      } else {
        toast({ title: "Failed to submit report. Please try again.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Network error. Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card/50">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-4">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/"><a className="flex items-center gap-1.5"><ArrowLeft className="w-4 h-4" />Back</a></Link>
          </Button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        {submitted ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-5">
              <CheckCircle className="w-9 h-9 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-3">Bug Report Submitted!</h2>
            <p className="text-muted-foreground mb-8 max-w-sm mx-auto">
              Thank you for helping us improve AstraGpt. Our team will review your report and work on a fix.
            </p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={() => { setSubmitted(false); setForm({ ...form, description: "", steps: "", page: "" }); }}>
                Report Another
              </Button>
              <Button asChild><Link href="/"><a>Go Home</a></Link></Button>
            </div>
          </div>
        ) : (
          <>
            <div className="text-center mb-8">
              <div className="w-12 h-12 rounded-xl bg-destructive/10 flex items-center justify-center mx-auto mb-4">
                <Bug className="w-6 h-6 text-destructive" />
              </div>
              <h1 className="text-3xl font-bold text-foreground mb-3">Report an Error</h1>
              <p className="text-muted-foreground">Found a bug or something not working right? Let us know and we'll fix it.</p>
            </div>

            {/* Tips */}
            <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 mb-6">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-700 dark:text-amber-300">
                The more detail you provide, the faster we can fix the issue. Please include steps to reproduce if possible.
              </p>
            </div>

            <Card className="border-border">
              <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Page */}
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Affected Page / Feature</label>
                    <Select value={form.page} onValueChange={(v) => setForm({ ...form, page: v })}>
                      <SelectTrigger data-testid="select-error-page">
                        <SelectValue placeholder="Select a page or feature" />
                      </SelectTrigger>
                      <SelectContent>
                        {PAGES.map((p) => (
                          <SelectItem key={p} value={p}>{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Name & Email for guests */}
                  {!user && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1.5 block">Name</label>
                        <Input
                          placeholder="Your name"
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          data-testid="input-error-name"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1.5 block">Email</label>
                        <Input
                          type="email"
                          placeholder="your@email.com"
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          data-testid="input-error-email"
                        />
                      </div>
                    </div>
                  )}

                  {/* Description */}
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">
                      Error Description <span className="text-destructive">*</span>
                    </label>
                    <Textarea
                      placeholder="What went wrong? What did you expect to happen?"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      rows={4}
                      required
                      data-testid="input-error-description"
                    />
                  </div>

                  {/* Steps */}
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">
                      Steps to Reproduce <span className="text-muted-foreground font-normal">(optional)</span>
                    </label>
                    <Textarea
                      placeholder="1. Go to...\n2. Click on...\n3. Error appears..."
                      value={form.steps}
                      onChange={(e) => setForm({ ...form, steps: e.target.value })}
                      rows={3}
                      data-testid="input-error-steps"
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={loading || !form.description} data-testid="button-submit-error-report">
                    <Bug className="w-4 h-4 mr-2" />
                    {loading ? "Submitting..." : "Submit Bug Report"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
