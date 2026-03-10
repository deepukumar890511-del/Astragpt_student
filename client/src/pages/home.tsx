import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LoginRequiredModal from "@/components/LoginRequiredModal";
import { useUser } from "@/hooks/use-user";
import {
  Youtube, FileText, Sparkles, MessageSquare, PenTool,
  Image, ArrowRight, Check, Star, Users, Zap, Play,
  Globe, Clock, Shield
} from "lucide-react";
import { PLAN_PRICES, PLAN_FEATURES } from "@shared/schema";

const tools = [
  {
    icon: FileText,
    title: "Transcript Generator",
    description: "Extract full transcripts from any YouTube video in multiple languages instantly.",
    badge: "Free",
    badgeVariant: "default" as const,
    href: "/tools/transcript",
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    icon: Sparkles,
    title: "Video Summarizer",
    description: "Get AI-powered summaries of YouTube videos in seconds. Save hours of watching.",
    badge: "Pro",
    badgeVariant: "secondary" as const,
    href: "/tools/summarizer",
    color: "text-purple-500",
    bg: "bg-purple-500/10",
  },
  {
    icon: PenTool,
    title: "Script Generator",
    description: "Generate engaging YouTube scripts from any topic or video with AI assistance.",
    badge: "Pro",
    badgeVariant: "secondary" as const,
    href: "/tools/script",
    color: "text-green-500",
    bg: "bg-green-500/10",
  },
  {
    icon: MessageSquare,
    title: "AI Chat",
    description: "Chat with AI about any topic. Get answers, ideas, and creative content instantly.",
    badge: "Free",
    badgeVariant: "default" as const,
    href: "/chat",
    color: "text-orange-500",
    bg: "bg-orange-500/10",
  },
  {
    icon: PenTool,
    title: "AI Writer",
    description: "Create blog posts, descriptions, titles, and more content for your channel.",
    badge: "Basic",
    badgeVariant: "secondary" as const,
    href: "/tools/writer",
    color: "text-pink-500",
    bg: "bg-pink-500/10",
  },
  {
    icon: Image,
    title: "Image Generator",
    description: "Create stunning thumbnails and channel art with AI-powered image generation.",
    badge: "Premium",
    badgeVariant: "secondary" as const,
    href: "/tools/image",
    color: "text-yellow-500",
    bg: "bg-yellow-500/10",
  },
];

const stats = [
  { icon: Users, value: "50,000+", label: "Active Creators" },
  { icon: FileText, value: "2M+", label: "Transcripts Generated" },
  { icon: Globe, value: "30+", label: "Languages Supported" },
  { icon: Clock, value: "< 10s", label: "Average Processing Time" },
];

const plans = [
  { id: "free", name: "Free", popular: false },
  { id: "basic", name: "Basic", popular: false },
  { id: "pro", name: "Pro", popular: true },
  { id: "premium", name: "Premium", popular: false },
  { id: "ultra", name: "Ultra", popular: false },
];

export default function HomePage() {
  const [videoUrl, setVideoUrl] = useState("");
  const [, navigate] = useLocation();
  const { user } = useUser();
  const [showLoginModal, setShowLoginModal] = useState(false);

  function handleGenerate() {
    if (!videoUrl.trim()) return;
    navigate(`/tools/transcript?url=${encodeURIComponent(videoUrl)}`);
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <LoginRequiredModal open={showLoginModal} onClose={() => setShowLoginModal(false)} feature="advanced features" />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-24 px-4">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-background pointer-events-none" />
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-4xl mx-auto text-center">
          <Badge variant="secondary" className="mb-5 px-4 py-1.5 text-xs font-medium" data-testid="badge-hero">
            <Zap className="w-3 h-3 mr-1.5" />
            AI-Powered YouTube Tools
          </Badge>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-foreground mb-6 leading-none" data-testid="text-hero-headline">
            AI Tools for{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-purple-500">
              YouTube Creators
            </span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10" data-testid="text-hero-subtitle">
            Generate transcripts, summaries, scripts and more from YouTube videos instantly. Save time, grow faster.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto mb-6">
            <div className="relative flex-1">
              <Youtube className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-muted-foreground w-4 h-4" />
              <Input
                data-testid="input-youtube-url"
                placeholder="Paste YouTube video link here..."
                className="pl-10 h-12 text-sm bg-card border-card-border"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
              />
            </div>
            <Button
              size="lg"
              className="h-12 px-8 font-semibold shrink-0"
              onClick={handleGenerate}
              data-testid="button-generate-transcript"
            >
              <Play className="w-4 h-4 mr-2" />
              Generate Transcript
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Free Hindi transcripts — no login required.{" "}
            <button
              onClick={() => !user && setShowLoginModal(true)}
              className="text-primary underline-offset-2 underline"
            >
              Login for more languages
            </button>
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-y border-border/50 bg-card/30">
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center" data-testid={`stat-${stat.label.toLowerCase().replace(/\s/g, "-")}`}>
              <stat.icon className="w-5 h-5 text-primary mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Tools Grid */}
      <section className="py-20 px-4" id="tools">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <Badge variant="secondary" className="mb-3 text-xs">All Tools</Badge>
            <h2 className="text-4xl font-bold text-foreground mb-3">Everything You Need</h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              Powerful AI tools designed specifically for YouTube content creators.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {tools.map((tool) => (
              <Link key={tool.href} href={tool.href}>
                <Card className="p-6 cursor-pointer transition-all border-card-border hover-elevate group h-full">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-11 h-11 rounded-xl ${tool.bg} flex items-center justify-center`}>
                      <tool.icon className={`w-5 h-5 ${tool.color}`} />
                    </div>
                    <Badge
                      variant={tool.badgeVariant}
                      className="text-xs"
                      data-testid={`badge-tool-${tool.title.toLowerCase().replace(/\s/g, "-")}`}
                    >
                      {tool.badge}
                    </Badge>
                  </div>
                  <h3 className="text-base font-semibold text-foreground mb-2 group-hover:text-primary transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{tool.description}</p>
                  <div className="flex items-center gap-1.5 mt-4 text-xs text-primary font-medium">
                    Try it free <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-card/30 border-y border-border/50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <Badge variant="secondary" className="mb-3 text-xs">Why AstraGpt</Badge>
            <h2 className="text-4xl font-bold text-foreground mb-3">Built for Creators</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Everything designed to help you create better content, faster.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Zap, title: "Lightning Fast", desc: "Get results in under 10 seconds. No more waiting for slow tools." },
              { icon: Globe, title: "30+ Languages", desc: "Hindi, English, Spanish, French, Arabic and 25+ more languages." },
              { icon: Shield, title: "Secure & Private", desc: "Your data is encrypted and never shared with third parties." },
              { icon: Star, title: "High Accuracy", desc: "95%+ accuracy transcripts powered by advanced AI models." },
              { icon: Clock, title: "Save 10x Time", desc: "What takes hours manually takes seconds with our AI tools." },
              { icon: Users, title: "50K+ Creators", desc: "Join thousands of creators already using AstraGpt daily." },
            ].map((f) => (
              <div key={f.title} className="flex items-start gap-4 p-5 rounded-xl bg-background border border-border/50">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <f.icon className="w-4.5 h-4.5 text-primary w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-1">{f.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 px-4" id="pricing">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <Badge variant="secondary" className="mb-3 text-xs">Pricing</Badge>
            <h2 className="text-4xl font-bold text-foreground mb-3">Simple, Transparent Pricing</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">Start free, upgrade when you need more power.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {plans.map((plan) => {
              const features = PLAN_FEATURES[plan.id] || [];
              const price = PLAN_PRICES[plan.id] || 0;
              return (
                <Card
                  key={plan.id}
                  className={`p-5 flex flex-col border-card-border ${
                    plan.popular ? "ring-2 ring-primary relative" : ""
                  }`}
                  data-testid={`card-plan-${plan.id}`}
                >
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="text-xs px-3">Most Popular</Badge>
                    </div>
                  )}
                  <div className="mb-4">
                    <h3 className="text-sm font-semibold text-foreground capitalize">{plan.name}</h3>
                    <div className="mt-2">
                      {price === 0 ? (
                        <span className="text-2xl font-bold text-foreground">Free</span>
                      ) : (
                        <span className="text-2xl font-bold text-foreground">
                          ₹{price}
                          <span className="text-sm font-normal text-muted-foreground">/mo</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <ul className="space-y-2 flex-1 mb-5">
                    {features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <Check className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Button
                    variant={plan.popular ? "default" : "outline"}
                    size="sm"
                    className="w-full"
                    asChild
                  >
                    <Link href={price === 0 ? "/register" : `/payment?plan=${plan.id}`}>
                      {price === 0 ? "Start Free" : "Get Started"}
                    </Link>
                  </Button>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
