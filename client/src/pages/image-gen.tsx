import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useUser } from "@/hooks/use-user";
import { Sparkles, Download, Image as ImageIcon, Coins, RefreshCw } from "lucide-react";
import { COIN_COSTS } from "@shared/schema";

const STYLES = [
  { value: "Realistic", label: "Realistic" },
  { value: "Cartoon", label: "Cartoon" },
  { value: "Anime", label: "Anime" },
  { value: "Digital Art", label: "Digital Art" },
  { value: "Oil Painting", label: "Oil Painting" },
  { value: "Watercolor", label: "Watercolor" },
  { value: "Sketch", label: "Sketch" },
  { value: "3D Render", label: "3D Render" },
  { value: "Cyberpunk", label: "Cyberpunk" },
  { value: "Fantasy", label: "Fantasy" },
];

const SIZES = ["256x256", "512x512", "1024x1024"];

export default function ImageGenPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("Realistic");
  const [size, setSize] = useState("512x512");
  const [images, setImages] = useState<string[]>([]);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 99999));

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/tools/image", { prompt: `${prompt}, ${style} style`, size });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.url) {
        setImages((prev) => [data.url, ...prev].slice(0, 6));
        setSeed(Math.floor(Math.random() * 99999));
        queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      } else if (data.message) {
        toast({ title: data.message, variant: "destructive" });
      }
    },
    onError: () => toast({ title: "Generation failed", variant: "destructive" }),
  });

  return (
    <AppLayout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-primary" />AI Image Generator
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">Create stunning AI-generated visuals — free for all users</p>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-amber-500 font-medium bg-amber-500/10 rounded-full px-3 py-1.5 flex-shrink-0">
            <Coins className="w-4 h-4" />
            <span>{COIN_COSTS.imageGenerate} coins per image</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input */}
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Image Description</label>
              <Textarea
                placeholder="Describe the image you want to generate... e.g. 'A futuristic city at night with neon lights'"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={5}
                data-testid="input-image-prompt"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Style</label>
                <Select value={style} onValueChange={setStyle}>
                  <SelectTrigger data-testid="select-image-style">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STYLES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Size</label>
                <Select value={size} onValueChange={setSize}>
                  <SelectTrigger data-testid="select-image-size">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SIZES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              className="w-full"
              onClick={() => generateMutation.mutate()}
              disabled={!prompt.trim() || generateMutation.isPending || (user?.coins ?? 0) < COIN_COSTS.imageGenerate}
              data-testid="button-generate-image"
            >
              {generateMutation.isPending ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />Generate Image
                  <Badge variant="secondary" className="ml-2 text-xs">{COIN_COSTS.imageGenerate} coins</Badge>
                </>
              )}
            </Button>

            {(user?.coins ?? 0) < COIN_COSTS.imageGenerate && (
              <p className="text-xs text-destructive text-center">Not enough coins. Upgrade your plan for more coins.</p>
            )}
          </div>

          {/* Output */}
          <div>
            {generateMutation.isPending ? (
              <div className="aspect-square rounded-xl bg-muted animate-pulse flex items-center justify-center">
                <div className="text-center">
                  <Sparkles className="w-8 h-8 text-muted-foreground mx-auto mb-2 animate-pulse" />
                  <p className="text-sm text-muted-foreground">Generating your image...</p>
                  <p className="text-xs text-muted-foreground mt-1 opacity-70">This may take a few seconds</p>
                </div>
              </div>
            ) : images.length > 0 ? (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden bg-muted aspect-square">
                  <img
                    src={images[0]}
                    alt="Generated"
                    className="w-full h-full object-cover"
                    data-testid="img-generated"
                    onError={(e) => {
                      const t = e.currentTarget;
                      if (!t.dataset.retried) {
                        t.dataset.retried = "1";
                        setTimeout(() => { t.src = t.src + "&r=" + Date.now(); }, 2000);
                      }
                    }}
                  />
                  <a
                    href={images[0]}
                    download="astragpt-image.png"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute bottom-3 right-3 p-2 rounded-lg bg-black/60 hover:bg-black/80 transition-colors"
                  >
                    <Download className="w-4 h-4 text-white" />
                  </a>
                </div>
                {images.length > 1 && (
                  <div className="grid grid-cols-3 gap-2">
                    {images.slice(1).map((url, i) => (
                      <img
                        key={i}
                        src={url}
                        alt=""
                        className="rounded-lg aspect-square object-cover cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => setImages([url, ...images.filter((u) => u !== url)])}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="aspect-square rounded-xl border-2 border-dashed border-border flex items-center justify-center">
                <div className="text-center px-4">
                  <ImageIcon className="w-16 h-16 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground font-medium">Your image will appear here</p>
                  <p className="text-xs text-muted-foreground mt-1 opacity-70">Powered by Pollinations AI — free & fast</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
