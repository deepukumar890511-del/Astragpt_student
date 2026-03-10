import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/use-user";
import { AppLayout } from "@/components/AppLayout";
import { useTheme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Moon, Sun, User, Lock, CreditCard, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import { PLAN_FEATURES, PLAN_PRICES } from "@shared/schema";

const planColors: Record<string, string> = {
  free: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  basic: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  pro: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  premium: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  ultra: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
};

export default function SettingsPage() {
  const { user } = useUser();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const [name, setName] = useState(user?.name || "");
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", "/api/user/profile", { name });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({ title: "Profile updated!" });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/user/change-password", { currentPassword: currentPw, newPassword: newPw });
      return res.json();
    },
    onSuccess: () => {
      setCurrentPw("");
      setNewPw("");
      toast({ title: "Password changed!" });
    },
    onError: () => toast({ title: "Failed to change password", variant: "destructive" }),
  });

  return (
    <AppLayout>
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-sm text-muted-foreground">Manage your account preferences</p>
        </div>

        <Tabs defaultValue="profile">
          <TabsList className="w-full">
            <TabsTrigger value="profile" className="flex-1"><User className="w-3.5 h-3.5 mr-1.5" />Profile</TabsTrigger>
            <TabsTrigger value="security" className="flex-1"><Lock className="w-3.5 h-3.5 mr-1.5" />Security</TabsTrigger>
            <TabsTrigger value="appearance" className="flex-1"><Sun className="w-3.5 h-3.5 mr-1.5" />Appearance</TabsTrigger>
            <TabsTrigger value="subscription" className="flex-1"><CreditCard className="w-3.5 h-3.5 mr-1.5" />Plan</TabsTrigger>
          </TabsList>

          {/* Profile */}
          <TabsContent value="profile">
            <Card className="border-card-border">
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>Update your name and account details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1.5">Name</label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} data-testid="input-profile-name" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1.5">Email</label>
                  <Input value={user?.email || ""} disabled className="bg-muted" data-testid="input-profile-email" />
                  <p className="text-xs text-muted-foreground mt-1">Email cannot be changed</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1.5">Role</label>
                  <Badge variant="secondary" className="capitalize">{user?.role}</Badge>
                </div>
                <Button onClick={() => updateProfileMutation.mutate()} disabled={updateProfileMutation.isPending || name === user?.name} data-testid="button-save-profile">
                  {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security */}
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
                </div>
                <Button onClick={() => changePasswordMutation.mutate()} disabled={!currentPw || !newPw || changePasswordMutation.isPending} data-testid="button-change-password">
                  {changePasswordMutation.isPending ? "Updating..." : "Update Password"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Appearance */}
          <TabsContent value="appearance">
            <Card className="border-card-border">
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Customize how AstraGpt looks</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground block mb-3">Theme</label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: "light", label: "Light", icon: Sun },
                      { value: "dark", label: "Dark", icon: Moon },
                    ].map((t) => (
                      <button
                        key={t.value}
                        onClick={() => setTheme(t.value as any)}
                        className={cn(
                          "flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition-all",
                          theme === t.value ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                        )}
                        data-testid={`button-theme-${t.value}`}
                      >
                        <t.icon className="w-6 h-6 text-foreground" />
                        <span className="text-sm font-medium text-foreground">{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Subscription */}
          <TabsContent value="subscription">
            <Card className="border-card-border">
              <CardHeader>
                <CardTitle>Subscription Plan</CardTitle>
                <CardDescription>Your current plan and usage</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 p-4 rounded-xl bg-muted">
                  <div className="flex-1">
                    <p className="font-semibold text-foreground capitalize">{user?.plan} Plan</p>
                    <p className="text-sm text-muted-foreground">₹{PLAN_PRICES[user?.plan || "free"]}/month</p>
                  </div>
                  <Badge className={cn("capitalize", planColors[user?.plan || "free"])}>{user?.plan}</Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">Included features:</p>
                  <ul className="space-y-1">
                    {PLAN_FEATURES[user?.plan || "free"]?.map((f) => (
                      <li key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
                {user?.plan !== "ultra" && (
                  <Button className="w-full" asChild>
                    <Link href="/pricing"><a>Upgrade Plan</a></Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
