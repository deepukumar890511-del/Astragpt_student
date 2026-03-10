import { useState, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/use-user";
import { AppLayout } from "@/components/AppLayout";
import { useTheme, type Theme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  User, Lock, CreditCard, Palette, Camera, CheckCircle2, Coins, ChevronRight, Key,
  Clock, TrendingDown, TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import { PLAN_FEATURES, PLAN_PRICES, PLAN_COINS, PLAN_NAMES } from "@shared/schema";
import type { CoinTransaction } from "@shared/schema";

const planColors: Record<string, string> = {
  free: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  basic: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  pro: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  premium: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  ultra: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
};

const THEMES: { value: Theme; label: string; preview: string; icon: string; desc: string }[] = [
  { value: "midnight", label: "Night Mode", preview: "bg-indigo-950 border-indigo-800", icon: "🌌", desc: "Dark indigo interface" },
  { value: "amber", label: "Amber Mode", preview: "bg-amber-50 border-amber-300", icon: "🌅", desc: "Warm golden tones" },
];

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function SettingsPage() {
  const { user } = useUser();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.name || "");
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [avatarPreview, setAvatarPreview] = useState<string>((user as any)?.avatarUrl || "");
  const [apiKeyInput, setApiKeyInput] = useState((user as any)?.userApiKey || "");

  const { data: coinHistory = [] } = useQuery<CoinTransaction[]>({
    queryKey: ["/api/coins/history"],
    enabled: !!user,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { name?: string; avatarUrl?: string; userApiKey?: string }) => {
      const res = await apiRequest("PATCH", "/api/user/profile", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({ title: "Profile updated!" });
    },
    onError: (e: any) => toast({ title: e.message || "Failed to update", variant: "destructive" }),
  });

  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/user/change-password", { currentPassword: currentPw, newPassword: newPw });
      return res.json();
    },
    onSuccess: () => {
      setCurrentPw(""); setNewPw("");
      toast({ title: "Password changed!" });
    },
    onError: () => toast({ title: "Failed to change password", variant: "destructive" }),
  });

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: "Image too large. Max 2MB.", variant: "destructive" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setAvatarPreview(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  function saveProfile() {
    updateProfileMutation.mutate({ name, avatarUrl: avatarPreview });
  }

  function saveApiKey() {
    updateProfileMutation.mutate({ userApiKey: apiKeyInput });
  }

  const initials = user?.name?.slice(0, 2).toUpperCase() || "??";

  return (
    <AppLayout>
      <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-5">
        {/* Header with coin display */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Settings</h1>
            <p className="text-sm text-muted-foreground">Manage your account preferences</p>
          </div>
          <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-2">
            <Coins className="w-5 h-5 text-amber-500" />
            <div>
              <p className="text-sm font-bold text-amber-700 dark:text-amber-400">{user?.coins ?? 0}</p>
              <p className="text-xs text-muted-foreground">coins</p>
            </div>
          </div>
        </div>

        <Tabs defaultValue="profile">
          <TabsList className="w-full grid grid-cols-4">
            <TabsTrigger value="profile" className="text-xs sm:text-sm">
              <User className="w-3.5 h-3.5 mr-1 hidden sm:block" />Profile
            </TabsTrigger>
            <TabsTrigger value="security" className="text-xs sm:text-sm">
              <Lock className="w-3.5 h-3.5 mr-1 hidden sm:block" />Security
            </TabsTrigger>
            <TabsTrigger value="appearance" className="text-xs sm:text-sm">
              <Palette className="w-3.5 h-3.5 mr-1 hidden sm:block" />Appearance
            </TabsTrigger>
            <TabsTrigger value="plan" className="text-xs sm:text-sm">
              <CreditCard className="w-3.5 h-3.5 mr-1 hidden sm:block" />Plan
            </TabsTrigger>
          </TabsList>

          {/* ─── Profile Tab ─── */}
          <TabsContent value="profile">
            <Card className="border-card-border">
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>Update your name, photo and account details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Avatar upload */}
                <div className="flex items-center gap-5">
                  <div className="relative">
                    <div
                      className="w-20 h-20 rounded-full overflow-hidden bg-primary/10 border-2 border-primary/20 flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {avatarPreview ? (
                        <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-2xl font-bold text-primary">{initials}</span>
                      )}
                    </div>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md hover:opacity-90 transition"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">Profile Photo</p>
                    <p className="text-xs text-muted-foreground mb-2">JPG, PNG or GIF. Max 2MB.</p>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="text-xs" onClick={() => fileInputRef.current?.click()}>
                        <Camera className="w-3.5 h-3.5 mr-1.5" />Change Photo
                      </Button>
                      {avatarPreview && (
                        <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={() => setAvatarPreview("")}>
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                </div>

                <div className="grid gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground block mb-1.5">Full Name</label>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      data-testid="input-profile-name"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground block mb-1.5">Email Address</label>
                    <Input value={user?.email || ""} disabled className="bg-muted" data-testid="input-profile-email" />
                    <p className="text-xs text-muted-foreground mt-1">Email cannot be changed</p>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">Account Role</p>
                      <Badge variant="secondary" className="capitalize mt-0.5">{user?.role}</Badge>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">Member Since</p>
                      <p className="text-sm font-medium text-foreground">
                        {user?.createdAt ? new Date((user as any).createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "—"}
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={saveProfile}
                  disabled={updateProfileMutation.isPending}
                  className="w-full"
                  data-testid="button-save-profile"
                >
                  {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </CardContent>
            </Card>

            {/* API Key section */}
            <Card className="border-card-border mt-4">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Key className="w-4 h-4 text-primary" />
                  <CardTitle className="text-base">Your OpenRouter API Key</CardTitle>
                </div>
                <CardDescription>Use your own API key for faster, unlimited AI access</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  type="password"
                  placeholder="sk-or-v1-..."
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  data-testid="input-api-key"
                />
                <p className="text-xs text-muted-foreground">
                  Get your free key from{" "}
                  <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" className="text-primary underline">
                    openrouter.ai/keys
                  </a>
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={saveApiKey}
                  disabled={updateProfileMutation.isPending}
                >
                  Save API Key
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ─── Security Tab ─── */}
          <TabsContent value="security">
            <Card className="border-card-border">
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>Update your account password</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1.5">Current Password</label>
                  <Input type="password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} data-testid="input-current-password" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1.5">New Password</label>
                  <Input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} data-testid="input-new-password" />
                  <p className="text-xs text-muted-foreground mt-1">Minimum 6 characters</p>
                </div>
                <Button
                  onClick={() => changePasswordMutation.mutate()}
                  disabled={!currentPw || !newPw || newPw.length < 6 || changePasswordMutation.isPending}
                  className="w-full"
                  data-testid="button-change-password"
                >
                  {changePasswordMutation.isPending ? "Updating..." : "Update Password"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ─── Appearance Tab ─── */}
          <TabsContent value="appearance">
            <Card className="border-card-border">
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Choose your preferred color theme</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  {THEMES.map((t) => (
                    <button
                      key={t.value}
                      onClick={() => setTheme(t.value)}
                      className={cn(
                        "flex flex-col items-center gap-3 p-5 rounded-2xl border-2 transition-all relative overflow-hidden",
                        theme === t.value
                          ? "border-primary bg-primary/5 shadow-md"
                          : "border-border hover:border-primary/40 hover:bg-accent/40"
                      )}
                      data-testid={`button-theme-${t.value}`}
                    >
                      <div className={cn("w-full h-14 rounded-xl border-2", t.preview)} />
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1.5 mb-0.5">
                          <span className="text-xl">{t.icon}</span>
                          <span className="text-sm font-semibold text-foreground">{t.label}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{t.desc}</p>
                      </div>
                      {theme === t.value && (
                        <div className="absolute top-2.5 right-2.5">
                          <CheckCircle2 className="w-4 h-4 text-primary" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-center text-muted-foreground">
                  Night Mode and Amber are available. More themes coming soon.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ─── Plan Tab ─── */}
          <TabsContent value="plan">
            <div className="space-y-4">
              {/* Current Plan Card */}
              <Card className="border-card-border overflow-hidden">
                <div className={cn(
                  "px-5 py-4",
                  user?.plan === "ultra" ? "bg-emerald-500/10" : user?.plan === "premium" ? "bg-amber-500/10" : "bg-primary/5"
                )}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Current Plan</p>
                      <h3 className="text-xl font-bold text-foreground mt-0.5">
                        {PLAN_NAMES[user?.plan || "free"] || user?.plan}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {user?.plan === "free" ? "Free forever" : `₹${PLAN_PRICES[user?.plan || "free"]}/month`}
                      </p>
                    </div>
                    <Badge className={cn("text-sm px-3 py-1 capitalize", planColors[user?.plan || "free"])}>
                      {user?.plan === "free" ? "Active" : "Paid"}
                    </Badge>
                  </div>
                </div>
                <CardContent className="p-5 space-y-4">
                  {/* Coin balance */}
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                    <Coins className="w-7 h-7 text-amber-500 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-semibold text-foreground">{user?.coins ?? 0} Coins remaining</p>
                      <p className="text-xs text-muted-foreground">{PLAN_COINS[user?.plan || "free"]} coins allocated on this plan</p>
                    </div>
                  </div>

                  {/* Features list */}
                  <div>
                    <p className="text-sm font-medium text-foreground mb-2">Plan includes:</p>
                    <ul className="space-y-1.5">
                      {PLAN_FEATURES[user?.plan || "free"]?.map((f) => (
                        <li key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {user?.plan !== "ultra" && (
                    <Link href="/pricing">
                      <a className="block">
                        <Button className="w-full" data-testid="button-upgrade-plan">
                          Upgrade Plan <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                      </a>
                    </Link>
                  )}
                </CardContent>
              </Card>

              {/* Coin transaction history */}
              {coinHistory.length > 0 && (
                <Card className="border-card-border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary" />Coin History
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="divide-y divide-border">
                      {coinHistory.slice(0, 15).map((tx) => (
                        <div key={tx.id} className="flex items-center gap-3 px-5 py-3">
                          <div className={cn(
                            "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                            tx.amount < 0 ? "bg-red-100 dark:bg-red-900/30" : "bg-green-100 dark:bg-green-900/30"
                          )}>
                            {tx.amount < 0
                              ? <TrendingDown className="w-4 h-4 text-red-500" />
                              : <TrendingUp className="w-4 h-4 text-green-500" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">
                              {tx.description || tx.action}
                            </p>
                            <p className="text-xs text-muted-foreground">{formatDate(tx.createdAt as unknown as string)}</p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className={cn("text-sm font-bold", tx.amount < 0 ? "text-red-500" : "text-green-500")}>
                              {tx.amount < 0 ? "" : "+"}{tx.amount}
                            </p>
                            <p className="text-xs text-muted-foreground">{tx.balanceAfter} left</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
