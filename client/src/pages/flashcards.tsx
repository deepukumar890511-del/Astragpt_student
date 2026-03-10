import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useUser } from "@/hooks/use-user";
import type { Flashcard } from "@shared/schema";
import { COIN_COSTS } from "@shared/schema";
import { Plus, FlipHorizontal, Sparkles, ChevronLeft, ChevronRight, Trash2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

interface CardData { front: string; back: string; }

function FlashCard({ card, index, total }: { card: CardData; index: number; total: number }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">{index + 1} of {total}</p>
      <div
        className="w-full max-w-lg aspect-[3/2] cursor-pointer"
        style={{ perspective: "1000px" }}
        onClick={() => setFlipped(!flipped)}
        data-testid="flashcard-flip"
      >
        <div className={cn("relative w-full h-full transition-transform duration-500", flipped ? "[transform:rotateY(180deg)]"  : "")} style={{ transformStyle: "preserve-3d" }}>
          {/* Front */}
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 rounded-2xl bg-card border-2 border-primary/20 shadow-lg" style={{ backfaceVisibility: "hidden" }}>
            <Badge variant="secondary" className="mb-4 text-xs">Question</Badge>
            <p className="text-xl font-semibold text-foreground text-center">{card.front}</p>
            <p className="text-xs text-muted-foreground mt-4">Click to flip</p>
          </div>
          {/* Back */}
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 rounded-2xl bg-primary text-primary-foreground shadow-lg [transform:rotateY(180deg)]" style={{ backfaceVisibility: "hidden" }}>
            <Badge className="mb-4 text-xs bg-primary-foreground/20 text-primary-foreground border-0">Answer</Badge>
            <p className="text-xl font-semibold text-center">{card.back}</p>
          </div>
        </div>
      </div>
      <button onClick={() => setFlipped(!flipped)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <RotateCcw className="w-3.5 h-3.5" />
        {flipped ? "Show question" : "Show answer"}
      </button>
    </div>
  );
}

export default function FlashcardsPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [selected, setSelected] = useState<Flashcard | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [createMode, setCreateMode] = useState<"ai" | "manual">("ai");
  const [topic, setTopic] = useState("");
  const [manualFront, setManualFront] = useState("");
  const [manualBack, setManualBack] = useState("");
  const [deckTitle, setDeckTitle] = useState("");

  const { data: decks = [], isLoading } = useQuery<Flashcard[]>({
    queryKey: ["/api/flashcards"],
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/flashcards/generate", { topic, title: deckTitle || `${topic} Cards` });
      return res.json();
    },
    onSuccess: (deck) => {
      queryClient.invalidateQueries({ queryKey: ["/api/flashcards"] });
      setSelected(deck);
      setCardIndex(0);
      setShowCreate(false);
      setTopic("");
      setDeckTitle("");
      toast({ title: "Flashcards generated!" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => { await apiRequest("DELETE", `/api/flashcards/${id}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/flashcards"] });
      if (selected) setSelected(null);
      toast({ title: "Deck deleted" });
    },
  });

  const cards: CardData[] = (selected?.cards as any) || [];

  return (
    <AppLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Deck List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-foreground">Flashcards</h1>
              <Button size="sm" onClick={() => setShowCreate(true)} data-testid="button-create-deck">
                <Plus className="w-4 h-4 mr-1" />New Deck
              </Button>
            </div>

            {isLoading ? (
              <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-20 rounded-lg bg-muted animate-pulse" />)}</div>
            ) : decks.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground text-sm">
                <FlipHorizontal className="w-8 h-8 mx-auto mb-2" />No decks yet
              </div>
            ) : (
              <div className="space-y-2">
                {decks.map((deck) => (
                  <div
                    key={deck.id}
                    className={cn(
                      "group flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all",
                      selected?.id === deck.id ? "border-primary bg-primary/5" : "border-card-border bg-card hover:border-primary/40"
                    )}
                    onClick={() => { setSelected(deck); setCardIndex(0); }}
                    data-testid={`card-deck-${deck.id}`}
                  >
                    <FlipHorizontal className="w-4 h-4 text-primary flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{deck.title}</p>
                      <p className="text-xs text-muted-foreground">{((deck.cards as any[]) || []).length} cards</p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(deck.id); }}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Study Area */}
          <div className="lg:col-span-2">
            {selected && cards.length > 0 ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-foreground">{selected.title}</h2>
                  <Badge variant="secondary">{cards.length} cards</Badge>
                </div>
                <FlashCard card={cards[cardIndex]} index={cardIndex} total={cards.length} />
                <div className="flex items-center justify-center gap-4">
                  <Button variant="outline" size="sm" onClick={() => setCardIndex((i) => Math.max(0, i - 1))} disabled={cardIndex === 0} data-testid="button-prev-card">
                    <ChevronLeft className="w-4 h-4" />Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">{cardIndex + 1} / {cards.length}</span>
                  <Button variant="outline" size="sm" onClick={() => setCardIndex((i) => Math.min(cards.length - 1, i + 1))} disabled={cardIndex === cards.length - 1} data-testid="button-next-card">
                    Next<ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-64 flex items-center justify-center rounded-xl border-2 border-dashed border-border">
                <div className="text-center">
                  <FlipHorizontal className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground font-medium">Select a deck to study</p>
                  <p className="text-xs text-muted-foreground mt-1">Or create a new deck with AI</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Deck Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Flashcard Deck</DialogTitle>
          </DialogHeader>
          <div className="flex gap-2 mb-4">
            {["ai", "manual"].map((m) => (
              <Button key={m} size="sm" variant={createMode === m ? "default" : "outline"} onClick={() => setCreateMode(m as any)}>
                {m === "ai" ? <><Sparkles className="w-3.5 h-3.5 mr-1" />AI Generate</> : "Manual"}
              </Button>
            ))}
          </div>
          {createMode === "ai" ? (
            <div className="space-y-3">
              <Input placeholder="Deck title (optional)" value={deckTitle} onChange={(e) => setDeckTitle(e.target.value)} data-testid="input-deck-title" />
              <Textarea placeholder="Topic or paste content to generate flashcards from..." value={topic} onChange={(e) => setTopic(e.target.value)} rows={4} data-testid="input-deck-topic" />
            </div>
          ) : (
            <div className="space-y-3">
              <Input placeholder="Deck title" value={deckTitle} onChange={(e) => setDeckTitle(e.target.value)} />
              <Input placeholder="Front (question)" value={manualFront} onChange={(e) => setManualFront(e.target.value)} />
              <Textarea placeholder="Back (answer)" value={manualBack} onChange={(e) => setManualBack(e.target.value)} rows={3} />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button
              onClick={() => generateMutation.mutate()}
              disabled={!topic || generateMutation.isPending || (user?.plan !== "ultra" && (user?.coins ?? 0) < COIN_COSTS.flashcardGenerate)}
              data-testid="button-generate-flashcards"
            >
              <Sparkles className="w-4 h-4 mr-1" />
              {generateMutation.isPending ? "Generating..." : <><span>Generate</span><Badge variant="secondary" className="ml-2 text-xs">{COIN_COSTS.flashcardGenerate} coins</Badge></>}
            </Button>
            {user && user.plan !== "ultra" && (user.coins ?? 0) < COIN_COSTS.flashcardGenerate && (
              <p className="text-xs text-destructive text-center mt-1">Not enough coins. You have {user.coins ?? 0} coins.</p>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
