import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useUser } from "@/hooks/use-user";
import { useMutation } from "@tanstack/react-query";
import { Youtube, ImageIcon, Sparkles, Download, Coins, ArrowRight, Wand2 } from "lucide-react";
import { COIN_COSTS } from "@shared/schema";
import { cn } from "@/lib/utils";

const THUMBNAIL_STYLES = [
  "Eye-catching YouTube thumbnail",
  "Minimalist clean design",
  "Bold text overlay style",
  "Dark dramatic style",
  "Colorful vibrant style",
  "Professional news style",
  "Gaming thumbnail style",
  "Tutorial step-by-step style",
];

function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

export default function ThumbnailPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [style, setStyle] = useState(THUMBNAIL_STYLES[0]);
  const [originalThumb, setOriginalThumb] = useState<string | null>(null);
  const [generatedThumb, setGeneratedThumb] = useState<string | null>(null);
  const [videoId, setVideoId] = useState<string | null>(null);

  function handleUrlChange(url: string) {
    setYoutubeUrl(url);
    const id = extractVideoId(url);
    setVideoId(id);
    if (id) {
      setOriginalThumb(`https://img.youtube.com/vi/${id}/maxresdefault.jpg`);
    } else {
      setOriginalThumb(null);
    }
  }

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/tools/thumbnail", {
        youtubeUrl,
        customPrompt,
        style,
        videoId,
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.url) {
        setGeneratedThumb(data.url);
        queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
        toast({ title: "Thumbnail generated!" });
      } else {
        toast({ title: data.message || "Failed to generate", variant: "destructive" });
      }
    },
    onError: () => toast({ title: "Generation failed", variant: "destructive" }),
  });

  const canGenerate = (videoId || customPrompt.trim()) && (user?.coins ?? 0) >= COIN_COSTS.thumbnailGenerate;

  return (
    <AppLayout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Youtube className="w-6 h-6 text-red-500" />YouTube Thumbnail Generator
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Paste a YouTube URL and AI will generate a similar eye-catching thumbnail
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-amber-500 font-medium bg-amber-500/10 rounded-full px-3 py-1.5">
            <Coins className="w-4 h-4" />
            <span>{COIN_COSTS.thumbnailGenerate} coins per thumbnail</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input */}
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">YouTube Video URL</label>
              <div className="relative">
                <Youtube className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-red-500" />
                <Input
                  placeholder="https://youtube.com/watch?v=..."
                  value={youtubeUrl}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  className="pl-9"
                  data-testid="input-youtube-url"
                />
              </div>
              {videoId && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                  Video ID detected: {videoId}
                </p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">
                Custom Prompt <span className="text-muted-foreground font-normal">(optional — override auto-generation)</span>
              </label>
              <Textarea
                placeholder="Describe your thumbnail... e.g. 'Epic thumbnail with bold title text, glowing effects, dark background'"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                rows={3}
                data-testid="input-thumbnail-prompt"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Thumbnail Style</label>
              <Select value={style} onValueChange={setStyle}>
                <SelectTrigger data-testid="select-thumbnail-style">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {THUMBNAIL_STYLES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <Button
              className="w-full"
              onClick={() => generateMutation.mutate()}
              disabled={!canGenerate || generateMutation.isPending}
              data-testid="button-generate-thumbnail"
            >
              {generateMutation.isPending ? (
                <><Sparkles className="w-4 h-4 mr-2 animate-pulse" />Generating...</>
              ) : (
                <><Wand2 className="w-4 h-4 mr-2" />Generate AI Thumbnail
                  <Badge variant="secondary" className="ml-2 text-xs">{COIN_COSTS.thumbnailGenerate} coins</Badge>
                </>
              )}
            </Button>

            {(user?.coins ?? 0) < COIN_COSTS.thumbnailGenerate && (
              <p className="text-xs text-destructive text-center">Not enough coins. You have {user?.coins ?? 0} coins.</p>
            )}
          </div>

          {/* Preview */}
          <div className="space-y-4">
            {/* Original thumbnail from YouTube */}
            {originalThumb && (
              <div>
                <p className="text-sm font-medium text-foreground mb-2">Original YouTube Thumbnail</p>
                <div className="relative rounded-xl overflow-hidden bg-muted aspect-video">
                  <img
                    src={originalThumb}
                    alt="Original YouTube thumbnail"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
                    }}
                  />
                </div>
              </div>
            )}

            {/* AI arrow */}
            {originalThumb && (
              <div className="flex items-center justify-center">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>AI generates similar style</span>
                  <ArrowRight className="w-4 h-4 text-primary" />
                </div>
              </div>
            )}

            {/* Generated thumbnail */}
            <div>
              <p className="text-sm font-medium text-foreground mb-2">AI Generated Thumbnail</p>
              {generateMutation.isPending ? (
                <div className="aspect-video rounded-xl bg-muted animate-pulse flex items-center justify-center">
                  <div className="text-center">
                    <Sparkles className="w-8 h-8 text-muted-foreground mx-auto mb-2 animate-pulse" />
                    <p className="text-sm text-muted-foreground">Creating thumbnail...</p>
                  </div>
                </div>
              ) : generatedThumb ? (
                <div className="relative rounded-xl overflow-hidden bg-muted aspect-video">
                  <img
                    src={generatedThumb}
                    alt="AI generated thumbnail"
                    className="w-full h-full object-cover"
                    data-testid="img-generated-thumbnail"
                  />
                  <a
                    href={generatedThumb}
                    download="astragpt-thumbnail.png"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute bottom-3 right-3 p-2 rounded-lg bg-black/60 hover:bg-black/80 transition-colors"
                  >
                    <Download className="w-4 h-4 text-white" />
                  </a>
                </div>
              ) : (
                <div className={cn(
                  "aspect-video rounded-xl border-2 border-dashed border-border flex items-center justify-center",
                  !originalThumb && "min-h-[200px]"
                )}>
                  <div className="text-center px-4">
                    <ImageIcon className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">AI thumbnail will appear here</p>
                    <p className="text-xs text-muted-foreground mt-1 opacity-70">Paste a YouTube URL above to get started</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
