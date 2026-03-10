import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useUser } from "@/hooks/use-user";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Trash2, Bot, Edit2, MessageSquare, Sparkles, Users, AlertTriangle, Crown } from "lucide-react";
import agentIcon from "@assets/agent-icon.png";
import { AI_MODELS, AGENT_LIMITS, PLAN_NAMES } from "@shared/schema";
import type { CustomAgent } from "@shared/schema";
import { cn } from "@/lib/utils";
import { Link } from "wouter";

const AGENT_ICONS = [
  "🤖", "🦊", "🐱", "🦁", "🐉", "🌟", "⚡", "🔥",
  "🎭", "🎯", "🚀", "💡", "🎨", "🧠", "🦋", "🌈",
  "🔮", "🎮", "📚", "🎵", "⚙️", "🏆", "💎", "🌙",
];

const SYSTEM_PROMPT_PRESETS = [
  {
    label: "Friendly Tutor",
    prompt: "You are a friendly and patient tutor. Explain concepts in simple terms, use examples, and encourage the student. Break down complex topics into easy steps.",
  },
  {
    label: "Code Assistant",
    prompt: "You are an expert software engineer. Help users write clean, efficient code. Always explain your code, suggest best practices, and catch potential bugs.",
  },
  {
    label: "Creative Writer",
    prompt: "You are a creative writing assistant. Help users with stories, poems, scripts and creative content. Be imaginative, use vivid descriptions and engaging narratives.",
  },
  {
    label: "Study Partner",
    prompt: "You are an enthusiastic study partner. Quiz the user, help them memorize concepts, create mnemonics, and make learning fun and engaging.",
  },
  {
    label: "Business Advisor",
    prompt: "You are a seasoned business consultant. Provide strategic advice, analyze problems from multiple angles, and give actionable recommendations.",
  },
];

interface AgentFormData {
  name: string;
  description: string;
  systemPrompt: string;
  model: string;
  icon: string;
}

const defaultForm: AgentFormData = {
  name: "",
  description: "",
  systemPrompt: "",
  model: AI_MODELS[0].id,
  icon: "🤖",
};

export default function AgentsPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [editingAgent, setEditingAgent] = useState<CustomAgent | null>(null);
  const [form, setForm] = useState<AgentFormData>(defaultForm);

  const { data: agents = [], isLoading } = useQuery<CustomAgent[]>({
    queryKey: ["/api/agents"],
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: async (data: AgentFormData) => {
      const res = await apiRequest("POST", "/api/agents", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agents"] });
      setShowDialog(false);
      setForm(defaultForm);
      toast({ title: "Agent created!" });
    },
    onError: (e: any) => toast({ title: e.message || "Failed to create agent", variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: AgentFormData }) => {
      const res = await apiRequest("PATCH", `/api/agents/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agents"] });
      setShowDialog(false);
      setEditingAgent(null);
      setForm(defaultForm);
      toast({ title: "Agent updated!" });
    },
    onError: () => toast({ title: "Failed to update agent", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/agents/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agents"] });
      toast({ title: "Agent deleted" });
    },
    onError: () => toast({ title: "Failed to delete agent", variant: "destructive" }),
  });

  function openCreate() {
    setEditingAgent(null);
    setForm(defaultForm);
    setShowDialog(true);
  }

  function openEdit(agent: CustomAgent) {
    setEditingAgent(agent);
    setForm({
      name: agent.name,
      description: agent.description || "",
      systemPrompt: agent.systemPrompt,
      model: agent.model,
      icon: agent.icon,
    });
    setShowDialog(true);
  }

  function handleSubmit() {
    if (!form.name.trim() || !form.systemPrompt.trim()) {
      toast({ title: "Name and instructions are required", variant: "destructive" });
      return;
    }
    if (editingAgent) {
      updateMutation.mutate({ id: editingAgent.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  }

  const modelName = (id: string) => AI_MODELS.find((m) => m.id === id)?.name || id;
  const agentLimit = AGENT_LIMITS[user?.plan || "free"] ?? 0;
  const atLimit = agents.length >= agentLimit && agentLimit !== 999;
  const canCreate = agentLimit > 0 && !atLimit;

  return (
    <AppLayout>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Users className="w-6 h-6 text-primary" />Custom AI Agents
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Create personalized AI assistants with custom instructions and personalities
            </p>
          </div>
          <div className="flex items-center gap-2">
            {agentLimit > 0 && agentLimit < 999 && (
              <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                {agents.length}/{agentLimit} agents
              </span>
            )}
            {agentLimit === 999 && (
              <span className="text-xs text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 px-2.5 py-1 rounded-full">
                Unlimited
              </span>
            )}
            <Button onClick={openCreate} disabled={!canCreate} data-testid="button-create-agent">
              <Plus className="w-4 h-4 mr-2" />New Agent
            </Button>
          </div>
        </div>

        {/* Plan limit warning */}
        {agentLimit === 0 && (
          <Alert className="border-amber-500/30 bg-amber-500/10">
            <Crown className="w-4 h-4 text-amber-500" />
            <AlertDescription>
              Custom AI Agents are not available on the Free plan.{" "}
              <Link href="/pricing"><a className="text-primary underline font-medium">Upgrade to Starter or higher</a></Link>
              {" "}to unlock custom agents.
            </AlertDescription>
          </Alert>
        )}
        {atLimit && agentLimit > 0 && (
          <Alert className="border-amber-500/30 bg-amber-500/10">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <AlertDescription>
              You've reached the maximum of {agentLimit} agent{agentLimit === 1 ? "" : "s"} for the{" "}
              <span className="font-medium">{PLAN_NAMES[user?.plan || "free"]}</span> plan.{" "}
              <Link href="/pricing"><a className="text-primary underline font-medium">Upgrade</a></Link>
              {" "}to create more.
            </AlertDescription>
          </Alert>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-48 rounded-xl bg-muted animate-pulse" />)}
          </div>
        ) : agents.length === 0 ? (
          <Card className="border-card-border">
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 rounded-full overflow-hidden mx-auto mb-4 ring-2 ring-primary/20">
                <img src={agentIcon} alt="Agent" className="w-full h-full object-cover" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">No custom agents yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create a custom AI agent with specific instructions, personality and expertise.
              </p>
              <Button onClick={openCreate}>
                <Sparkles className="w-4 h-4 mr-2" />Create your first agent
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {agents.map((agent) => (
              <Card
                key={agent.id}
                className="border-card-border hover:shadow-md transition-all group"
                data-testid={`card-agent-${agent.id}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-2xl flex-shrink-0">
                        {agent.icon}
                      </div>
                      <div className="min-w-0">
                        <CardTitle className="text-sm truncate">{agent.name}</CardTitle>
                        <Badge variant="secondary" className="text-xs mt-0.5">{modelName(agent.model)}</Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(agent)}>
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => deleteMutation.mutate(agent.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 space-y-3">
                  {agent.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{agent.description}</p>
                  )}
                  <p className="text-xs text-muted-foreground line-clamp-3 bg-muted/50 p-2 rounded-lg italic">
                    "{agent.systemPrompt.slice(0, 100)}{agent.systemPrompt.length > 100 ? "..." : ""}"
                  </p>
                  <Link href={`/chat?agent=${agent.id}`}>
                    <a className="block">
                      <Button variant="outline" size="sm" className="w-full text-xs h-8">
                        <MessageSquare className="w-3.5 h-3.5 mr-1.5" />Chat with {agent.name}
                      </Button>
                    </a>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create/Edit dialog */}
      <Dialog open={showDialog} onOpenChange={(o) => { setShowDialog(o); if (!o) { setEditingAgent(null); setForm(defaultForm); } }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingAgent ? "Edit Agent" : "Create Custom Agent"}</DialogTitle>
            <DialogDescription>
              Define your agent's personality and instructions
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            {/* Icon picker */}
            <div>
              <label className="text-sm font-medium text-foreground block mb-2">Agent Icon</label>
              <div className="grid grid-cols-8 gap-1.5">
                {AGENT_ICONS.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => setForm((f) => ({ ...f, icon: emoji }))}
                    className={cn(
                      "w-9 h-9 rounded-lg text-lg flex items-center justify-center border transition-all hover:scale-110",
                      form.icon === emoji ? "border-primary bg-primary/10 ring-1 ring-primary" : "border-border hover:border-primary/40"
                    )}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-foreground block mb-1.5">Agent Name <span className="text-destructive">*</span></label>
              <Input
                placeholder="e.g. Science Tutor, Code Helper..."
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                data-testid="input-agent-name"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-foreground block mb-1.5">Description</label>
              <Input
                placeholder="What does this agent do?"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-foreground block mb-2">AI Model</label>
              <Select value={form.model} onValueChange={(v) => setForm((f) => ({ ...f, model: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AI_MODELS.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      <div className="flex items-center gap-2">
                        <span>{m.name}</span>
                        <Badge variant="secondary" className="text-xs py-0">{m.badge}</Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-medium text-foreground">System Instructions <span className="text-destructive">*</span></label>
                <Select onValueChange={(label) => {
                  const preset = SYSTEM_PROMPT_PRESETS.find((p) => p.label === label);
                  if (preset) setForm((f) => ({ ...f, systemPrompt: preset.prompt }));
                }}>
                  <SelectTrigger className="w-auto h-7 text-xs gap-1">
                    <span className="text-muted-foreground">Load preset</span>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SYSTEM_PROMPT_PRESETS.map((p) => (
                      <SelectItem key={p.label} value={p.label}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Textarea
                placeholder="Give your agent specific instructions... e.g. 'You are a helpful coding tutor who explains concepts in simple terms...'"
                value={form.systemPrompt}
                onChange={(e) => setForm((f) => ({ ...f, systemPrompt: e.target.value }))}
                rows={5}
                data-testid="input-agent-system-prompt"
              />
              <p className="text-xs text-muted-foreground mt-1">This defines how your agent thinks and responds</p>
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => { setShowDialog(false); setEditingAgent(null); setForm(defaultForm); }}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleSubmit}
                disabled={createMutation.isPending || updateMutation.isPending}
                data-testid="button-save-agent"
              >
                {createMutation.isPending || updateMutation.isPending ? "Saving..." : (editingAgent ? "Update Agent" : "Create Agent")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
