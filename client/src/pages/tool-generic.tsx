import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LoginRequiredModal from "@/components/LoginRequiredModal";
import { useUser } from "@/hooks/use-user";
import { Loader2, Copy, Download, Check, AlertCircle, Youtube, PenTool, Sparkles, Image, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface ToolConfig {
  icon: any;
  title: string;
  description: string;
  badge: string;
  inputLabel: string;
  inputPlaceholder: string;
  outputLabel: string;
  endpoint: string;
  requireLogin: boolean;
  requiresPlan?: string;
}

const TOOLS: Record<string, ToolConfig> = {
  summarizer: {
    icon: Sparkles,
    title: "YouTube Video Summarizer",
    description: "Paste a YouTube URL and get a comprehensive AI-powered summary with key points.",
    badge: "Basic+",
    inputLabel: "YouTube Video URL",
    inputPlaceholder: "https://youtube.com/watch?v=...",
    outputLabel: "Summary",
    endpoint: "/api/tools/summarize",
    requireLogin: true,
    requiresPlan: "basic",
  },
  script: {
    icon: PenTool,
    title: "YouTube Script Generator",
    description: "Enter a topic or video URL and generate an engaging YouTube video script.",
    badge: "Pro+",
    inputLabel: "Topic or YouTube URL",
    inputPlaceholder: "e.g. Top 10 AI Tools for 2025 or paste a YouTube URL",
    outputLabel: "Script",
    endpoint: "/api/tools/script",
    requireLogin: true,
    requiresPlan: "pro",
  },
  writer: {
    icon: FileText,
    title: "AI Writer",
    description: "Create blog posts, video descriptions, titles, and all types of content.",
    badge: "Basic+",
    inputLabel: "What would you like to write?",
    inputPlaceholder: "e.g. Write a video description for a tutorial on Python programming",
    outputLabel: "Generated Content",
    endpoint: "/api/tools/write",
    requireLogin: true,
  },
  image: {
    icon: Image,
    title: "AI Image Generator",
    description: "Create stunning thumbnails, channel art, and visuals with AI.",
    badge: "Premium+",
    inputLabel: "Image Description",
    inputPlaceholder: "e.g. YouTube thumbnail showing a developer at a desk with neon lights",
    outputLabel: "Generated Image",
    endpoint: "/api/tools/image",
    requireLogin: true,
    requiresPlan: "premium",
  },
};

export default function ToolGenericPage({ tool }: { tool: string }) {
  const config = TOOLS[tool];
  const { user } = useUser();
  const { toast } = useToast();
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  if (!config) return null;

  async function generate() {
    if (!input.trim()) return;
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    setError("");
    setLoading(true);
    setOutput("");
    setImageUrl("");
    try {
      const r = await apiRequest("POST", config.endpoint, { input });
      const res = await r.json();
      if (res.imageUrl) {
        setImageUrl(res.imageUrl);
      } else {
        setOutput(res.output || res.content || res.script || res.summary || "");
      }
    } catch (err: any) {
      setError(err.message || "An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copyOutput() {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    toast({ title: "Copied to clipboard!" });
    setTimeout(() => setCopied(false), 2000);
  }

  const Icon = config.icon;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <LoginRequiredModal
        open={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        feature={config.title.toLowerCase()}
      />
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-10">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Icon className="w-7 h-7 text-primary" />
          </div>
          <Badge variant="secondary" className="mb-3 text-xs">{config.badge}</Badge>
          <h1 className="text-4xl font-bold text-foreground mb-3">{config.title}</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">{config.description}</p>
        </div>

        <Card className="border-card-border mb-6">
          <CardContent className="p-6">
            <label className="text-sm font-medium text-foreground mb-2 block">{config.inputLabel}</label>
            <div className="flex flex-col sm:flex-row gap-3">
              <Textarea
                data-testid="input-tool-input"
                placeholder={config.inputPlaceholder}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="flex-1 min-h-20 resize-none bg-muted/30 text-sm"
                rows={3}
              />
            </div>
            <Button
              className="mt-3 w-full sm:w-auto"
              onClick={generate}
              disabled={loading || !input.trim()}
              data-testid="button-generate-tool"
            >
              {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Icon className="w-4 h-4 mr-2" />}
              Generate
            </Button>

            {!user && (
              <p className="text-xs text-muted-foreground mt-3">
                <button onClick={() => setShowLoginModal(true)} className="text-primary underline underline-offset-2">
                  Login
                </button>{" "}
                to use this tool.
              </p>
            )}
          </CardContent>
        </Card>

        {error && (
          <div className="flex items-center gap-2 p-4 rounded-lg bg-destructive/10 border border-destructive/20 mb-5 text-sm text-destructive">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {loading && (
          <Card className="border-card-border">
            <CardContent className="p-12 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
              <p className="text-muted-foreground">Generating with AI...</p>
            </CardContent>
          </Card>
        )}

        {imageUrl && !loading && (
          <Card className="border-card-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Generated Image</CardTitle>
            </CardHeader>
            <CardContent>
              <img src={imageUrl} alt="AI Generated" className="rounded-lg w-full max-h-96 object-cover" data-testid="img-generated" />
              <Button variant="outline" size="sm" className="mt-3" asChild>
                <a href={imageUrl} download="ai-image.png">
                  <Download className="w-3.5 h-3.5 mr-1.5" />
                  Download
                </a>
              </Button>
            </CardContent>
          </Card>
        )}

        {output && !loading && (
          <Card className="border-card-border">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{config.outputLabel}</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={copyOutput} data-testid="button-copy-output">
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span className="ml-1.5">{copied ? "Copied" : "Copy"}</span>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Textarea
                value={output}
                readOnly
                className="min-h-64 font-mono text-sm resize-none bg-muted/30 border-0 focus-visible:ring-0"
                data-testid="textarea-output"
              />
            </CardContent>
          </Card>
        )}
      </div>
      <Footer />
    </div>
  );
}
