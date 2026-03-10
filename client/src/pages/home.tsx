import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useUser } from "@/hooks/use-user";
import { useTheme } from "@/components/ThemeProvider";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Youtube, FileText, MessageSquare, BookOpen, FlipHorizontal,
  HelpCircle, Network, Wand2, Sparkles, BrainCircuit, ArrowRight,
  CheckCircle, Moon, Sun, Menu, X, LogOut, ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const TOOLS = [
  { label: "YouTube Transcript", icon: Youtube, color: "bg-red-500", href: "/tools/transcript", desc: "Extract transcripts in 12+ languages" },
  { label: "Document Summarizer", icon: FileText, color: "bg-blue-500", href: "/documents", desc: "PDF, DOCX, PPT summaries" },
  { label: "AI Chat Assistant", icon: MessageSquare, color: "bg-purple-500", href: "/chat", desc: "Intelligent conversations" },
  { label: "Notes Library", icon: BookOpen, color: "bg-green-500", href: "/notes", desc: "Organize your knowledge" },
  { label: "Flashcard Generator", icon: FlipHorizontal, color: "bg-orange-500", href: "/flashcards", desc: "AI-powered memorization" },
  { label: "Quiz Generator", icon: HelpCircle, color: "bg-teal-500", href: "/quiz", desc: "Test your understanding" },
  { label: "Mind Map Generator", icon: Network, color: "bg-pink-500", href: "/mindmap", desc: "Visual concept mapping" },
  { label: "AI Writer", icon: Wand2, color: "bg-indigo-500", href: "/tools/writer", desc: "Generate any content" },
  { label: "Image Generator", icon: Sparkles, color: "bg-yellow-500", href: "/tools/image", desc: "Create AI visuals" },
];

const FEATURES = [
  { title: "Multi-Language Support", desc: "Transcripts and summaries in 12+ languages including Hindi, English, Spanish, French, and more." },
  { title: "AI-Powered Summaries", desc: "Generate short summaries, detailed notes, bullet points, and timestamped highlights." },
  { title: "Complete Learning Suite", desc: "Flashcards, quizzes, mind maps, and AI chat — everything a student needs." },
  { title: "Workspace Collaboration", desc: "Create workspaces, invite team members, and collaborate on notes and projects." },
  { title: "API Management", desc: "Full admin control over all AI providers with failover support." },
  { title: "Privacy First", desc: "Chat history is completely private per user. No data is shared across accounts." },
];

const PLANS = [
  { name: "Free", price: 0, features: ["Hindi transcripts", "5 summaries/day", "AI chat (10 msgs/day)", "3 notes"], popular: false },
  { name: "Basic", price: 199, features: ["All languages", "50 summaries/day", "AI chat (100 msgs/day)", "Unlimited notes", "Document upload"], popular: false },
  { name: "Pro", price: 499, features: ["Unlimited summaries", "AI chat (500 msgs/day)", "Flashcards & Quizzes", "Mind maps", "AI Writer"], popular: true },
  { name: "Premium", price: 999, features: ["Everything in Pro", "Image generator", "Workspace (5 members)", "Priority support", "Export to PDF/DOCX"], popular: false },
  { name: "Ultra", price: 1999, features: ["Unlimited everything", "API access", "Unlimited workspaces", "Dedicated support", "White-label"], popular: false },
];

export default function HomePage() {
  const [urlInput, setUrlInput] = useState("");
  const [, setLocation] = useLocation();
  const { user } = useUser();
  const { theme, toggleTheme } = useTheme();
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

          <nav className="hidden md:flex items-center gap-6">
            <Link href="/pricing"><a className="text-sm text-muted-foreground hover:text-foreground transition-colors">Pricing</a></Link>
            {user ? (
              <Link href="/dashboard"><a className="text-sm text-muted-foreground hover:text-foreground transition-colors">Dashboard</a></Link>
            ) : null}
          </nav>

          <div className="flex items-center gap-3">
            <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-muted transition-colors" data-testid="button-toggle-theme-nav">
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border hover:bg-muted transition-colors text-sm font-medium" data-testid="button-user-menu">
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
                <Button size="sm" asChild><Link href="/register">Get Started</Link></Button>
              </div>
            )}

            <button className="md:hidden p-2 rounded-lg hover:bg-muted" onClick={() => setMobileOpen(!mobileOpen)}>
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-border bg-background px-4 py-3 space-y-2">
            <Link href="/pricing"><a className="block py-2 text-sm text-muted-foreground" onClick={() => setMobileOpen(false)}>Pricing</a></Link>
            {user ? (
              <>
                <Link href="/dashboard"><a className="block py-2 text-sm text-muted-foreground" onClick={() => setMobileOpen(false)}>Dashboard</a></Link>
                <button onClick={handleLogout} className="block py-2 text-sm text-destructive">Logout</button>
              </>
            ) : (
              <>
                <Link href="/login"><a className="block py-2 text-sm text-muted-foreground" onClick={() => setMobileOpen(false)}>Login</a></Link>
                <Link href="/register"><a className="block py-2 text-sm text-primary font-medium" onClick={() => setMobileOpen(false)}>Get Started Free</a></Link>
              </>
            )}
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-4xl mx-auto">
          <Badge className="mb-6 bg-primary/10 text-primary border-0 px-4 py-1.5">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" />AI Learning Platform
          </Badge>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-tight mb-6" data-testid="text-hero-headline">
            AI Tools for<br /><span className="text-primary">YouTube Creators</span><br />& Students
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10" data-testid="text-hero-subtitle">
            Transcribe, summarize, learn. Generate notes, flashcards, quizzes, and mind maps from any YouTube video or document — powered by AI.
          </p>

          {/* URL Input */}
          <div className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
            <Input
              placeholder="Paste a YouTube URL to get started..."
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="flex-1 h-12 text-base"
              onKeyDown={(e) => e.key === "Enter" && handleGetTranscript()}
              data-testid="input-youtube-url"
            />
            <Button size="lg" className="h-12 px-6" onClick={handleGetTranscript} data-testid="button-generate-transcript">
              Generate Transcript
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            🇮🇳 Hindi transcripts free for everyone · <Link href="/register"><a className="text-primary hover:underline">Login</a></Link> for 12+ languages
          </p>
        </div>
      </section>

      {/* Tools Grid */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-3">Complete AI Toolkit</h2>
            <p className="text-muted-foreground max-w-lg mx-auto">Everything you need to learn faster, create better, and understand deeper.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {TOOLS.map((tool) => (
              <Link key={tool.href} href={user ? tool.href : "/register"}>
                <a className="group flex items-start gap-4 p-5 rounded-2xl bg-card border border-card-border hover:border-primary/40 hover:shadow-md transition-all cursor-pointer">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-white", tool.color)}>
                    <tool.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground group-hover:text-primary transition-colors">{tool.label}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">{tool.desc}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all ml-auto flex-shrink-0 mt-1" />
                </a>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-3">Why choose AstraGpt?</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <div key={f.title} className="p-5 rounded-2xl bg-card border border-card-border">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle className="w-5 h-5 text-primary flex-shrink-0" />
                  <h3 className="font-semibold text-foreground">{f.title}</h3>
                </div>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-3">Simple, affordable pricing</h2>
            <p className="text-muted-foreground">Start free, upgrade when you need more.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={cn(
                  "rounded-2xl p-5 border transition-all",
                  plan.popular
                    ? "border-primary bg-primary/5 shadow-lg ring-1 ring-primary/20"
                    : "border-card-border bg-card"
                )}
              >
                {plan.popular && <Badge className="mb-3 bg-primary text-primary-foreground text-xs">Most Popular</Badge>}
                <p className="font-bold text-foreground text-lg">{plan.name}</p>
                <p className="text-2xl font-bold text-foreground mt-1">
                  {plan.price === 0 ? "Free" : `₹${plan.price}`}
                  {plan.price > 0 && <span className="text-sm font-normal text-muted-foreground">/mo</span>}
                </p>
                <ul className="mt-4 space-y-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <CheckCircle className="w-3.5 h-3.5 text-primary flex-shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href={user ? `/payment?plan=${plan.name.toLowerCase()}` : "/register"}>
                  <a>
                    <Button className="w-full mt-4" size="sm" variant={plan.popular ? "default" : "outline"}>
                      {plan.price === 0 ? "Get Started" : "Upgrade"}
                    </Button>
                  </a>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-foreground mb-4">Ready to learn smarter?</h2>
          <p className="text-muted-foreground mb-8">Join thousands of students and professionals using AstraGpt.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" asChild>
              <Link href="/register"><a>Start for Free</a></Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/pricing"><a>View Pricing</a></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
              <BrainCircuit className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-foreground text-sm">AstraGpt</span>
          </div>
          <p className="text-xs text-muted-foreground">© 2024 AstraGpt. AI tools for everyone.</p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <Link href="/pricing"><a className="hover:text-foreground transition-colors">Pricing</a></Link>
            <Link href="/login"><a className="hover:text-foreground transition-colors">Login</a></Link>
            <Link href="/register"><a className="hover:text-foreground transition-colors">Register</a></Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
