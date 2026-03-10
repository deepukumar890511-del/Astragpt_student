import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useUser } from "@/hooks/use-user";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Youtube, FileText, MessageSquare, BookOpen,
  FlipHorizontal, HelpCircle, Network, Wand2,
  Sparkles, ArrowRight, TrendingUp, Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TOOLS = [
  { label: "YouTube Transcript", href: "/tools/transcript", icon: Youtube, color: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400", desc: "Extract & translate transcripts" },
  { label: "Document Summarizer", href: "/documents", icon: FileText, color: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400", desc: "PDF, DOCX, PPT summaries" },
  { label: "AI Chat", href: "/chat", icon: MessageSquare, color: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400", desc: "Chat with AI assistant" },
  { label: "Notes Library", href: "/notes", icon: BookOpen, color: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400", desc: "Organize your notes" },
  { label: "Flashcards", href: "/flashcards", icon: FlipHorizontal, color: "bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400", desc: "Memorize faster with AI" },
  { label: "Quiz Generator", href: "/quiz", icon: HelpCircle, color: "bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400", desc: "Test your knowledge" },
  { label: "Mind Maps", href: "/mindmap", icon: Network, color: "bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400", desc: "Visualize concepts" },
  { label: "AI Writer", href: "/tools/writer", icon: Wand2, color: "bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400", desc: "Generate any content" },
  { label: "Image Generator", href: "/tools/image", icon: Sparkles, color: "bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400", desc: "Create AI visuals" },
];

const planColors: Record<string, string> = {
  free: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  basic: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  pro: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  premium: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  ultra: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
};

export default function DashboardPage() {
  const { user } = useUser();

  const { data: stats } = useQuery<{ summaries: number; documents: number; notes: number; chats: number }>({
    queryKey: ["/api/user/stats"],
  });

  const { data: recentNotes } = useQuery<any[]>({
    queryKey: ["/api/notes"],
  });

  const hours = new Date().getHours();
  const greeting = hours < 12 ? "Good morning" : hours < 18 ? "Good afternoon" : "Good evening";

  return (
    <AppLayout>
      <div className="p-6 max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground" data-testid="text-dashboard-greeting">
              {greeting}, {user?.name?.split(" ")[0]} 👋
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">What would you like to learn today?</p>
          </div>
          <div className="flex items-center gap-3">
            <Badge className={cn("px-3 py-1 rounded-full font-semibold text-xs", planColors[user?.plan || "free"])}>
              {user?.plan?.toUpperCase()} Plan
            </Badge>
            {(user?.plan === "free" || user?.plan === "basic") && (
              <Button size="sm" asChild>
                <Link href="/pricing"><a>Upgrade</a></Link>
              </Button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Summaries", value: stats?.summaries ?? 0, icon: TrendingUp, color: "text-blue-500" },
            { label: "Documents", value: stats?.documents ?? 0, icon: FileText, color: "text-green-500" },
            { label: "Notes", value: stats?.notes ?? 0, icon: BookOpen, color: "text-purple-500" },
            { label: "Chat Sessions", value: stats?.chats ?? 0, icon: MessageSquare, color: "text-orange-500" },
          ].map((s) => (
            <Card key={s.label} className="border-card-border">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="p-2 rounded-lg bg-muted">
                  <s.icon className={cn("w-5 h-5", s.color)} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground" data-testid={`stat-${s.label.toLowerCase().replace(/\s+/g, "-")}`}>{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Tools Grid */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">AI Tools</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {TOOLS.map((tool) => (
              <Link key={tool.href} href={tool.href}>
                <a
                  className="group flex items-center gap-4 p-4 rounded-xl bg-card border border-card-border hover:border-primary/40 hover:shadow-md transition-all cursor-pointer"
                  data-testid={`card-tool-${tool.label.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <div className={cn("p-2.5 rounded-xl flex-shrink-0", tool.color)}>
                    <tool.icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-foreground">{tool.label}</p>
                    <p className="text-xs text-muted-foreground truncate">{tool.desc}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                </a>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Notes */}
        {recentNotes && recentNotes.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Recent Notes</h2>
              <Link href="/notes">
                <a className="text-sm text-primary hover:underline flex items-center gap-1">
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {recentNotes.slice(0, 3).map((note: any) => (
                <Link key={note.id} href={`/notes/${note.id}`}>
                  <a className="block p-4 rounded-xl bg-card border border-card-border hover:border-primary/40 hover:shadow-sm transition-all cursor-pointer">
                    <div className="flex items-start gap-2 mb-2">
                      <Clock className="w-3.5 h-3.5 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <p className="font-medium text-sm text-foreground truncate">{note.title}</p>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{note.content || "No content yet..."}</p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="text-xs px-2 py-0.5 bg-accent rounded-full text-muted-foreground">{note.folder}</span>
                    </div>
                  </a>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
