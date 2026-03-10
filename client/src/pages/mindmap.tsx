import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useUser } from "@/hooks/use-user";
import type { MindMap } from "@shared/schema";
import { COIN_COSTS } from "@shared/schema";
import { Plus, Network, Sparkles, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface MapNode { id: string; label: string; children?: MapNode[]; color?: string; }

function MindMapViz({ node, depth = 0 }: { node: MapNode; depth?: number }) {
  const colors = ["bg-primary text-primary-foreground", "bg-purple-500 text-white", "bg-pink-500 text-white", "bg-indigo-500 text-white", "bg-teal-500 text-white"];
  const color = colors[depth % colors.length];
  return (
    <div className={cn("flex flex-col items-center", depth > 0 ? "mt-4" : "")}>
      <div className={cn("px-4 py-2 rounded-full text-sm font-semibold shadow-sm whitespace-nowrap max-w-[200px] truncate text-center", color)}>
        {node.label}
      </div>
      {node.children && node.children.length > 0 && (
        <div className="relative mt-2">
          <div className="absolute top-0 left-1/2 w-0.5 h-4 bg-border -translate-x-1/2" />
          <div className="pt-4 flex gap-4 items-start relative">
            {node.children.length > 1 && (
              <div className="absolute top-4 left-0 right-0 h-0.5 bg-border" />
            )}
            {node.children.map((child) => (
              <div key={child.id} className="relative flex flex-col items-center">
                <div className="absolute top-0 left-1/2 w-0.5 h-4 bg-border -translate-x-1/2" />
                <div className="pt-4">
                  <MindMapViz node={child} depth={depth + 1} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MindMapPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [selected, setSelected] = useState<MindMap | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [topic, setTopic] = useState("");
  const [mapTitle, setMapTitle] = useState("");

  const { data: maps = [], isLoading } = useQuery<MindMap[]>({
    queryKey: ["/api/mindmaps"],
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/mindmaps/generate", { topic, title: mapTitle || `${topic} Mind Map` });
      return res.json();
    },
    onSuccess: (map) => {
      queryClient.invalidateQueries({ queryKey: ["/api/mindmaps"] });
      setSelected(map);
      setShowCreate(false);
      setTopic("");
      setMapTitle("");
      toast({ title: "Mind map generated!" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => { await apiRequest("DELETE", `/api/mindmaps/${id}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mindmaps"] });
      if (selected) setSelected(null);
    },
  });

  const mapData = selected?.mapData as MapNode | null;

  return (
    <AppLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left: List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-foreground">Mind Maps</h1>
              <Button size="sm" onClick={() => setShowCreate(true)} data-testid="button-create-mindmap">
                <Plus className="w-4 h-4 mr-1" />New
              </Button>
            </div>
            {isLoading ? (
              <div className="space-y-2">{[1, 2].map((i) => <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />)}</div>
            ) : maps.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground text-sm">
                <Network className="w-8 h-8 mx-auto mb-2" />No maps yet
              </div>
            ) : (
              <div className="space-y-2">
                {maps.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      "group flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all",
                      selected?.id === m.id ? "border-primary bg-primary/5" : "border-card-border bg-card hover:border-primary/40"
                    )}
                    onClick={() => setSelected(m)}
                    data-testid={`card-mindmap-${m.id}`}
                  >
                    <Network className="w-4 h-4 text-primary flex-shrink-0" />
                    <p className="text-sm font-medium text-foreground truncate flex-1">{m.title}</p>
                    <button onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(m.id); }} className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/10 hover:text-destructive">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Map View */}
          <div className="lg:col-span-3 min-h-96 rounded-xl border border-card-border bg-card overflow-auto scrollbar-thin p-8">
            {mapData ? (
              <div className="flex justify-center">
                <MindMapViz node={mapData} />
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center">
                <div className="text-center">
                  <Network className="w-16 h-16 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground font-medium">Select or create a mind map</p>
                  <p className="text-xs text-muted-foreground mt-1">Generate visual concept maps with AI</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>Generate Mind Map</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Map title (optional)" value={mapTitle} onChange={(e) => setMapTitle(e.target.value)} data-testid="input-mindmap-title" />
            <Textarea placeholder="Topic or concept to map..." value={topic} onChange={(e) => setTopic(e.target.value)} rows={4} data-testid="input-mindmap-topic" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={() => generateMutation.mutate()} disabled={!topic || generateMutation.isPending || (user?.plan !== "ultra" && (user?.coins ?? 0) < COIN_COSTS.mindmapGenerate)} data-testid="button-generate-mindmap">
              <Sparkles className="w-4 h-4 mr-1" />
              {generateMutation.isPending ? "Generating..." : <><span>Generate</span><Badge variant="secondary" className="ml-2 text-xs">{COIN_COSTS.mindmapGenerate} coins</Badge></>}
            </Button>
            {user && user.plan !== "ultra" && (user.coins ?? 0) < COIN_COSTS.mindmapGenerate && (
              <p className="text-xs text-destructive text-center mt-1">Not enough coins. You have {user.coins ?? 0} coins.</p>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
