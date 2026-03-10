import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useUser } from "@/hooks/use-user";
import { useTheme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiRequest, queryClient } from "@/lib/queryClient";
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
} from "lucide-react";
import { cn } from "@/lib/utils";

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

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-5 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
          <BrainCircuit className="w-5 h-5 text-primary-foreground" />
        </div>
        <span className="text-lg font-bold text-sidebar-foreground">AstraGpt</span>
      </div>

      {/* Nav */}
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

      {/* User */}
      <div className="border-t border-sidebar-border p-3">
        {/* Coin balance */}
        <div className="flex items-center gap-2 px-2 py-1.5 mb-2 rounded-lg bg-amber-50 dark:bg-amber-900/20">
          <Coins className="w-4 h-4 text-amber-500 flex-shrink-0" />
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">{user?.coins ?? 0} coins</span>
          <span className="text-xs text-muted-foreground ml-auto">balance</span>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-sidebar-accent transition-colors" data-testid="button-user-menu">
              <Avatar className="w-8 h-8 flex-shrink-0">
                <AvatarFallback className="bg-primary/20 text-primary text-xs font-semibold">
                  {(user as any)?.avatarEmoji || user?.name?.slice(0, 2).toUpperCase() || "??"}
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
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 xl:w-64 flex-shrink-0 bg-sidebar border-r border-sidebar-border">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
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

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile Header */}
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
          <button onClick={toggleTheme} className="p-1.5 rounded-md hover:bg-accent" data-testid="button-toggle-theme">
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          {children}
        </main>
      </div>
    </div>
  );
}
