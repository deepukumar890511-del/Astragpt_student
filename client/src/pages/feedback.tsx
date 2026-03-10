import { useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, Star, ThumbsUp, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/use-user";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  { value: "general", label: "General Feedback" },
  { value: "feature", label: "Feature Request" },
  { value: "ui", label: "UI / Design" },
  { value: "performance", label: "Performance" },
  { value: "content", label: "AI Content Quality" },
  { value: "pricing", label: "Pricing" },
  { value: "other", label: "Other" },
];

export default function FeedbackPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    rating: 5,
    category: "general",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.message) return;
    setLoading(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setSubmitted(true);
      } else {
        toast({ title: "Failed to submit feedback. Please try again.", variant: "destructive" });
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
              <ThumbsUp className="w-9 h-9 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-3">Thank you for your feedback!</h2>
            <p className="text-muted-foreground mb-8 max-w-sm mx-auto">
              Your feedback helps us build a better product. We appreciate you taking the time to share your thoughts.
            </p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={() => { setSubmitted(false); setForm({ ...form, message: "", rating: 5, category: "general" }); }}>
                Submit Another
              </Button>
              <Button asChild><Link href="/dashboard"><a>Go to Dashboard</a></Link></Button>
            </div>
          </div>
        ) : (
          <>
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-foreground mb-3">Share Your Feedback</h1>
              <p className="text-muted-foreground">Help us improve AstraGpt. Your feedback goes directly to our team.</p>
            </div>

            <Card className="border-border">
              <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Rating */}
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">Overall Rating</label>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setForm({ ...form, rating: star })}
                          className="p-1 rounded transition-transform hover:scale-110"
                          data-testid={`star-rating-${star}`}
                        >
                          <Star
                            className={cn(
                              "w-8 h-8 transition-colors",
                              star <= form.rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-muted-foreground/40"
                            )}
                          />
                        </button>
                      ))}
                      <span className="ml-2 self-center text-sm text-muted-foreground">
                        {["", "Very Poor", "Poor", "Average", "Good", "Excellent"][form.rating]}
                      </span>
                    </div>
                  </div>

                  {/* Category */}
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Category</label>
                    <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                      <SelectTrigger data-testid="select-feedback-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((c) => (
                          <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Name & Email */}
                  {!user && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1.5 block">Name</label>
                        <Input
                          placeholder="Your name"
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          data-testid="input-feedback-name"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1.5 block">Email</label>
                        <Input
                          type="email"
                          placeholder="your@email.com"
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          data-testid="input-feedback-email"
                        />
                      </div>
                    </div>
                  )}

                  {/* Message */}
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">
                      Your Feedback <span className="text-destructive">*</span>
                    </label>
                    <Textarea
                      placeholder="Tell us what you think — what's working well, what could be better, or features you'd like to see..."
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      rows={5}
                      required
                      data-testid="input-feedback-message"
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={loading || !form.message} data-testid="button-submit-feedback">
                    <Send className="w-4 h-4 mr-2" />
                    {loading ? "Submitting..." : "Submit Feedback"}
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
