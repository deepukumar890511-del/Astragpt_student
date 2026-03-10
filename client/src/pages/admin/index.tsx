import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/use-user";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Users, CreditCard, Settings, Cpu, BarChart, Shield, Activity,
  Trash2, CheckCircle, XCircle, Clock, Plus, Network, ToggleLeft,
  Eye, Ban, UserCheck, Edit, LogIn,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ROLE_OPTIONS = ["superadmin", "workspaceadmin", "supportuser", "agent", "teacher", "user"];
const PLAN_OPTIONS = ["free", "basic", "pro", "premium", "ultra"];

const planColors: Record<string, string> = {
  free: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  basic: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  pro: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  premium: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  ultra: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
};

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
  approved: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  rejected: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

export default function AdminPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const [editUser, setEditUser] = useState<any>(null);
  const [newModule, setNewModule] = useState({ name: "", endpoint: "", apiKey: "", provider: "", description: "" });
  const [showAddModule, setShowAddModule] = useState(false);
  const [editModule, setEditModule] = useState<any>(null);
  const [showApiKey, setShowApiKey] = useState(false);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [paymentNote, setPaymentNote] = useState<Record<number, string>>({});

  const isAdminUser = user && ["superadmin", "workspaceadmin", "agent", "supportuser"].includes(user.role);

  const { data: stats } = useQuery<any>({ queryKey: ["/api/admin/stats"], enabled: !!isAdminUser });
  const { data: users = [] } = useQuery<any[]>({ queryKey: ["/api/admin/users"], enabled: !!isAdminUser });
  const { data: payments = [] } = useQuery<any[]>({ queryKey: ["/api/admin/payments"], enabled: !!isAdminUser });
  const { data: apiModules = [] } = useQuery<any[]>({ queryKey: ["/api/admin/api-modules"], enabled: !!isAdminUser });
  const { data: featureToggles = [] } = useQuery<any[]>({ queryKey: ["/api/admin/feature-toggles"], enabled: !!isAdminUser });
  const { data: workspaces = [] } = useQuery<any[]>({ queryKey: ["/api/admin/workspaces"], enabled: !!isAdminUser });
  const { data: logs = [] } = useQuery<any[]>({ queryKey: ["/api/admin/logs"], enabled: !!isAdminUser });
  const { data: remoteSettings } = useQuery<Record<string, string>>({
    queryKey: ["/api/admin/settings"],
    enabled: !!isAdminUser,
    select: (data) => { if (!settingsLoaded) { setSettings(data); setSettingsLoaded(true); } return data; },
  });

  const updateUserMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("PATCH", `/api/admin/users/${data.id}`, data);
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] }); setEditUser(null); toast({ title: "User updated!" }); },
  });

  const banUserMutation = useMutation({
    mutationFn: async ({ id, ban }: { id: number; ban: boolean }) => {
      const res = await apiRequest("POST", `/api/admin/users/${id}/${ban ? "ban" : "unban"}`);
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] }); toast({ title: "User status updated!" }); },
  });

  const loginAsMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/admin/login-as/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({ title: "Now logged in as user. Refresh to see changes." });
      window.location.href = "/dashboard";
    },
    onError: (e: any) => toast({ title: e.message || "Failed to login as user", variant: "destructive" }),
  });

  const reviewPaymentMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/payments/${id}`, { status, adminNote: paymentNote[id] });
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/payments"] }); toast({ title: "Payment updated!" }); },
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/settings", settings);
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] }); toast({ title: "Settings saved!" }); },
  });

  const addModuleMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/api-modules", newModule);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/api-modules"] });
      setShowAddModule(false);
      setNewModule({ name: "", endpoint: "", apiKey: "", provider: "", description: "" });
      toast({ title: "API module added!" });
    },
  });

  const toggleModuleMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/api-modules/${id}`, { status });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/admin/api-modules"] }),
  });

  const updateModuleMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("PATCH", `/api/admin/api-modules/${data.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/api-modules"] });
      setEditModule(null);
      toast({ title: "Module updated!" });
    },
  });

  const deleteModuleMutation = useMutation({
    mutationFn: async (id: number) => { await apiRequest("DELETE", `/api/admin/api-modules/${id}`); },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/admin/api-modules"] }),
  });

  const toggleFeatureMutation = useMutation({
    mutationFn: async ({ key, isEnabled }: { key: string; isEnabled: boolean }) => {
      const res = await apiRequest("PATCH", `/api/admin/feature-toggles/${key}`, { isEnabled });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/admin/feature-toggles"] }),
  });

  if (!isAdminUser) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Shield className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-semibold text-foreground">Admin Access Required</p>
            <p className="text-sm text-muted-foreground mt-1">You don't have permission to view this page</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  const pendingPayments = payments.filter((p: any) => p.status === "pending");

  return (
    <AppLayout>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
            <p className="text-sm text-muted-foreground">Manage your AstraGpt platform</p>
          </div>
          {pendingPayments.length > 0 && (
            <Badge className="ml-auto bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300">
              {pendingPayments.length} pending payments
            </Badge>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="overview" data-testid="tab-overview"><BarChart className="w-3.5 h-3.5 mr-1.5" />Overview</TabsTrigger>
            <TabsTrigger value="users" data-testid="tab-users"><Users className="w-3.5 h-3.5 mr-1.5" />Users</TabsTrigger>
            <TabsTrigger value="payments" data-testid="tab-payments"><CreditCard className="w-3.5 h-3.5 mr-1.5" />Payments</TabsTrigger>
            <TabsTrigger value="workspaces" data-testid="tab-workspaces"><Network className="w-3.5 h-3.5 mr-1.5" />Workspaces</TabsTrigger>
            <TabsTrigger value="api-modules" data-testid="tab-api-modules"><Cpu className="w-3.5 h-3.5 mr-1.5" />APIs</TabsTrigger>
            <TabsTrigger value="features" data-testid="tab-features"><ToggleLeft className="w-3.5 h-3.5 mr-1.5" />Features</TabsTrigger>
            <TabsTrigger value="logs" data-testid="tab-logs"><Activity className="w-3.5 h-3.5 mr-1.5" />Logs</TabsTrigger>
            <TabsTrigger value="settings" data-testid="tab-settings"><Settings className="w-3.5 h-3.5 mr-1.5" />Settings</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: "Total Users", value: stats?.totalUsers ?? 0, icon: Users, color: "text-blue-500" },
                { label: "Pending Payments", value: stats?.pendingPayments ?? 0, icon: Clock, color: "text-yellow-500" },
                { label: "Approved Payments", value: stats?.approvedPayments ?? 0, icon: CheckCircle, color: "text-green-500" },
                { label: "Documents", value: stats?.totalDocuments ?? 0, icon: Activity, color: "text-purple-500" },
                { label: "Notes", value: stats?.totalNotes ?? 0, icon: Activity, color: "text-pink-500" },
              ].map((s) => (
                <Card key={s.label} className="border-card-border">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <s.icon className={cn("w-4 h-4", s.color)} />
                      <p className="text-xs text-muted-foreground">{s.label}</p>
                    </div>
                    <p className="text-2xl font-bold text-foreground">{s.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
            {pendingPayments.length > 0 && (
              <Card className="border-yellow-200 dark:border-yellow-800 mt-4">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-yellow-700 dark:text-yellow-400 flex items-center gap-2">
                    <Clock className="w-4 h-4" />Pending Payment Approvals ({pendingPayments.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {pendingPayments.slice(0, 3).map((p: any) => (
                      <div key={p.id} className="flex items-center justify-between p-2 rounded-lg bg-muted">
                        <div>
                          <p className="text-sm font-medium text-foreground">{p.userName} — {p.plan?.toUpperCase()} ₹{p.amount}</p>
                          <p className="text-xs text-muted-foreground">UTR: {p.utrNumber}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" className="text-green-600 border-green-200" onClick={() => reviewPaymentMutation.mutate({ id: p.id, status: "approved" })}>Approve</Button>
                          <Button size="sm" variant="outline" className="text-red-600 border-red-200" onClick={() => reviewPaymentMutation.mutate({ id: p.id, status: "rejected" })}>Reject</Button>
                        </div>
                      </div>
                    ))}
                    {pendingPayments.length > 3 && (
                      <Button variant="ghost" size="sm" onClick={() => setActiveTab("payments")}>View all {pendingPayments.length} pending →</Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Users */}
          <TabsContent value="users">
            <Card className="border-card-border">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left p-3 font-medium text-muted-foreground">User</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Role</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Plan</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Status</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Joined</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u: any) => (
                        <tr key={u.id} className="border-b border-border hover:bg-muted/50 transition-colors" data-testid={`row-user-${u.id}`}>
                          <td className="p-3">
                            <p className="font-medium text-foreground">{u.name}</p>
                            <p className="text-xs text-muted-foreground">{u.email}</p>
                          </td>
                          <td className="p-3"><Badge variant="secondary" className="capitalize text-xs">{u.role}</Badge></td>
                          <td className="p-3"><Badge className={cn("text-xs capitalize", planColors[u.plan])}>{u.plan}</Badge></td>
                          <td className="p-3">
                            {u.isBanned ? (
                              <Badge className="bg-red-100 text-red-700 text-xs">Banned</Badge>
                            ) : u.isActive ? (
                              <Badge className="bg-green-100 text-green-700 text-xs">Active</Badge>
                            ) : (
                              <Badge className="bg-gray-100 text-gray-600 text-xs">Inactive</Badge>
                            )}
                          </td>
                          <td className="p-3 text-xs text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</td>
                          <td className="p-3">
                            <div className="flex gap-1">
                              <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setEditUser(u)} data-testid={`button-edit-user-${u.id}`}>
                                <Edit className="w-3.5 h-3.5" />
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => banUserMutation.mutate({ id: u.id, ban: !u.isBanned })} data-testid={`button-ban-user-${u.id}`}>
                                {u.isBanned ? <UserCheck className="w-3.5 h-3.5 text-green-500" /> : <Ban className="w-3.5 h-3.5 text-red-500" />}
                              </Button>
                              {u.id !== user?.id && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 px-2 text-blue-500 hover:text-blue-600"
                                  title="Login as this user"
                                  onClick={() => loginAsMutation.mutate(u.id)}
                                  disabled={loginAsMutation.isPending}
                                  data-testid={`button-login-as-${u.id}`}
                                >
                                  <LogIn className="w-3.5 h-3.5" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payments */}
          <TabsContent value="payments">
            <Card className="border-card-border">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left p-3 font-medium text-muted-foreground">User</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Plan</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Amount</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">UTR</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Status</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Date</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((p: any) => (
                        <tr key={p.id} className="border-b border-border hover:bg-muted/50" data-testid={`row-payment-${p.id}`}>
                          <td className="p-3">
                            <p className="font-medium text-foreground">{p.userName}</p>
                            <p className="text-xs text-muted-foreground">{p.userEmail}</p>
                          </td>
                          <td className="p-3">
                            {p.plan.startsWith("coins_") ? (
                              <Badge className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                                🪙 {parseInt(p.plan.split("_")[1]).toLocaleString()} coins
                              </Badge>
                            ) : (
                              <Badge className={cn("capitalize text-xs", planColors[p.plan])}>{p.plan}</Badge>
                            )}
                          </td>
                          <td className="p-3 font-medium text-foreground">₹{p.amount}</td>
                          <td className="p-3 font-mono text-xs text-foreground">{p.utrNumber}</td>
                          <td className="p-3"><Badge className={cn("capitalize text-xs", statusColors[p.status])}>{p.status}</Badge></td>
                          <td className="p-3 text-xs text-muted-foreground">{new Date(p.createdAt).toLocaleDateString()}</td>
                          <td className="p-3">
                            {p.status === "pending" && (
                              <div className="flex gap-1">
                                <Button size="sm" className="h-7 px-2 text-xs bg-green-600 hover:bg-green-700" onClick={() => reviewPaymentMutation.mutate({ id: p.id, status: "approved" })}>Approve</Button>
                                <Button size="sm" variant="destructive" className="h-7 px-2 text-xs" onClick={() => reviewPaymentMutation.mutate({ id: p.id, status: "rejected" })}>Reject</Button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Workspaces */}
          <TabsContent value="workspaces">
            <Card className="border-card-border">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left p-3 font-medium text-muted-foreground">Name</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Owner</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Max Members</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {workspaces.length === 0 ? (
                        <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No workspaces yet</td></tr>
                      ) : workspaces.map((w: any) => (
                        <tr key={w.id} className="border-b border-border hover:bg-muted/50">
                          <td className="p-3 font-medium text-foreground">{w.name}</td>
                          <td className="p-3">
                            <p className="text-foreground">{w.ownerName}</p>
                            <p className="text-xs text-muted-foreground">{w.ownerEmail}</p>
                          </td>
                          <td className="p-3 text-foreground">{w.maxMembers}</td>
                          <td className="p-3 text-xs text-muted-foreground">{new Date(w.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* API Modules */}
          <TabsContent value="api-modules">
            <div className="flex justify-end mb-4">
              <Button size="sm" onClick={() => setShowAddModule(true)} data-testid="button-add-api-module">
                <Plus className="w-4 h-4 mr-1" />Add Module
              </Button>
            </div>
            <div className="space-y-3">
              {apiModules.map((m: any) => (
                <Card key={m.id} className="border-card-border">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="font-semibold text-foreground">{m.name}</p>
                        {m.provider && <Badge variant="secondary" className="text-xs">{m.provider}</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">{m.description}</p>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">{m.endpoint}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={cn("text-xs", m.status === "active" ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400")}>
                        {m.status}
                      </Badge>
                      <Button size="sm" variant="ghost" className="h-7 px-2"
                        onClick={() => toggleModuleMutation.mutate({ id: m.id, status: m.status === "active" ? "disabled" : "active" })}
                        title={m.status === "active" ? "Disable" : "Enable"}>
                        <ToggleLeft className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-primary hover:text-primary"
                        onClick={() => { setEditModule({ ...m }); setShowApiKey(false); }}
                        data-testid={`button-edit-module-${m.id}`}
                        title="Edit module">
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive hover:text-destructive"
                        onClick={() => deleteModuleMutation.mutate(m.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {apiModules.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  <Cpu className="w-10 h-10 mx-auto mb-3" />
                  <p>No API modules configured</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Feature Toggles */}
          <TabsContent value="features">
            <div className="space-y-3">
              {featureToggles.map((f: any) => (
                <Card key={f.key} className="border-card-border">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="flex-1">
                      <p className="font-medium text-foreground">{f.label}</p>
                      <p className="text-sm text-muted-foreground">{f.description}</p>
                    </div>
                    <Switch
                      checked={f.isEnabled}
                      onCheckedChange={(checked) => toggleFeatureMutation.mutate({ key: f.key, isEnabled: checked })}
                      data-testid={`toggle-feature-${f.key}`}
                    />
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Logs */}
          <TabsContent value="logs">
            <Card className="border-card-border">
              <CardContent className="p-0">
                <div className="overflow-x-auto max-h-[500px] overflow-y-auto scrollbar-thin">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-card">
                      <tr className="border-b border-border">
                        <th className="text-left p-3 font-medium text-muted-foreground">User</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Action</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Details</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">IP</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((l: any) => (
                        <tr key={l.id} className="border-b border-border hover:bg-muted/50">
                          <td className="p-3 text-xs text-foreground">{l.userName || "Guest"}</td>
                          <td className="p-3"><Badge variant="secondary" className="text-xs">{l.action}</Badge></td>
                          <td className="p-3 text-xs text-muted-foreground max-w-xs truncate">{l.details}</td>
                          <td className="p-3 text-xs text-muted-foreground font-mono">{l.ipAddress}</td>
                          <td className="p-3 text-xs text-muted-foreground">{new Date(l.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings */}
          <TabsContent value="settings">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* UPI */}
              <Card className="border-card-border">
                <CardHeader><CardTitle className="text-base">Payment Settings</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">UPI ID</label>
                    <Input value={settings.upi_id || ""} onChange={(e) => setSettings({ ...settings, upi_id: e.target.value })} placeholder="yourname@upi" data-testid="input-setting-upi_id" />
                  </div>
                </CardContent>
              </Card>

              {/* Google Login */}
              <Card className="border-card-border">
                <CardHeader><CardTitle className="text-base">Google Login</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-foreground">Enable Google Login</label>
                    <Switch
                      checked={settings.google_login_enabled === "true"}
                      onCheckedChange={(v) => setSettings({ ...settings, google_login_enabled: v ? "true" : "false" })}
                      data-testid="toggle-google-login"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Google Client ID</label>
                    <Input value={settings.google_client_id || ""} onChange={(e) => setSettings({ ...settings, google_client_id: e.target.value })} placeholder="Google OAuth Client ID" data-testid="input-setting-google_client_id" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Google Client Secret</label>
                    <Input type="password" value={settings.google_client_secret || ""} onChange={(e) => setSettings({ ...settings, google_client_secret: e.target.value })} placeholder="Google OAuth Client Secret" />
                  </div>
                </CardContent>
              </Card>

              {/* AI Settings */}
              <Card className="border-card-border">
                <CardHeader><CardTitle className="text-base">AI Settings</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">OpenRouter API Key</label>
                    <Input type="password" value={settings.openrouter_api_key || ""} onChange={(e) => setSettings({ ...settings, openrouter_api_key: e.target.value })} placeholder="sk-..." data-testid="input-setting-openrouter_api_key" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Image Generator API Key</label>
                    <Input type="password" value={settings.image_api_key || ""} onChange={(e) => setSettings({ ...settings, image_api_key: e.target.value })} placeholder="OpenAI API Key for images" />
                  </div>
                </CardContent>
              </Card>

              {/* Platform Settings */}
              <Card className="border-card-border">
                <CardHeader><CardTitle className="text-base">Platform Settings</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Max File Upload Size (MB)</label>
                    <Input type="number" value={settings.max_file_size || "10"} onChange={(e) => setSettings({ ...settings, max_file_size: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Max Video Duration (mins)</label>
                    <Input type="number" value={settings.max_video_duration || "60"} onChange={(e) => setSettings({ ...settings, max_video_duration: e.target.value })} />
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="flex justify-end mt-4">
              <Button onClick={() => saveSettingsMutation.mutate()} disabled={saveSettingsMutation.isPending} data-testid="button-save-settings">
                {saveSettingsMutation.isPending ? "Saving..." : "Save All Settings"}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit User Dialog */}
      {editUser && (
        <Dialog open={!!editUser} onOpenChange={() => setEditUser(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Edit User</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium block mb-1.5">Name</label>
                <Input value={editUser.name} onChange={(e) => setEditUser({ ...editUser, name: e.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1.5">Role</label>
                <Select value={editUser.role} onValueChange={(v) => setEditUser({ ...editUser, role: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ROLE_OPTIONS.map((r) => <SelectItem key={r} value={r} className="capitalize">{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium block mb-1.5">Plan</label>
                <Select value={editUser.plan} onValueChange={(v) => setEditUser({ ...editUser, plan: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PLAN_OPTIONS.map((p) => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditUser(null)}>Cancel</Button>
              <Button onClick={() => updateUserMutation.mutate(editUser)} disabled={updateUserMutation.isPending}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Add Module Dialog */}
      <Dialog open={showAddModule} onOpenChange={setShowAddModule}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add API Module</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Module name" value={newModule.name} onChange={(e) => setNewModule({ ...newModule, name: e.target.value })} data-testid="input-module-name" />
            <Input placeholder="Provider (e.g. OpenAI, OpenRouter)" value={newModule.provider} onChange={(e) => setNewModule({ ...newModule, provider: e.target.value })} />
            <Input placeholder="API Endpoint URL" value={newModule.endpoint} onChange={(e) => setNewModule({ ...newModule, endpoint: e.target.value })} />
            <Input type="password" placeholder="API Key" value={newModule.apiKey} onChange={(e) => setNewModule({ ...newModule, apiKey: e.target.value })} />
            <Input placeholder="Description" value={newModule.description} onChange={(e) => setNewModule({ ...newModule, description: e.target.value })} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddModule(false)}>Cancel</Button>
            <Button onClick={() => addModuleMutation.mutate()} disabled={!newModule.name || addModuleMutation.isPending} data-testid="button-confirm-add-module">
              {addModuleMutation.isPending ? "Adding..." : "Add Module"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Module Dialog */}
      {editModule && (
        <Dialog open={!!editModule} onOpenChange={() => setEditModule(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Edit API Module</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Module Name</label>
                <Input value={editModule.name} onChange={(e) => setEditModule({ ...editModule, name: e.target.value })} data-testid="input-edit-module-name" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Provider</label>
                <Input value={editModule.provider || ""} onChange={(e) => setEditModule({ ...editModule, provider: e.target.value })} placeholder="e.g. OpenAI, OpenRouter" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">API Endpoint URL</label>
                <Input value={editModule.endpoint || ""} onChange={(e) => setEditModule({ ...editModule, endpoint: e.target.value })} placeholder="https://api.example.com/v1" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">API Key</label>
                <div className="flex gap-2">
                  <Input
                    type={showApiKey ? "text" : "password"}
                    value={editModule.apiKey || ""}
                    onChange={(e) => setEditModule({ ...editModule, apiKey: e.target.value })}
                    placeholder="Enter API key"
                    className="flex-1"
                  />
                  <Button type="button" variant="outline" size="icon" onClick={() => setShowApiKey(!showApiKey)} className="flex-shrink-0">
                    <Eye className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Description</label>
                <Input value={editModule.description || ""} onChange={(e) => setEditModule({ ...editModule, description: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Status</label>
                <Select value={editModule.status} onValueChange={(v) => setEditModule({ ...editModule, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="disabled">Disabled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditModule(null)}>Cancel</Button>
              <Button onClick={() => updateModuleMutation.mutate(editModule)} disabled={!editModule.name || updateModuleMutation.isPending} data-testid="button-confirm-edit-module">
                {updateModuleMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </AppLayout>
  );
}
