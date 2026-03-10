import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import Navbar from "@/components/Navbar";
import { useUser } from "@/hooks/use-user";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Users, CreditCard, Settings, Key, Shield, CheckCircle,
  XCircle, Clock, Loader2, Trash2, Edit, Plus, Save, Eye,
  EyeOff, AlertTriangle, BarChart3, Package
} from "lucide-react";
import type { User, Payment, ApiModule, AdminSetting } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export default function AdminPage() {
  const { user, isLoading } = useUser();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [showApiKey, setShowApiKey] = useState<Record<number, boolean>>({});
  const [editApiModule, setEditApiModule] = useState<ApiModule | null>(null);
  const [newApiModule, setNewApiModule] = useState(false);

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
    enabled: !!user && (user.role === "admin" || user.role === "agent"),
  });

  const { data: payments = [], refetch: refetchPayments } = useQuery<Payment[]>({
    queryKey: ["/api/admin/payments"],
    enabled: !!user && (user.role === "admin" || user.role === "agent"),
  });

  const { data: apiModules = [] } = useQuery<ApiModule[]>({
    queryKey: ["/api/admin/api-modules"],
    enabled: !!user && user.role === "admin",
  });

  const { data: settings = {} } = useQuery<Record<string, string>>({
    queryKey: ["/api/settings/public"],
  });

  const updateUserRole = useMutation({
    mutationFn: async ({ id, role }: { id: number; role: string }) => {
      const r = await apiRequest("PATCH", `/api/admin/users/${id}/role`, { role });
      return r.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Role updated successfully" });
    },
  });

  const approvePayment = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const r = await apiRequest("PATCH", `/api/admin/payments/${id}`, { status });
      return r.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/payments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: status === "approved" ? "Payment approved!" : "Payment rejected" });
    },
  });

  const updateSetting = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: string }) => {
      const r = await apiRequest("POST", "/api/admin/settings", { key, value });
      return r.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings/public"] });
      toast({ title: "Setting saved" });
    },
  });

  const deleteApiModule = useMutation({
    mutationFn: async (id: number) => {
      const r = await apiRequest("DELETE", `/api/admin/api-modules/${id}`);
      return r.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/api-modules"] });
      toast({ title: "API module deleted" });
    },
  });

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  if (!user || (user.role !== "admin" && user.role !== "agent")) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
          <div className="text-center">
            <AlertTriangle className="w-10 h-10 text-destructive mx-auto mb-3" />
            <p className="text-foreground font-medium mb-1">Access Denied</p>
            <p className="text-muted-foreground text-sm">You don't have permission to access admin panel.</p>
          </div>
        </div>
      </div>
    );
  }

  const pendingPayments = payments.filter((p) => p.status === "pending");
  const stats = [
    { label: "Total Users", value: users.length, icon: Users },
    { label: "Pending Payments", value: pendingPayments.length, icon: Clock },
    { label: "Total Revenue", value: `₹${payments.filter((p) => p.status === "approved").reduce((s, p) => s + p.amount, 0)}`, icon: CreditCard },
    { label: "API Modules", value: apiModules.length, icon: Package },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Shield className="w-6 h-6 text-primary" /> Admin Panel
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">Manage users, payments, API modules, and settings</p>
          </div>
          <Badge variant={user.role === "admin" ? "default" : "secondary"} className="capitalize">{user.role}</Badge>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6 flex-wrap gap-1 h-auto p-1">
            <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
            <TabsTrigger value="users" data-testid="tab-users">Users</TabsTrigger>
            <TabsTrigger value="payments" data-testid="tab-payments">
              Payments
              {pendingPayments.length > 0 && (
                <Badge className="ml-1.5 text-xs px-1.5 py-0">{pendingPayments.length}</Badge>
              )}
            </TabsTrigger>
            {user.role === "admin" && (
              <>
                <TabsTrigger value="api" data-testid="tab-api">API Modules</TabsTrigger>
                <TabsTrigger value="settings" data-testid="tab-settings">Settings</TabsTrigger>
              </>
            )}
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.map((s) => (
                <Card key={s.label} className="border-card-border" data-testid={`stat-admin-${s.label.toLowerCase().replace(/\s/g, "-")}`}>
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs text-muted-foreground">{s.label}</p>
                      <s.icon className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <p className="text-2xl font-bold text-foreground">{s.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {pendingPayments.length > 0 && (
              <Card className="border-card-border mt-4 border-yellow-500/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2 text-yellow-600 dark:text-yellow-400">
                    <Clock className="w-4 h-4" /> Pending Payments
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {pendingPayments.slice(0, 5).map((p) => {
                      const pUser = users.find((u) => u.id === p.userId);
                      return (
                        <div key={p.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                          <div>
                            <p className="text-sm font-medium text-foreground">{pUser?.name || `User #${p.userId}`}</p>
                            <p className="text-xs text-muted-foreground capitalize">{p.plan} Plan — ₹{p.amount} — UTR: {p.utrNumber}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="text-green-600 h-7 text-xs"
                              onClick={() => approvePayment.mutate({ id: p.id, status: "approved" })}>
                              <CheckCircle className="w-3 h-3 mr-1" /> Approve
                            </Button>
                            <Button size="sm" variant="outline" className="text-destructive h-7 text-xs"
                              onClick={() => approvePayment.mutate({ id: p.id, status: "rejected" })}>
                              <XCircle className="w-3 h-3 mr-1" /> Reject
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Users */}
          <TabsContent value="users">
            <Card className="border-card-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">User Management ({users.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {users.map((u) => (
                    <div key={u.id} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0 gap-3 flex-wrap" data-testid={`user-row-${u.id}`}>
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {u.name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium text-foreground">{u.name}</p>
                          <p className="text-xs text-muted-foreground">{u.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="secondary" className="text-xs capitalize">{u.plan}</Badge>
                        {user.role === "admin" && (
                          <Select
                            value={u.role}
                            onValueChange={(role) => updateUserRole.mutate({ id: u.id, role })}
                          >
                            <SelectTrigger className="w-28 h-7 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">User</SelectItem>
                              <SelectItem value="teacher">Teacher</SelectItem>
                              <SelectItem value="agent">Agent</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                        {user.role !== "admin" && (
                          <Badge variant="outline" className="text-xs capitalize">{u.role}</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payments */}
          <TabsContent value="payments">
            <Card className="border-card-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Payment Management ({payments.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {payments.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-6">No payments yet</p>
                  )}
                  {payments.map((p) => {
                    const pUser = users.find((u) => u.id === p.userId);
                    return (
                      <div key={p.id} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0 gap-3 flex-wrap" data-testid={`payment-admin-${p.id}`}>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {pUser?.name || `User #${p.userId}`}{" "}
                            <span className="text-muted-foreground font-normal text-xs">({pUser?.email})</span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            <span className="capitalize">{p.plan}</span> Plan — ₹{p.amount} — UTR: {p.utrNumber}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={p.status === "approved" ? "default" : p.status === "rejected" ? "destructive" : "secondary"}
                            className="text-xs capitalize"
                          >
                            {p.status}
                          </Badge>
                          {p.status === "pending" && (
                            <>
                              <Button size="sm" className="h-7 text-xs gap-1 bg-green-600"
                                onClick={() => approvePayment.mutate({ id: p.id, status: "approved" })}>
                                <CheckCircle className="w-3 h-3" /> Approve
                              </Button>
                              <Button size="sm" variant="destructive" className="h-7 text-xs gap-1"
                                onClick={() => approvePayment.mutate({ id: p.id, status: "rejected" })}>
                                <XCircle className="w-3 h-3" /> Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* API Modules */}
          {user.role === "admin" && (
            <TabsContent value="api">
              <Card className="border-card-border">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">API Modules ({apiModules.length})</CardTitle>
                    <Button size="sm" onClick={() => setNewApiModule(true)} data-testid="button-add-api-module">
                      <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Module
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {apiModules.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-6">No API modules yet</p>
                    )}
                    {apiModules.map((m) => (
                      <div key={m.id} className="flex items-start justify-between p-4 rounded-lg border border-border/50 gap-3" data-testid={`api-module-${m.id}`}>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-foreground">{m.name}</p>
                            <Badge variant={m.status === "active" ? "default" : "secondary"} className="text-xs">
                              {m.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">{m.description}</p>
                          <p className="text-xs text-muted-foreground mt-1">Endpoint: <code className="bg-muted px-1 rounded text-xs">{m.endpoint}</code></p>
                          {m.apiKey && (
                            <div className="flex items-center gap-2 mt-1">
                              <p className="text-xs text-muted-foreground">
                                Key: <code className="bg-muted px-1 rounded text-xs">
                                  {showApiKey[m.id] ? m.apiKey : "••••••••••••"}
                                </code>
                              </p>
                              <button
                                onClick={() => setShowApiKey((prev) => ({ ...prev, [m.id]: !prev[m.id] }))}
                                className="text-muted-foreground hover:text-foreground"
                              >
                                {showApiKey[m.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          <Button size="icon" variant="outline" className="h-7 w-7"
                            onClick={() => setEditApiModule(m)}>
                            <Edit className="w-3 h-3" />
                          </Button>
                          <Button size="icon" variant="outline" className="h-7 w-7 text-destructive"
                            onClick={() => deleteApiModule.mutate(m.id)}>
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Settings */}
          {user.role === "admin" && (
            <TabsContent value="settings">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SettingCard title="UPI Payment" icon={CreditCard}>
                  <SettingField
                    label="UPI ID"
                    settingKey="upi_id"
                    currentValue={settings.upi_id || ""}
                    onSave={(v) => updateSetting.mutate({ key: "upi_id", value: v })}
                    placeholder="yourupi@bank"
                  />
                </SettingCard>

                <SettingCard title="Google Login" icon={Settings}>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium">Enable Google Login</Label>
                        <p className="text-xs text-muted-foreground mt-0.5">Allow users to sign in with Google</p>
                      </div>
                      <Switch
                        checked={settings.google_login_enabled === "true"}
                        onCheckedChange={(checked) =>
                          updateSetting.mutate({ key: "google_login_enabled", value: String(checked) })
                        }
                        data-testid="switch-google-login"
                      />
                    </div>
                    <Separator />
                    <SettingField
                      label="Google Client ID"
                      settingKey="google_client_id"
                      currentValue={settings.google_client_id || ""}
                      onSave={(v) => updateSetting.mutate({ key: "google_client_id", value: v })}
                      placeholder="your-client-id.apps.googleusercontent.com"
                    />
                    <SettingField
                      label="Google Client Secret"
                      settingKey="google_client_secret"
                      currentValue={settings.google_client_secret || ""}
                      onSave={(v) => updateSetting.mutate({ key: "google_client_secret", value: v })}
                      placeholder="GOCSPX-..."
                      sensitive
                    />
                  </div>
                </SettingCard>

                <SettingCard title="AI Configuration" icon={Key}>
                  <SettingField
                    label="OpenRouter API Key"
                    settingKey="openrouter_api_key"
                    currentValue={settings.openrouter_api_key || ""}
                    onSave={(v) => updateSetting.mutate({ key: "openrouter_api_key", value: v })}
                    placeholder="sk-or-..."
                    sensitive
                  />
                </SettingCard>
              </div>
            </TabsContent>
          )}
        </Tabs>
      </div>

      {/* API Module Dialog */}
      <ApiModuleDialog
        open={newApiModule || !!editApiModule}
        module={editApiModule}
        onClose={() => { setNewApiModule(false); setEditApiModule(null); }}
        onSave={async (data) => {
          if (editApiModule) {
            const r = await apiRequest("PATCH", `/api/admin/api-modules/${editApiModule.id}`, data);
            await r.json();
          } else {
            const r = await apiRequest("POST", "/api/admin/api-modules", data);
            await r.json();
          }
          queryClient.invalidateQueries({ queryKey: ["/api/admin/api-modules"] });
          setNewApiModule(false);
          setEditApiModule(null);
          toast({ title: editApiModule ? "Module updated" : "Module added" });
        }}
      />
    </div>
  );
}

function SettingCard({ title, icon: Icon, children }: { title: string; icon: any; children: React.ReactNode }) {
  return (
    <Card className="border-card-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Icon className="w-4 h-4 text-primary" /> {title}
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function SettingField({ label, settingKey, currentValue, onSave, placeholder, sensitive }: {
  label: string; settingKey: string; currentValue: string;
  onSave: (v: string) => void; placeholder?: string; sensitive?: boolean;
}) {
  const [val, setVal] = useState(currentValue);
  const [show, setShow] = useState(false);
  return (
    <div>
      <Label className="text-sm font-medium mb-1.5 block">{label}</Label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            value={val}
            onChange={(e) => setVal(e.target.value)}
            placeholder={placeholder}
            type={sensitive && !show ? "password" : "text"}
            className="text-sm"
            data-testid={`input-setting-${settingKey}`}
          />
          {sensitive && (
            <button
              type="button"
              onClick={() => setShow(!show)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              {show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
        <Button size="sm" onClick={() => onSave(val)} data-testid={`button-save-${settingKey}`}>
          <Save className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}

function ApiModuleDialog({ open, module, onClose, onSave }: {
  open: boolean; module: ApiModule | null;
  onClose: () => void; onSave: (data: any) => Promise<void>;
}) {
  const [name, setName] = useState(module?.name || "");
  const [description, setDescription] = useState(module?.description || "");
  const [endpoint, setEndpoint] = useState(module?.endpoint || "");
  const [apiKey, setApiKey] = useState(module?.apiKey || "");
  const [provider, setProvider] = useState(module?.provider || "");
  const [status, setStatus] = useState<"active" | "disabled">(module?.status || "active");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (module) {
      setName(module.name); setDescription(module.description || "");
      setEndpoint(module.endpoint); setApiKey(module.apiKey || "");
      setProvider(module.provider || ""); setStatus(module.status);
    } else {
      setName(""); setDescription(""); setEndpoint("");
      setApiKey(""); setProvider(""); setStatus("active");
    }
  }, [module, open]);

  async function handleSave() {
    setSaving(true);
    try {
      await onSave({ name, description, endpoint, apiKey, provider, status });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{module ? "Edit API Module" : "Add API Module"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs mb-1">Module Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. OpenRouter API" data-testid="input-api-name" />
          </div>
          <div>
            <Label className="text-xs mb-1">Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief description" data-testid="input-api-description" />
          </div>
          <div>
            <Label className="text-xs mb-1">API Endpoint</Label>
            <Input value={endpoint} onChange={(e) => setEndpoint(e.target.value)} placeholder="https://api.example.com" data-testid="input-api-endpoint" />
          </div>
          <div>
            <Label className="text-xs mb-1">API Key</Label>
            <Input value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="sk-..." type="password" data-testid="input-api-key" />
          </div>
          <div>
            <Label className="text-xs mb-1">Provider</Label>
            <Input value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="e.g. OpenAI, Anthropic" data-testid="input-api-provider" />
          </div>
          <div>
            <Label className="text-xs mb-1">Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as any)}>
              <SelectTrigger data-testid="select-api-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="disabled">Disabled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving} data-testid="button-save-api-module">
            {saving && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
            {module ? "Update" : "Add"} Module
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

