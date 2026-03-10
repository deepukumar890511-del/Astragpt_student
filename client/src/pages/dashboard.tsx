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
  Coins, ImageIcon, Crown, Zap, Star,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { COIN_COSTS } from "@shared/schema";

const TOOLS = [
  { label: "YouTube Transcript", href: "/tools/transcript", icon: Youtube, color: "from-red-500/20 to-red-600/10 text-red-400", iconBg: "bg-red-500/15", desc: "Extract & translate transcripts", costKey: "youtubeTranscript" },
  { label: "Document Summarizer", href: "/documents", icon: FileText, color: "from-blue-500/20 to-blue-600/10 text-blue-400", iconBg: "bg-blue-500/15", desc: "PDF, DOCX, PPT summaries", costKey: "documentSummary" },
  { label: "AI Chat", href: "/chat", icon: MessageSquare, color: "from-purple-500/20 to-purple-600/10 text-purple-400", iconBg: "bg-purple-500/15", desc: "Chat with AI assistant", costKey: "" },
  { label: "Notes Library", href: "/notes", icon: BookOpen, color: "from-green-500/20 to-green-600/10 text-green-400", iconBg: "bg-green-500/15", desc: "Organize your notes", costKey: "" },
  { label: "Flashcards", href: "/flashcards", icon: FlipHorizontal, color: "from-orange-500/20 to-orange-600/10 text-orange-400", iconBg: "bg-orange-500/15", desc: "Memorize faster with AI", costKey: "flashcardGenerate" },
  { label: "Quiz Generator", href: "/quiz", icon: HelpCircle, color: "from-teal-500/20 to-teal-600/10 text-teal-400", iconBg: "bg-teal-500/15", desc: "Test your knowledge", costKey: "quizGenerate" },
  { label: "Mind Maps", href: "/mindmap", icon: Network, color: "from-pink-500/20 to-pink-600/10 text-pink-400", iconBg: "bg-pink-500/15", desc: "Visualize concepts", costKey: "mindmapGenerate" },
  { label: "AI Writer", href: "/tools/writer", icon: Wand2, color: "from-indigo-500/20 to-indigo-600/10 text-indigo-400", iconBg: "bg-indigo-500/15", desc: "Generate any content", costKey: "aiWriter" },
  { label: "Image Generator", href: "/tools/image", icon: ImageIcon, color: "from-yellow-500/20 to-yellow-600/10 text-yellow-400", iconBg: "bg-yellow-500/15", desc: "Create AI visuals", costKey: "imageGenerate" },
  { label: "Thumbnail Gen", href: "/tools/thumbnail", icon: Sparkles, color: "from-cyan-500/20 to-cyan-600/10 text-cyan-400", iconBg: "bg-cyan-500/15", desc: "YouTube thumbnails", costKey: "thumbnailGenerate" },
];

const planConfig: Record<string, { color: string; badge: string; icon: typeof Crown }> = {
  free: { color: "border-gray-500/30 bg-gray-500/10 text-gray-300", badge: "FREE", icon: Star },
  basic: { color: "border-blue-500/30 bg-blue-500/10 text-blue-300", badge: "BASIC", icon: Zap },
  pro: { color: "border-purple-500/30 bg-purple-500/10 text-purple-300", badge: "PRO", icon: Zap },
  premium: { color: "border-amber-500/30 bg-amber-500/10 text-amber-300", badge: "PREMIUM", icon: Crown },
  ultra: { color: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300", badge: "ULTRA", icon: Crown },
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
  const plan = planConfig[user?.plan || "free"] || planConfig.free;
  const PlanIcon = plan.icon;

  return (
    <AppLayout>
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-primary/10 via-emerald-500/5 to-transparent border border-primary/20 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground" data-testid="text-dashboard-greeting">
                {greeting}, {user?.name?.split(" ")[0]}!
              </h1>
              <p className="text-muted-foreground text-sm mt-1">What would you like to learn today?</p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <Badge className={cn("px-3 py-1.5 rounded-full font-bold text-xs gap-1.5 border", plan.color)} data-testid="badge-plan">
                <PlanIcon className="w-3.5 h-3.5" />
                {plan.badge} Plan
              </Badge>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30" data-testid="badge-coins">
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-sm font-bold text-amber-300">{user?.coins ?? 0}</span>
                <span className="text-xs text-amber-400/70">coins</span>
              </div>
              {(user?.plan === "free" || user?.plan === "basic") && (
                <Button size="sm" asChild className="bg-gradient-to-r from-primary to-emerald-500 hover:from-primary/90 hover:to-emerald-500/90 text-white border-0" data-testid="button-upgrade">
                  <Link href="/pricing">Upgrade</Link>
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: "Summaries", value: stats?.summaries ?? 0, icon: TrendingUp, color: "text-blue-400", bg: "bg-blue-500/10" },
            { label: "Documents", value: stats?.documents ?? 0, icon: FileText, color: "text-green-400", bg: "bg-green-500/10" },
            { label: "Notes", value: stats?.notes ?? 0, icon: BookOpen, color: "text-purple-400", bg: "bg-purple-500/10" },
            { label: "Chat Sessions", value: stats?.chats ?? 0, icon: MessageSquare, color: "text-orange-400", bg: "bg-orange-500/10" },
          ].map((s) => (
            <Card key={s.label} className="border-card-border bg-card/60 hover:bg-card/80 transition-colors">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={cn("p-2.5 rounded-xl", s.bg)}>
                  <s.icon className={cn("w-5 h-5", s.color)} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground tabular-nums" data-testid={`stat-${s.label.toLowerCase().replace(/\s+/g, "-")}`}>{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />AI Tools
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {TOOLS.map((tool) => (
              <Link key={tool.href} href={tool.href}>
                <div
                  className={cn(
                    "group flex items-center gap-3 p-4 rounded-xl bg-gradient-to-br border border-card-border hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 transition-all cursor-pointer",
                    tool.color
                  )}
                  data-testid={`card-tool-${tool.label.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <div className={cn("p-2.5 rounded-xl flex-shrink-0", tool.iconBg)}>
                    <tool.icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm text-foreground">{tool.label}</p>
                      {tool.costKey && COIN_COSTS[tool.costKey] ? (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 flex-shrink-0">{COIN_COSTS[tool.costKey]}c</Badge>
                      ) : (
                        <Badge className="text-[10px] px-1.5 py-0 h-4 bg-primary/20 text-primary border-0 flex-shrink-0">FREE</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{tool.desc}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {recentNotes && recentNotes.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <Clock className="w-5 h-5 text-muted-foreground" />Recent Notes
              </h2>
              <Link href="/notes" className="text-sm text-primary hover:underline flex items-center gap-1" data-testid="link-view-all-notes">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {recentNotes.slice(0, 3).map((note: any) => (
                <Link key={note.id} href={`/notes/${note.id}`}>
                  <div className="block p-4 rounded-xl bg-card/60 border border-card-border hover:border-primary/40 hover:shadow-sm transition-all cursor-pointer" data-testid={`card-note-${note.id}`}>
                    <div className="flex items-start gap-2 mb-2">
                      <BookOpen className="w-3.5 h-3.5 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <p className="font-medium text-sm text-foreground truncate">{note.title}</p>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{note.content || "No content yet..."}</p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="text-xs px-2 py-0.5 bg-accent rounded-full text-muted-foreground">{note.folder}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
