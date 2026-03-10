import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useUser } from "@/hooks/use-user";
import {
  Sparkles, Download, Image as ImageIcon, Coins, RefreshCw,
  Globe, Lock, Eye, Wand2, User, Ruler,
} from "lucide-react";
import { COIN_COSTS } from "@shared/schema";
import { cn } from "@/lib/utils";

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

const SIZE_PRESETS = [
  { label: "YouTube Banner", width: 2560, height: 1440, tag: "2560x1440" },
  { label: "YouTube Thumbnail", width: 1280, height: 720, tag: "1280x720" },
  { label: "Facebook Cover", width: 820, height: 312, tag: "820x312" },
  { label: "Instagram Post", width: 1080, height: 1080, tag: "1080x1080" },
  { label: "Instagram Story", width: 1080, height: 1920, tag: "1080x1920" },
  { label: "Instagram Profile", width: 320, height: 320, tag: "320x320" },
  { label: "Square (512)", width: 512, height: 512, tag: "512x512" },
  { label: "Square (1024)", width: 1024, height: 1024, tag: "1024x1024" },
  { label: "Custom", width: 0, height: 0, tag: "custom" },
];

const STAGE_MESSAGES = [
  { max: 15, text: "Analyzing your prompt..." },
  { max: 30, text: "Preparing AI model..." },
  { max: 50, text: "Generating image pixels..." },
  { max: 70, text: "Rendering details..." },
  { max: 85, text: "Enhancing quality..." },
  { max: 95, text: "Almost ready..." },
  { max: 100, text: "Finalizing..." },
];

function getStageMessage(p: number) {
  for (const s of STAGE_MESSAGES) {
    if (p <= s.max) return s.text;
  }
  return "Finalizing...";
}

export default function ImageGenPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("Realistic");
  const [selectedPreset, setSelectedPreset] = useState("Square (512)");
  const [customW, setCustomW] = useState("512");
  const [customH, setCustomH] = useState("512");
  const [visibility, setVisibility] = useState<"private" | "public">("private");
  const [images, setImages] = useState<{ url: string; id?: number }[]>([]);
  const [activeTab, setActiveTab] = useState("generate");
  const [progress, setProgress] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [imageRevealed, setImageRevealed] = useState(false);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pendingResultRef = useRef<{ url: string; id?: number } | null>(null);
  const apiDoneRef = useRef(false);

  const preset = SIZE_PRESETS.find((p) => p.label === selectedPreset) || SIZE_PRESETS[6];
  const isCustom = preset.tag === "custom";
  const finalW = isCustom ? parseInt(customW) || 512 : preset.width;
  const finalH = isCustom ? parseInt(customH) || 512 : preset.height;

  const { data: exploreImages = [] } = useQuery<any[]>({
    queryKey: ["/api/tools/image/explore"],
    enabled: activeTab === "explore",
  });

  const { data: myImages = [] } = useQuery<any[]>({
    queryKey: ["/api/tools/image/my"],
    enabled: activeTab === "my" && !!user,
  });

  const revealImage = useCallback((result: { url: string; id?: number }) => {
    setImageRevealed(false);
    setImages((prev) => [result, ...prev].slice(0, 8));
    queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    queryClient.invalidateQueries({ queryKey: ["/api/tools/image/explore"] });
    queryClient.invalidateQueries({ queryKey: ["/api/tools/image/my"] });
    setTimeout(() => {
      setIsGenerating(false);
      setProgress(0);
      setImageRevealed(true);
      toast({ title: "Image generated successfully!" });
    }, 400);
  }, [toast]);

  function startProgress() {
    setProgress(0);
    setIsGenerating(true);
    setImageRevealed(false);
    apiDoneRef.current = false;
    pendingResultRef.current = null;
    let current = 0;
    progressRef.current = setInterval(() => {
      current += 1;
      const apiDone = apiDoneRef.current;
      if (apiDone && current >= 95) {
        if (progressRef.current) clearInterval(progressRef.current);
        setProgress(100);
        if (pendingResultRef.current) {
          revealImage(pendingResultRef.current);
          pendingResultRef.current = null;
        }
        return;
      }
      if (!apiDone) {
        if (current <= 50) setProgress(current);
        else if (current <= 80 && current % 2 === 0) setProgress(current);
        else if (current <= 90 && current % 3 === 0) setProgress(current);
        if (current > 90) current = 90;
      } else {
        if (current < 95) {
          current = Math.min(current + 2, 95);
          setProgress(current);
        }
      }
    }, 200);
  }

  function onApiSuccess(data: { url: string; id?: number }) {
    apiDoneRef.current = true;
    pendingResultRef.current = data;
  }

  function stopProgress() {
    if (progressRef.current) clearInterval(progressRef.current);
    setIsGenerating(false);
    setProgress(0);
    pendingResultRef.current = null;
    apiDoneRef.current = false;
  }

  useEffect(() => {
    return () => { if (progressRef.current) clearInterval(progressRef.current); };
  }, []);

  const generateMutation = useMutation({
    mutationFn: async () => {
      startProgress();
      const fullPrompt = `${prompt}, ${style} style`;
      const size = `${finalW}x${finalH}`;
      const res = await apiRequest("POST", "/api/tools/image", {
        prompt: fullPrompt,
        size,
        style,
        visibility,
        sizeLabel: isCustom ? `Custom ${size}` : preset.label,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Generation failed");
      return data;
    },
    onSuccess: (data) => {
      if (data.url) {
        onApiSuccess({ url: data.url, id: data.id });
      } else {
        stopProgress();
        toast({ title: "Image generation failed — no image returned", variant: "destructive" });
      }
    },
    onError: (e: any) => {
      stopProgress();
      toast({ title: e.message || "Generation failed", variant: "destructive" });
    },
  });

  return (
    <AppLayout>
      <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2" data-testid="text-page-title">
              <Sparkles className="w-6 h-6 text-primary" />AI Image Generator
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">Create stunning AI visuals in any size</p>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-amber-400 font-medium bg-amber-500/10 rounded-full px-3 py-1.5 flex-shrink-0">
            <Coins className="w-4 h-4" />
            <span>{COIN_COSTS.imageGenerate} coins per image</span>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="generate" data-testid="tab-generate"><Wand2 className="w-3.5 h-3.5 mr-1.5" />Generate</TabsTrigger>
            <TabsTrigger value="explore" data-testid="tab-explore"><Globe className="w-3.5 h-3.5 mr-1.5" />Explore</TabsTrigger>
            {user && <TabsTrigger value="my" data-testid="tab-my"><User className="w-3.5 h-3.5 mr-1.5" />My Images</TabsTrigger>}
          </TabsList>

          <TabsContent value="generate" className="mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Image Description</label>
                  <Textarea
                    placeholder="Describe the image you want... e.g. 'A futuristic city at night with neon lights'"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    rows={4}
                    data-testid="input-image-prompt"
                    disabled={isGenerating}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Style</label>
                  <Select value={style} onValueChange={setStyle} disabled={isGenerating}>
                    <SelectTrigger data-testid="select-image-style">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STYLES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                    <Ruler className="w-4 h-4" />Image Size
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {SIZE_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        onClick={() => setSelectedPreset(p.label)}
                        disabled={isGenerating}
                        className={cn(
                          "flex flex-col items-center px-2 py-2 rounded-lg text-xs font-medium border transition-all text-center",
                          selectedPreset === p.label
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-card text-foreground border-border hover:border-primary/50"
                        )}
                        data-testid={`size-preset-${p.label.toLowerCase().replace(/\s+/g, "-")}`}
                      >
                        <span className="font-semibold">{p.label}</span>
                        {p.tag !== "custom" && <span className="text-[10px] opacity-70">{p.tag}</span>}
                      </button>
                    ))}
                  </div>
                  {isCustom && (
                    <div className="flex items-center gap-2 mt-2">
                      <Input
                        type="number"
                        placeholder="Width"
                        value={customW}
                        onChange={(e) => setCustomW(e.target.value)}
                        className="w-24 text-sm"
                        min={64}
                        max={4096}
                        data-testid="input-custom-width"
                        disabled={isGenerating}
                      />
                      <span className="text-muted-foreground text-sm">x</span>
                      <Input
                        type="number"
                        placeholder="Height"
                        value={customH}
                        onChange={(e) => setCustomH(e.target.value)}
                        className="w-24 text-sm"
                        min={64}
                        max={4096}
                        data-testid="input-custom-height"
                        disabled={isGenerating}
                      />
                      <span className="text-xs text-muted-foreground">px</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-card border border-card-border">
                  <div className="flex items-center gap-2">
                    {visibility === "public" ? (
                      <Globe className="w-4 h-4 text-primary" />
                    ) : (
                      <Lock className="w-4 h-4 text-muted-foreground" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {visibility === "public" ? "Public" : "Private"}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {visibility === "public"
                          ? "Visible in Explore gallery for everyone"
                          : "Only you can see this image"}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={visibility === "public"}
                    onCheckedChange={(c) => setVisibility(c ? "public" : "private")}
                    data-testid="switch-visibility"
                    disabled={isGenerating}
                  />
                </div>

                {isGenerating ? (
                  <div className="space-y-3 p-4 rounded-xl bg-card border border-card-border" data-testid="progress-container">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        <span className="text-sm font-medium text-foreground">
                          {getStageMessage(progress)}
                        </span>
                      </div>
                      <span className="text-2xl font-bold text-primary tabular-nums" data-testid="progress-counter">{progress}%</span>
                    </div>
                    <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-primary to-emerald-400 rounded-full transition-all duration-300 ease-out" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                ) : (
                  <Button
                    className="w-full"
                    onClick={() => generateMutation.mutate()}
                    disabled={!prompt.trim() || (user?.plan !== "ultra" && (user?.coins ?? 0) < COIN_COSTS.imageGenerate)}
                    data-testid="button-generate-image"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />Generate Image
                    <Badge variant="secondary" className="ml-2 text-xs">{COIN_COSTS.imageGenerate} coins</Badge>
                  </Button>
                )}

                {user && user.plan !== "ultra" && (user.coins ?? 0) < COIN_COSTS.imageGenerate && (
                  <p className="text-xs text-destructive text-center">Not enough coins. You need {COIN_COSTS.imageGenerate} coins.</p>
                )}
              </div>

              <div>
                {isGenerating ? (
                  <div
                    className="relative rounded-xl overflow-hidden bg-muted max-h-[500px]"
                    style={{ aspectRatio: `${finalW}/${finalH}` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-shimmer" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                      <div className="relative">
                        <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                          <Sparkles className="w-8 h-8 text-primary animate-pulse" />
                        </div>
                        <div className="absolute -inset-2 rounded-2xl border border-primary/30 animate-ping opacity-20" />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-medium text-foreground mb-1">{getStageMessage(progress)}</p>
                        <p className="text-3xl font-bold text-primary tabular-nums">{progress}%</p>
                      </div>
                      <div className="w-48 h-1.5 bg-muted-foreground/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-primary via-emerald-400 to-primary rounded-full transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-muted to-transparent" />
                  </div>
                ) : images.length > 0 ? (
                  <div className="space-y-3">
                    <div
                      className={cn(
                        "relative rounded-xl overflow-hidden bg-muted transition-all duration-700",
                        imageRevealed ? "opacity-100 scale-100" : "opacity-0 scale-95"
                      )}
                      style={{ aspectRatio: `${finalW}/${finalH}`, maxHeight: "500px" }}
                    >
                      <img
                        src={images[0].url}
                        alt="Generated"
                        className={cn(
                          "w-full h-full object-cover transition-all duration-1000",
                          imageRevealed ? "blur-0 scale-100" : "blur-xl scale-110"
                        )}
                        data-testid="img-generated"
                        onLoad={() => setImageRevealed(true)}
                        onError={(e) => {
                          const t = e.currentTarget;
                          if (!t.dataset.retried) {
                            t.dataset.retried = "1";
                            setTimeout(() => { t.src = t.src + "&r=" + Date.now(); }, 2000);
                          }
                        }}
                      />
                      <div className={cn(
                        "absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent transition-opacity duration-500",
                        imageRevealed ? "opacity-100" : "opacity-0"
                      )} />
                      <a
                        href={images[0].url}
                        download="astragpt-image.png"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          "absolute bottom-3 right-3 p-2 rounded-lg bg-black/60 hover:bg-black/80 transition-all",
                          imageRevealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
                        )}
                        data-testid="button-download-image"
                      >
                        <Download className="w-4 h-4 text-white" />
                      </a>
                      <div className={cn(
                        "absolute top-3 left-3 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/50 text-white text-xs transition-all",
                        imageRevealed ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"
                      )}>
                        {visibility === "public" ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        {visibility === "public" ? "Public" : "Private"}
                      </div>
                    </div>
                    {images.length > 1 && (
                      <div className="grid grid-cols-4 gap-2">
                        {images.slice(1).map((img, i) => (
                          <img
                            key={i}
                            src={img.url}
                            alt=""
                            className="rounded-lg aspect-square object-cover cursor-pointer hover:opacity-80 transition-opacity border border-border"
                            onClick={() => {
                              setImageRevealed(false);
                              setImages([img, ...images.filter((u) => u !== img)]);
                              setTimeout(() => setImageRevealed(true), 100);
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="aspect-square rounded-xl border-2 border-dashed border-border flex items-center justify-center max-h-[500px]">
                    <div className="text-center px-4">
                      <ImageIcon className="w-16 h-16 text-muted-foreground mx-auto mb-3 opacity-40" />
                      <p className="text-muted-foreground font-medium">Your image will appear here</p>
                      <p className="text-xs text-muted-foreground mt-1 opacity-70">Powered by Pollinations AI</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="explore" className="mt-4">
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <Eye className="w-5 h-5 text-primary" />Explore Public Images
              </h2>
              <p className="text-sm text-muted-foreground">Discover images created by the community</p>
            </div>
            {exploreImages.length === 0 ? (
              <div className="text-center py-16">
                <Globe className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-40" />
                <p className="text-muted-foreground font-medium">No public images yet</p>
                <p className="text-xs text-muted-foreground mt-1">Be the first to share! Toggle "Public" when generating.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {exploreImages.map((img: any) => (
                  <Card key={img.id} className="border-card-border overflow-hidden group hover:shadow-lg hover:shadow-primary/5 transition-all" data-testid={`explore-image-${img.id}`}>
                    <div className="aspect-square overflow-hidden bg-muted">
                      <img
                        src={img.imageUrl}
                        alt={img.prompt}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    </div>
                    <CardContent className="p-3 space-y-1.5">
                      <p className="text-xs text-foreground font-medium line-clamp-2">{img.prompt}</p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <User className="w-3 h-3" />
                          {img.userName || "Anonymous"}
                        </div>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{img.sizeLabel}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {user && (
            <TabsContent value="my" className="mt-4">
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-primary" />My Generated Images
                </h2>
                <p className="text-sm text-muted-foreground">All your generated images in one place</p>
              </div>
              {myImages.length === 0 ? (
                <div className="text-center py-16">
                  <ImageIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-40" />
                  <p className="text-muted-foreground font-medium">No images yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Generate your first image above!</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {myImages.map((img: any) => (
                    <Card key={img.id} className="border-card-border overflow-hidden group hover:shadow-lg hover:shadow-primary/5 transition-all" data-testid={`my-image-${img.id}`}>
                      <div className="aspect-square overflow-hidden bg-muted relative">
                        <img
                          src={img.imageUrl}
                          alt={img.prompt}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                        <div className="absolute top-2 right-2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/50 text-white text-[10px]">
                          {img.visibility === "public" ? <Globe className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                          {img.visibility === "public" ? "Public" : "Private"}
                        </div>
                      </div>
                      <CardContent className="p-3 space-y-1.5">
                        <p className="text-xs text-foreground font-medium line-clamp-2">{img.prompt}</p>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-muted-foreground">{img.style}</span>
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{img.sizeLabel}</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          )}
        </Tabs>
      </div>
    </AppLayout>
  );
}
