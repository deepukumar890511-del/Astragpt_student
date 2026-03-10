import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useUser } from "@/hooks/use-user";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Youtube, FileText, MessageSquare, BookOpen, FlipHorizontal,
  HelpCircle, Network, Wand2, Sparkles, BrainCircuit, ArrowRight,
  CheckCircle, Menu, X, LogOut, ChevronDown, Image,
  Zap, Shield, Users, Globe, Cpu, Play,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const TOOLS = [
  { label: "YouTube Transcript", icon: Youtube, gradient: "from-red-500 to-rose-600", href: "/tools/transcript", desc: "Extract transcripts in 12+ languages", cost: "10 coins" },
  { label: "Document Summarizer", icon: FileText, gradient: "from-blue-500 to-indigo-600", href: "/documents", desc: "PDF, DOCX, PPT summaries with AI", cost: "20 coins" },
  { label: "AI Chat Assistant", icon: MessageSquare, gradient: "from-violet-500 to-purple-600", href: "/chat", desc: "Intelligent conversations — free", cost: "Free" },
  { label: "Notes Library", icon: BookOpen, gradient: "from-emerald-500 to-teal-600", href: "/notes", desc: "Organize and search your knowledge", cost: "Free" },
  { label: "Flashcard Generator", icon: FlipHorizontal, gradient: "from-orange-500 to-amber-600", href: "/flashcards", desc: "AI-powered memorization cards", cost: "15 coins" },
  { label: "Quiz Generator", icon: HelpCircle, gradient: "from-teal-500 to-cyan-600", href: "/quiz", desc: "Test your understanding instantly", cost: "15 coins" },
  { label: "Mind Map Generator", icon: Network, gradient: "from-pink-500 to-rose-500", href: "/mindmap", desc: "Visual concept mapping with AI", cost: "15 coins" },
  { label: "AI Writer", icon: Wand2, gradient: "from-indigo-500 to-blue-600", href: "/tools/writer", desc: "Generate any content in seconds", cost: "10 coins" },
  { label: "Image Generator", icon: Image, gradient: "from-yellow-500 to-orange-500", href: "/tools/image", desc: "Create stunning AI visuals", cost: "30 coins" },
];

const STATS = [
  { value: "12+", label: "Languages", icon: Globe },
  { value: "9", label: "AI Tools", icon: Cpu },
  { value: "100%", label: "Private", icon: Shield },
  { value: "24/7", label: "Available", icon: Zap },
];

const FEATURES = [
  { icon: Youtube, title: "YouTube → Knowledge", desc: "Paste any YouTube URL and instantly get a full transcript, AI summary, and key points in your language." },
  { icon: BrainCircuit, title: "AI Learning Suite", desc: "Turn any content into flashcards, quizzes, and mind maps — the complete toolkit for faster learning." },
  { icon: Shield, title: "Privacy First", desc: "Your chat history, notes and documents are completely private. No data shared across accounts." },
  { icon: Zap, title: "Fast & Reliable", desc: "Multiple AI model fallbacks ensure your requests always get a response, even during peak load." },
  { icon: Globe, title: "12+ Languages", desc: "Get transcripts and summaries in Hindi, English, Spanish, French, Japanese, Arabic and more." },
  { icon: Users, title: "Built for Students", desc: "Designed for students, creators, and professionals who want to learn smarter, not harder." },
];

const PLANS = [
  { name: "Free", price: 0, coins: 100, features: ["100 coins/mo", "AI Chat (free)", "Basic tools"], popular: false },
  { name: "Basic", price: 199, coins: 500, features: ["500 coins/mo", "All languages", "All tools"], popular: false },
  { name: "Pro", price: 499, coins: 2000, features: ["2,000 coins/mo", "Custom agents", "Priority AI"], popular: true },
  { name: "Premium", price: 999, coins: 5000, features: ["5,000 coins/mo", "Image generator", "API access"], popular: false },
  { name: "Ultra", price: 1999, coins: -1, features: ["Unlimited coins", "Everything", "Dedicated support"], popular: false },
];

export default function HomePage() {
  const [urlInput, setUrlInput] = useState("");
  const [, setLocation] = useLocation();
  const { user } = useUser();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await apiRequest("POST", "/api/auth/logout");
    queryClient.clear();
    window.location.reload();
  }

  function handleGetTranscript() {
    if (urlInput) {
      setLocation(`/tools/transcript?url=${encodeURIComponent(urlInput)}`);
    } else {
      setLocation("/tools/transcript");
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-sm">
              <BrainCircuit className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground tracking-tight">AstraGpt</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <Link href="/pricing" className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-all">Pricing</Link>
            <Link href="/tools/transcript" className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-all">Transcript</Link>
            {user && <Link href="/dashboard" className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-all">Dashboard</Link>}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-accent transition-all text-sm font-medium" data-testid="button-user-menu">
                    <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">{user.name[0]}</div>
                    {user.name.split(" ")[0]}
                    <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild><Link href="/dashboard">Dashboard</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/settings">Settings</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive"><LogOut className="w-4 h-4 mr-2" />Logout</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Button variant="ghost" size="sm" asChild><Link href="/login" data-testid="link-login">Login</Link></Button>
                <Button size="sm" className="font-medium" asChild><Link href="/register">Get Started Free</Link></Button>
              </div>
            )}

            <button className="md:hidden p-2 rounded-lg hover:bg-accent text-muted-foreground" onClick={() => setMobileOpen(!mobileOpen)}>
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-border bg-background/95 backdrop-blur-lg px-4 py-3 space-y-1">
            <Link href="/pricing" className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm hover:bg-accent" onClick={() => setMobileOpen(false)}>Pricing</Link>
            <Link href="/tools/transcript" className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm hover:bg-accent" onClick={() => setMobileOpen(false)}>Transcript</Link>
            {user ? (
              <>
                <Link href="/dashboard" className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm hover:bg-accent" onClick={() => setMobileOpen(false)}>Dashboard</Link>
                <button onClick={handleLogout} className="w-full text-left px-3 py-2.5 rounded-lg text-sm text-destructive hover:bg-destructive/10">Logout</button>
              </>
            ) : (
              <div className="flex gap-2 pt-1">
                <Button variant="outline" size="sm" className="flex-1" asChild><Link href="/login">Login</Link></Button>
                <Button size="sm" className="flex-1" asChild><Link href="/register">Get Started</Link></Button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden pt-20 pb-24 px-4 sm:px-6 lg:px-8">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 rounded-full blur-[100px]" />
          <div className="absolute top-20 right-1/4 w-[300px] h-[300px] bg-primary/6 rounded-full blur-[80px]" />
        </div>
        <div className="relative max-w-5xl mx-auto text-center">
          <Badge className="mb-6 inline-flex bg-primary/10 text-primary border border-primary/20 px-4 py-1.5 text-sm font-medium">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" />AI-Powered Learning Platform
          </Badge>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold text-foreground leading-tight tracking-tight mb-6" data-testid="text-hero-headline">
            Learn Smarter with<br />
            <span className="text-primary">AI Superpowers</span>
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed" data-testid="text-hero-subtitle">
            Turn any YouTube video or document into transcripts, summaries, flashcards, quizzes and mind maps — all powered by advanced AI.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto mb-6">
            <Input
              placeholder="Paste a YouTube URL to get started..."
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="flex-1 h-12 text-base rounded-xl border-border bg-card"
              onKeyDown={(e) => e.key === "Enter" && handleGetTranscript()}
              data-testid="input-youtube-url"
            />
            <Button size="lg" className="h-12 px-6 rounded-xl font-semibold gap-2" onClick={handleGetTranscript} data-testid="button-generate-transcript">
              <Play className="w-4 h-4" />Generate Transcript
            </Button>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-primary" />100 free coins on signup</span>
            <span className="hidden sm:block w-1 h-1 rounded-full bg-border" />
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-primary" />No credit card required</span>
            <span className="hidden sm:block w-1 h-1 rounded-full bg-border" />
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-primary" />AI Chat always free</span>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="border-y border-border bg-card/60 backdrop-blur-sm py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-6">
          {STATS.map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="flex items-center justify-center gap-2 mb-1">
                <stat.icon className="w-4 h-4 text-primary" />
                <span className="text-2xl font-extrabold text-foreground">{stat.value}</span>
              </div>
              <p className="text-xs text-muted-foreground font-medium">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Tools Grid */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 border">All Tools</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">Complete AI Toolkit</h2>
            <p className="text-muted-foreground max-w-lg mx-auto text-lg">Everything you need to learn faster, create better, and understand deeper.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TOOLS.map((tool) => (
              <Link key={tool.href} href={user ? tool.href : "/register"}
                className="card-glow group flex items-start gap-4 p-5 rounded-2xl bg-card border border-card-border hover:border-primary/30 transition-all duration-300 cursor-pointer"
              >
                <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 bg-gradient-to-br text-white shadow-lg", tool.gradient)}>
                  <tool.icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <p className="font-semibold text-foreground group-hover:text-primary transition-colors text-sm">{tool.label}</p>
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0.5 flex-shrink-0 font-medium">
                      {tool.cost}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{tool.desc}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all mt-1 flex-shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 border">Why AstraGpt</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">Built for serious learners</h2>
            <p className="text-muted-foreground max-w-lg mx-auto text-lg">Powerful features designed to maximize your learning efficiency.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => (
              <div key={f.title} className="card-glow p-6 rounded-2xl bg-card border border-card-border group hover:border-primary/30 transition-all duration-300">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 border">Pricing</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">Simple, transparent pricing</h2>
            <p className="text-muted-foreground max-w-lg mx-auto text-lg">Pay in INR. Start free, upgrade when you need more.</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={cn(
                  "card-glow rounded-2xl p-4 border transition-all duration-300",
                  plan.popular
                    ? "border-primary bg-primary/5 shadow-lg ring-1 ring-primary/20"
                    : "border-card-border bg-card"
                )}
              >
                {plan.popular && <Badge className="mb-2 bg-primary text-primary-foreground text-[10px] px-2 py-0.5">Popular</Badge>}
                <p className="font-bold text-foreground">{plan.name}</p>
                <p className="text-xl font-extrabold text-foreground mt-1">
                  {plan.price === 0 ? "Free" : `₹${plan.price}`}
                  {plan.price > 0 && <span className="text-xs font-normal text-muted-foreground">/mo</span>}
                </p>
                <p className="text-xs text-primary font-medium mt-1">
                  {plan.coins === -1 ? "∞ coins" : `${plan.coins.toLocaleString()} coins`}
                </p>
                <ul className="mt-3 space-y-1.5">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                      <CheckCircle className="w-3 h-3 text-primary flex-shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href={user ? `/payment?plan=${plan.name.toLowerCase()}` : "/register"}>
                  <Button className="w-full mt-4 h-8 text-xs" size="sm" variant={plan.popular ? "default" : "outline"}>
                    {plan.price === 0 ? "Get Started" : "Upgrade"}
                  </Button>
                </Link>
              </div>
            ))}
          </div>
          <div className="text-center mt-6">
            <Link href="/pricing" className="text-sm text-primary hover:underline font-medium">View full pricing details →</Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden py-24 px-4 sm:px-6 lg:px-8">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-primary/6 rounded-full blur-[80px]" />
        </div>
        <div className="relative max-w-3xl mx-auto text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-6">
            <BrainCircuit className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground mb-4">Ready to learn smarter?</h2>
          <p className="text-muted-foreground mb-8 text-lg max-w-xl mx-auto">Join students and professionals using AstraGpt to learn faster and create better content.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" className="h-12 px-8 text-base font-semibold gap-2 rounded-xl" asChild>
              <Link href="/register"><Sparkles className="w-4 h-4" />Start for Free</Link>
            </Button>
            <Button size="lg" variant="outline" className="h-12 px-8 text-base rounded-xl" asChild>
              <Link href="/pricing">View Pricing</Link>
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-4">Free plan includes 100 coins · No credit card required</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card/40 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
                <BrainCircuit className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-foreground">AstraGpt</span>
              <Badge variant="secondary" className="text-[10px]">AI Platform</Badge>
            </div>
            <p className="text-xs text-muted-foreground">© 2025 AstraGpt. All rights reserved. AI tools for everyone.</p>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
              <Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link>
              <span className="text-border">|</span>
              <p className="text-muted-foreground/60 text-[10px] uppercase tracking-wider font-semibold">Legal</p>
              <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
              <Link href="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link>
              <Link href="/faq" className="hover:text-foreground transition-colors">FAQ</Link>
              <Link href="/refund" className="hover:text-foreground transition-colors">Refund Policy</Link>
              <span className="text-border">|</span>
              <Link href="/login" className="hover:text-foreground transition-colors">Login</Link>
              <Link href="/register" className="hover:text-foreground transition-colors font-medium text-primary">Register</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
