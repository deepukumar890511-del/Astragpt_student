import { Link } from "wouter";
import { BrainCircuit, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    category: "General",
    items: [
      {
        q: "What is AstraGpt?",
        a: "AstraGpt is an AI-powered productivity and learning platform. It offers tools like AI Chat, YouTube Transcript summarizer, Document Summarizer, Flashcard Generator, Quiz Generator, Mind Map Creator, AI Writer, Image Generator, Thumbnail Generator, and Custom AI Agents — all in one place.",
      },
      {
        q: "Is AstraGpt free to use?",
        a: "Yes! AstraGpt offers a free plan with 100 coins on signup. AI Chat is completely free — no coins required. Other AI tools use coins which you can earn by signing up or purchasing a plan.",
      },
      {
        q: "What languages does AstraGpt support?",
        a: "AstraGpt supports 12+ languages for AI conversations and content generation, including English, Hindi, Spanish, French, German, Japanese, Chinese, Arabic, Portuguese, Italian, Russian, and Korean.",
      },
      {
        q: "Is my data private?",
        a: "Yes. Your chat history, notes, documents, and all AI-generated content are completely private. We do not share your data across accounts or with third parties.",
      },
    ],
  },
  {
    category: "Coins & Plans",
    items: [
      {
        q: "What are coins?",
        a: "Coins are the credit system used on AstraGpt. Each AI tool consumes a certain number of coins per use. AI Chat is free. Other tools like image generation, thumbnail creation, and document summarization use coins.",
      },
      {
        q: "How many coins does each tool use?",
        a: "YouTube Transcript: 10 coins · AI Writer: 10 coins · Flashcards: 15 coins · Quiz: 15 coins · Mind Map: 15 coins · Document Summary: 20 coins · Image Generator: 30 coins · Thumbnail Generator: 40 coins. AI Chat is always FREE.",
      },
      {
        q: "What plans are available?",
        a: "We offer Free (100 coins), Basic (500 coins/month · ₹99), Pro (2,000 coins/month · ₹299), Premium (5,000 coins/month · ₹499), and Ultra (Unlimited · ₹999) plans.",
      },
      {
        q: "Can I buy coins without upgrading my plan?",
        a: "Yes! You can purchase coin top-up packs from the pricing page without changing your plan. Coins never expire.",
      },
      {
        q: "What happens when I run out of coins?",
        a: "You will see a notification that you have insufficient coins when trying to use a paid tool. AI Chat remains free regardless. You can purchase more coins or upgrade your plan to continue using AI tools.",
      },
    ],
  },
  {
    category: "Payments",
    items: [
      {
        q: "How do I make a payment?",
        a: "We accept UPI payments via PhonePe, Google Pay, Paytm, NAVI, BHIM, and all UPI apps. Go to the pricing page, select your plan, and follow the payment instructions. After paying, enter your UTR number to submit the payment.",
      },
      {
        q: "How long does it take to activate my plan after payment?",
        a: "Admin reviews your UTR within 1–24 hours. Once verified, your plan is upgraded automatically and you receive a notification.",
      },
      {
        q: "What is a UTR number?",
        a: "UTR (Unique Transaction Reference) is a reference number given by your UPI app after a successful payment. Find it in your UPI app under Transactions → Latest payment → Reference/UTR number.",
      },
      {
        q: "What if my payment is not activated within 24 hours?",
        a: "Please contact us at support@astragpt.ai with your UTR number, payment amount, and email address. We will resolve it within 24 hours.",
      },
    ],
  },
  {
    category: "AI Tools",
    items: [
      {
        q: "How does the YouTube Transcript tool work?",
        a: "Paste any YouTube video URL and the tool fetches the video's transcript. It then uses AI to summarize and extract key points from the content.",
      },
      {
        q: "Can I generate custom AI agents?",
        a: "Yes! The Custom AI Agents feature lets you create personalized AI assistants with a custom name, description, system prompt, and AI model. Your agents are saved and can be used anytime.",
      },
      {
        q: "What AI models does AstraGpt use?",
        a: "AstraGpt uses a multi-model fallback system with Qwen3, Nemotron, LLaMA 4, and DeepSeek R1 via OpenRouter, ensuring high availability and intelligent responses.",
      },
      {
        q: "Can I download generated images and thumbnails?",
        a: "Yes. All AI-generated images and thumbnails have a download button. You can save them directly to your device.",
      },
    ],
  },
  {
    category: "Account",
    items: [
      {
        q: "How do I change my password?",
        a: "Go to Settings → Security tab → Change Password. Enter your current password and your new password to update it.",
      },
      {
        q: "Can I use Google to log in?",
        a: "Google login is available if enabled by the admin. Check the login page to see if the Google login option is available.",
      },
      {
        q: "How do I delete my account?",
        a: "Please contact us at support@astragpt.ai to request account deletion. We will process your request within 7 days.",
      },
    ],
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="border border-border rounded-xl overflow-hidden cursor-pointer"
      onClick={() => setOpen(!open)}
    >
      <div className="flex items-center justify-between gap-3 px-5 py-4 bg-card hover:bg-muted/50 transition-colors">
        <p className="text-sm font-medium text-foreground">{q}</p>
        {open
          ? <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        }
      </div>
      {open && (
        <div className="px-5 py-4 bg-muted/30 border-t border-border">
          <p className="text-sm text-muted-foreground leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  );
}

export default function FaqPage() {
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
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-foreground mb-3">Frequently Asked Questions</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Everything you need to know about AstraGpt. Can't find your answer?{" "}
            <Link href="/contact" className="text-primary underline">Contact us</Link>.
          </p>
        </div>

        <div className="space-y-10">
          {FAQS.map((section) => (
            <div key={section.category}>
              <h2 className="text-lg font-bold text-foreground mb-4 pb-2 border-b border-border">
                {section.category}
              </h2>
              <div className="space-y-2">
                {section.items.map((item) => (
                  <FaqItem key={item.q} q={item.q} a={item.a} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <footer className="border-t border-border mt-12 py-8 px-4 text-center">
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
          <Link href="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link>
          <Link href="/refund" className="hover:text-foreground transition-colors">Refund Policy</Link>
          <Link href="/contact" className="hover:text-foreground transition-colors">Contact</Link>
        </div>
        <p className="text-xs text-muted-foreground mt-4">© 2025 AstraGpt. All rights reserved.</p>
      </footer>
    </div>
  );
}
