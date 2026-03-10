import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useUser } from "@/hooks/use-user";
import { useQuery } from "@tanstack/react-query";
import {
  FileText, MessageSquare, CreditCard, Sparkles,
  PenTool, Image, ArrowRight, Loader2, Clock,
  TrendingUp, CheckCircle, AlertCircle
} from "lucide-react";
import type { Payment, Chat } from "@shared/schema";
import { PLAN_FEATURES, PLAN_PRICES } from "@shared/schema";

const tools = [
  { icon: FileText, title: "Transcript Generator", href: "/tools/transcript", color: "text-blue-500", bg: "bg-blue-500/10" },
  { icon: Sparkles, title: "Video Summarizer", href: "/tools/summarizer", color: "text-purple-500", bg: "bg-purple-500/10" },
  { icon: PenTool, title: "Script Generator", href: "/tools/script", color: "text-green-500", bg: "bg-green-500/10" },
  { icon: MessageSquare, title: "AI Chat", href: "/chat", color: "text-orange-500", bg: "bg-orange-500/10" },
  { icon: PenTool, title: "AI Writer", href: "/tools/writer", color: "text-pink-500", bg: "bg-pink-500/10" },
  { icon: Image, title: "Image Generator", href: "/tools/image", color: "text-yellow-500", bg: "bg-yellow-500/10" },
];

export default function DashboardPage() {
  const { user, isLoading } = useUser();

  const { data: payments = [] } = useQuery<Payment[]>({
    queryKey: ["/api/payments/my"],
    enabled: !!user,
  });

  const { data: chats = [] } = useQuery<Chat[]>({
    queryKey: ["/api/chats"],
    enabled: !!user,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
          <div className="text-center">
            <p className="text-muted-foreground mb-4">Please login to access your dashboard.</p>
            <Button asChild><Link href="/login">Login</Link></Button>
          </div>
        </div>
      </div>
    );
  }

  const pendingPayment = payments.find((p) => p.status === "pending");
  const activePayment = payments.find((p) => p.status === "approved");
  const planFeatures = PLAN_FEATURES[user.plan] || [];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">
            Welcome back, {user.name.split(" ")[0]}
          </h1>
          <p className="text-muted-foreground mt-1">Here's what's happening with your account</p>
        </div>

        {/* Alert for pending payment */}
        {pendingPayment && (
          <div className="flex items-start gap-3 p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20 mb-6">
            <Clock className="w-4 h-4 text-yellow-600 dark:text-yellow-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium text-foreground">Payment Under Review</p>
              <p className="text-xs text-muted-foreground">
                Your payment for the <strong className="capitalize">{pendingPayment.plan}</strong> plan is being reviewed. 
                UTR: {pendingPayment.utrNumber}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Plan Card */}
          <Card className="border-card-border col-span-1">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Current Plan</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-2xl font-bold text-foreground capitalize">{user.plan}</p>
                  <p className="text-sm text-muted-foreground">
                    {user.plan === "free" ? "Free forever" : `₹${PLAN_PRICES[user.plan]}/month`}
                  </p>
                </div>
                <Badge variant={user.plan === "free" ? "secondary" : "default"} className="capitalize">
                  {user.plan}
                </Badge>
              </div>
              <ul className="space-y-1.5 mb-4">
                {planFeatures.slice(0, 3).map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CheckCircle className="w-3 h-3 text-primary shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              {user.plan === "free" && (
                <Button size="sm" className="w-full" asChild>
                  <Link href="/pricing">Upgrade Plan</Link>
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Stats */}
          <Card className="border-card-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Chat History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-2 mb-3">
                <p className="text-2xl font-bold text-foreground">{chats.length}</p>
                <p className="text-sm text-muted-foreground mb-0.5">conversations</p>
              </div>
              <p className="text-xs text-muted-foreground mb-4">All your chats are saved and private to you.</p>
              <Button variant="outline" size="sm" asChild className="w-full">
                <Link href="/chat"><MessageSquare className="w-3.5 h-3.5 mr-2" />Open Chat</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Account Info */}
          <Card className="border-card-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Account</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 mb-4">
                <div>
                  <p className="text-xs text-muted-foreground">Name</p>
                  <p className="text-sm font-medium text-foreground">{user.name}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="text-sm font-medium text-foreground truncate">{user.email}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Role</p>
                  <Badge variant="secondary" className="text-xs capitalize">{user.role}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tools Grid */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground">Quick Access</h2>
            <Link href="/tools" className="text-sm text-primary hover:underline">View all tools</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {tools.map((tool) => (
              <Link key={tool.href} href={tool.href}>
                <Card className="p-4 cursor-pointer border-card-border hover-elevate text-center group">
                  <div className={`w-9 h-9 rounded-lg ${tool.bg} flex items-center justify-center mx-auto mb-2`}>
                    <tool.icon className={`w-4 h-4 ${tool.color}`} />
                  </div>
                  <p className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors leading-tight">
                    {tool.title}
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        {/* Payment History */}
        {payments.length > 0 && (
          <Card className="border-card-border">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Payment History</CardTitle>
                <CreditCard className="w-4 h-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0" data-testid={`payment-row-${p.id}`}>
                    <div>
                      <p className="text-sm font-medium text-foreground capitalize">{p.plan} Plan</p>
                      <p className="text-xs text-muted-foreground">UTR: {p.utrNumber}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-foreground">₹{p.amount}</p>
                      <Badge
                        variant={p.status === "approved" ? "default" : p.status === "rejected" ? "destructive" : "secondary"}
                        className="text-xs capitalize"
                      >
                        {p.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {payments.length === 0 && user.plan === "free" && (
          <Card className="border-card-border border-dashed">
            <CardContent className="p-8 text-center">
              <TrendingUp className="w-8 h-8 text-muted-foreground/50 mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">Unlock More Features</p>
              <p className="text-xs text-muted-foreground mb-4">Upgrade to access all languages, unlimited transcripts, and advanced AI tools.</p>
              <Button asChild size="sm">
                <Link href="/pricing">View Pricing Plans</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
      <Footer />
    </div>
  );
}
