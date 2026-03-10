import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useUser } from "@/hooks/use-user";
import { useTheme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  LayoutDashboard,
  Youtube,
  FileText,
  MessageSquare,
  BookOpen,
  CreditCard,
  Settings,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  BrainCircuit,
  Sparkles,
  FlipHorizontal,
  HelpCircle,
  Network,
  Shield,
  Wand2,
  ChevronDown,
  Image,
  Bot,
  Coins,
  Bell,
  CheckCheck,
  Inbox,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Notification } from "@shared/schema";

const NAV_SECTIONS = [
  {
    title: "Main",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "AI Tools",
    items: [
      { label: "YouTube Tools", href: "/tools/transcript", icon: Youtube },
      { label: "Document Summarizer", href: "/documents", icon: FileText },
      { label: "AI Writer", href: "/tools/writer", icon: Wand2 },
      { label: "Image Generator", href: "/tools/image", icon: Sparkles },
      { label: "YT Thumbnail Generator", href: "/tools/thumbnail", icon: Image },
      { label: "Custom Agents", href: "/tools/agents", icon: Bot },
    ],
  },
  {
    title: "Learning",
    items: [
      { label: "AI Chat", href: "/chat", icon: MessageSquare },
      { label: "Notes Library", href: "/notes", icon: BookOpen },
      { label: "Flashcards", href: "/flashcards", icon: FlipHorizontal },
      { label: "Quiz Generator", href: "/quiz", icon: HelpCircle },
      { label: "Mind Maps", href: "/mindmap", icon: Network },
    ],
  },
  {
    title: "Account",
    items: [
      { label: "Subscription", href: "/pricing", icon: CreditCard },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

const ADMIN_ITEMS = [
  { label: "Admin Panel", href: "/admin", icon: Shield },
];

interface Props {
  children: React.ReactNode;
}

function ImpersonationBanner() {
  const { toast } = useToast();
  const { user } = useUser();

  const restoreMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/restore-session");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      window.location.href = "/admin";
    },
    onError: () => toast({ title: "Failed to restore session", variant: "destructive" }),
  });

  return (
    <div className="flex items-center justify-between gap-2 px-4 py-2 bg-amber-500 text-white text-sm font-medium z-10">
      <div className="flex items-center gap-2">
        <Shield className="w-4 h-4 flex-shrink-0" />
        <span>Admin mode: viewing as <strong>{user?.name}</strong> ({user?.email})</span>
      </div>
      <button
        onClick={() => restoreMutation.mutate()}
        disabled={restoreMutation.isPending}
        className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 transition-colors px-3 py-1 rounded-full text-xs font-semibold"
      >
        <LogOut className="w-3.5 h-3.5" />
        {restoreMutation.isPending ? "Restoring..." : "Restore Admin Session"}
      </button>
    </div>
  );
}

function NotificationBell() {
  const { user } = useUser();
  const [open, setOpen] = useState(false);

  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
    enabled: !!user,
    refetchInterval: 30000,
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("PATCH", `/api/notifications/${id}/read`);
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/notifications"] }),
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", "/api/notifications/read-all");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/notifications"] }),
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  function timeAgo(d: string) {
    const diff = Date.now() - new Date(d).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="relative p-1.5 rounded-md hover:bg-accent transition-colors"
          data-testid="button-notifications"
        >
          <Bell className="w-5 h-5 text-foreground" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0 shadow-xl" sideOffset={8}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h3 className="font-semibold text-foreground text-sm">Notifications</h3>
          {unreadCount > 0 && (
            <button
              onClick={() => markAllReadMutation.mutate()}
              className="text-xs text-primary hover:underline flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" />Mark all read
            </button>
          )}
        </div>
        <ScrollArea className="max-h-80">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
              <Inbox className="w-8 h-8 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">No notifications yet</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {notifications.slice(0, 20).map((n) => (
                <button
                  key={n.id}
                  onClick={() => { if (!n.isRead) markReadMutation.mutate(n.id); }}
                  className={cn(
                    "w-full text-left px-4 py-3 hover:bg-accent/50 transition-colors",
                    !n.isRead && "bg-primary/5"
                  )}
                  data-testid={`notification-item-${n.id}`}
                >
                  <div className="flex items-start gap-2.5">
                    {!n.isRead && (
                      <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                    )}
                    {n.isRead && <div className="w-1.5 flex-shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <p className={cn("text-sm", !n.isRead ? "font-medium text-foreground" : "text-muted-foreground")}>
                        {n.message}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {timeAgo(n.createdAt as unknown as string)}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

export function AppLayout({ children }: Props) {
  const [location] = useLocation();
  const { user } = useUser();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = user?.role === "superadmin" || user?.role === "workspaceadmin" || user?.role === "agent";

  async function handleLogout() {
    await apiRequest("POST", "/api/auth/logout");
    queryClient.clear();
    window.location.href = "/";
  }

  const planColors: Record<string, string> = {
    free: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
    basic: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400",
    pro: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400",
    premium: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400",
    ultra: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400",
  };

  const avatarUrl = (user as any)?.avatarUrl;

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-4 py-5 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
          <BrainCircuit className="w-5 h-5 text-primary-foreground" />
        </div>
        <span className="text-lg font-bold text-sidebar-foreground">AstraGpt</span>
      </div>

      <nav className="flex-1 overflow-y-auto scrollbar-thin py-4 px-3">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-2">
              {section.title}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const active = location === item.href || location.startsWith(item.href + "/");
                return (
                  <Link key={item.href} href={item.href}>
                    <a
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      )}
                      data-testid={`nav-link-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      <item.icon className="w-4 h-4 flex-shrink-0" />
                      {item.label}
                    </a>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {isAdmin && (
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-2">
              Administration
            </p>
            <div className="space-y-0.5">
              {ADMIN_ITEMS.map((item) => {
                const active = location.startsWith(item.href);
                return (
                  <Link key={item.href} href={item.href}>
                    <a
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      )}
                    >
                      <item.icon className="w-4 h-4 flex-shrink-0" />
                      {item.label}
                    </a>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-2 px-2 py-1.5 mb-2 rounded-lg bg-amber-50 dark:bg-amber-900/20">
          <Coins className="w-4 h-4 text-amber-500 flex-shrink-0" />
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">{user?.coins ?? 0} coins</span>
          <span className="text-xs text-muted-foreground ml-auto">balance</span>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-sidebar-accent transition-colors" data-testid="button-user-menu">
              <Avatar className="w-8 h-8 flex-shrink-0">
                {avatarUrl && <AvatarImage src={avatarUrl} alt={user?.name} className="object-cover" />}
                <AvatarFallback className="bg-primary/20 text-primary text-xs font-semibold">
                  {user?.name?.slice(0, 2).toUpperCase() || "??"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left min-w-0">
                <p className="text-sm font-medium text-sidebar-foreground truncate">{user?.name}</p>
                <span className={cn("text-xs px-1.5 py-0.5 rounded-full font-medium", planColors[user?.plan || "free"])}>
                  {user?.plan?.toUpperCase()}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onClick={toggleTheme}>
              {theme === "dark" ? <Sun className="w-4 h-4 mr-2" /> : <Moon className="w-4 h-4 mr-2" />}
              {theme === "dark" ? "Light Mode" : "Dark Mode"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/settings"><a className="w-full flex items-center"><Settings className="w-4 h-4 mr-2" />Settings</a></Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-destructive">
              <LogOut className="w-4 h-4 mr-2" />Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <aside className="hidden lg:flex flex-col w-60 xl:w-64 flex-shrink-0 bg-sidebar border-r border-sidebar-border">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-50 flex flex-col w-64 bg-sidebar border-r border-sidebar-border">
            <button
              className="absolute top-4 right-4 p-1 rounded-md hover:bg-sidebar-accent"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
          <button onClick={() => setSidebarOpen(true)} className="p-1.5 rounded-md hover:bg-accent">
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 flex-1">
            <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
              <BrainCircuit className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-sm">AstraGpt</span>
          </div>
          <NotificationBell />
          <button onClick={toggleTheme} className="p-1.5 rounded-md hover:bg-accent" data-testid="button-toggle-theme">
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        {/* Desktop header with notification bell */}
        <header className="hidden lg:flex items-center justify-end gap-2 px-4 py-2 border-b border-border bg-card/50">
          <NotificationBell />
        </header>

        {/* Admin impersonation banner */}
        {(user as any)?.isImpersonating && (
          <ImpersonationBanner />
        )}

        <main className="flex-1 overflow-y-auto scrollbar-thin">
          {children}
        </main>
      </div>
    </div>
  );
}
