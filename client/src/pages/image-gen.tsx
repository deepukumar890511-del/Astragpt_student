import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useUser } from "@/hooks/use-user";
import { Link } from "wouter";
import { Sparkles, Download, Image as ImageIcon, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

const STYLES = ["Realistic", "Cartoon", "Anime", "Digital Art", "Oil Painting", "Watercolor", "Sketch", "3D Render"];
const SIZES = ["256x256", "512x512", "1024x1024"];

export default function ImageGenPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("Realistic");
  const [size, setSize] = useState("512x512");
  const [images, setImages] = useState<string[]>([]);

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/tools/image", { prompt: `${prompt}, ${style} style`, size });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.url || data.imageUrl) {
        setImages((prev) => [data.url || data.imageUrl, ...prev].slice(0, 6));
      } else {
        toast({ title: "Image generated (demo mode - no real image URL)" });
      }
    },
    onError: () => toast({ title: "Generation failed", variant: "destructive" }),
  });

  const needsUpgrade = user?.plan === "free" || user?.plan === "basic";

  return (
    <AppLayout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />AI Image Generator
          </h1>
          <p className="text-sm text-muted-foreground">Create stunning visuals with AI</p>
        </div>

        {needsUpgrade ? (
          <Card className="border-card-border">
            <CardContent className="p-8 text-center space-y-4">
              <Lock className="w-12 h-12 text-muted-foreground mx-auto" />
              <div>
                <p className="text-lg font-semibold text-foreground">Premium Feature</p>
                <p className="text-sm text-muted-foreground">AI Image Generator requires a Premium or Ultra plan</p>
              </div>
              <Button asChild><Link href="/pricing"><a>Upgrade to Premium</a></Link></Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Input */}
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Image Description</label>
                <Textarea
                  placeholder="Describe the image you want to generate..."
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
                      {STYLES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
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
                disabled={!prompt || generateMutation.isPending}
                data-testid="button-generate-image"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {generateMutation.isPending ? "Generating..." : "Generate Image"}
              </Button>
            </div>

            {/* Output */}
            <div>
              {generateMutation.isPending ? (
                <div className="aspect-square rounded-xl bg-muted animate-pulse flex items-center justify-center">
                  <div className="text-center">
                    <Sparkles className="w-8 h-8 text-muted-foreground mx-auto mb-2 animate-pulse" />
                    <p className="text-sm text-muted-foreground">Generating image...</p>
                  </div>
                </div>
              ) : images.length > 0 ? (
                <div className="space-y-3">
                  <div className="relative rounded-xl overflow-hidden bg-muted aspect-square">
                    <img src={images[0]} alt="Generated" className="w-full h-full object-cover" data-testid="img-generated" />
                    <a
                      href={images[0]}
                      download="astragpt-image.png"
                      className="absolute bottom-3 right-3 p-2 rounded-lg bg-black/60 hover:bg-black/80 transition-colors"
                    >
                      <Download className="w-4 h-4 text-white" />
                    </a>
                  </div>
                  {images.length > 1 && (
                    <div className="grid grid-cols-3 gap-2">
                      {images.slice(1).map((url, i) => (
                        <img key={i} src={url} alt="" className="rounded-lg aspect-square object-cover cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setImages([url, ...images.filter((u) => u !== url)])} />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="aspect-square rounded-xl border-2 border-dashed border-border flex items-center justify-center">
                  <div className="text-center">
                    <ImageIcon className="w-16 h-16 text-muted-foreground mx-auto mb-3" />
                    <p className="text-muted-foreground font-medium">Your image will appear here</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
