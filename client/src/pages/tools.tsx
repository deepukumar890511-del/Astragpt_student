import { Link } from "wouter";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { FileText, Sparkles, PenTool, MessageSquare, Image, ArrowRight } from "lucide-react";

const tools = [
  {
    icon: FileText, title: "Transcript Generator",
    description: "Extract full transcripts from any YouTube video in multiple languages. Hindi is free for everyone!",
    badge: "Free", badgeVariant: "default" as const,
    href: "/tools/transcript", color: "text-blue-500", bg: "bg-blue-500/10",
  },
  {
    icon: Sparkles, title: "Video Summarizer",
    description: "Get AI-powered summaries of YouTube videos. Extract key points and insights quickly.",
    badge: "Basic+", badgeVariant: "secondary" as const,
    href: "/tools/summarizer", color: "text-purple-500", bg: "bg-purple-500/10",
  },
  {
    icon: PenTool, title: "Script Generator",
    description: "Generate engaging YouTube video scripts from any topic. Never face creator's block again.",
    badge: "Pro+", badgeVariant: "secondary" as const,
    href: "/tools/script", color: "text-green-500", bg: "bg-green-500/10",
  },
  {
    icon: MessageSquare, title: "AI Chat",
    description: "Chat with AI about any topic. Get answers, brainstorm ideas, and create content faster.",
    badge: "Free", badgeVariant: "default" as const,
    href: "/chat", color: "text-orange-500", bg: "bg-orange-500/10",
  },
  {
    icon: PenTool, title: "AI Writer",
    description: "Create blog posts, video descriptions, titles, and all types of content with AI assistance.",
    badge: "Basic+", badgeVariant: "secondary" as const,
    href: "/tools/writer", color: "text-pink-500", bg: "bg-pink-500/10",
  },
  {
    icon: Image, title: "Image Generator",
    description: "Create stunning thumbnails, channel art, and visuals with AI-powered image generation.",
    badge: "Premium+", badgeVariant: "secondary" as const,
    href: "/tools/image", color: "text-yellow-500", bg: "bg-yellow-500/10",
  },
];

export default function ToolsPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-14">
          <Badge variant="secondary" className="mb-4 text-xs">All Tools</Badge>
          <h1 className="text-5xl font-bold text-foreground mb-4">AI Tools for Creators</h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Everything you need to create better YouTube content, faster.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {tools.map((tool) => (
            <Link key={tool.href} href={tool.href}>
              <Card className="p-6 cursor-pointer border-card-border hover-elevate group h-full flex flex-col">
                <div className="flex items-start justify-between mb-5">
                  <div className={`w-12 h-12 rounded-xl ${tool.bg} flex items-center justify-center`}>
                    <tool.icon className={`w-6 h-6 ${tool.color}`} />
                  </div>
                  <Badge variant={tool.badgeVariant} className="text-xs">{tool.badge}</Badge>
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2 group-hover:text-primary transition-colors">
                  {tool.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed flex-1">{tool.description}</p>
                <div className="flex items-center gap-1.5 mt-5 text-sm text-primary font-medium">
                  Open Tool <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </div>
      <Footer />
    </div>
  );
}
