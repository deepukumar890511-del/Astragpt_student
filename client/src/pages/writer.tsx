import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useUser } from "@/hooks/use-user";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { COIN_COSTS } from "@shared/schema";
import { Wand2, Copy, Sparkles, Eye, Edit3 } from "lucide-react";

const CONTENT_TYPES = [
  "Blog Post", "YouTube Script", "Email", "Social Media Post",
  "Product Description", "Summary", "Essay", "Cover Letter",
  "Story", "Ad Copy", "FAQ", "Newsletter",
];

const TONES = ["Professional", "Casual", "Friendly", "Formal", "Creative", "Persuasive", "Informative"];

export default function WriterPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [topic, setTopic] = useState("");
  const [contentType, setContentType] = useState("Blog Post");
  const [tone, setTone] = useState("Professional");
  const [length, setLength] = useState("medium");
  const [output, setOutput] = useState("");
  const [previewMode, setPreviewMode] = useState(true);

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/tools/write", { topic, contentType, tone, length });
      return res.json();
    },
    onSuccess: (data) => {
      setOutput(data.content || data.result || "");
    },
    onError: () => toast({ title: "Generation failed", variant: "destructive" }),
  });

  function copyOutput() {
    navigator.clipboard.writeText(output);
    toast({ title: "Copied to clipboard!" });
  }

  if (!user) {
    return (
      <AppLayout>
        <div className="p-6 flex items-center justify-center min-h-64">
          <div className="text-center">
            <p className="text-foreground font-medium mb-3">Please login to use the AI Writer</p>
            <Button asChild><Link href="/login"><a>Login</a></Link></Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Wand2 className="w-6 h-6 text-primary" />AI Writer
          </h1>
          <p className="text-sm text-muted-foreground">Generate high-quality content with AI</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input */}
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Topic or prompt</label>
              <Textarea
                placeholder="What would you like to write about?"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                rows={4}
                data-testid="input-writer-topic"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Content type</label>
                <Select value={contentType} onValueChange={setContentType}>
                  <SelectTrigger data-testid="select-content-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CONTENT_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Tone</label>
                <Select value={tone} onValueChange={setTone}>
                  <SelectTrigger data-testid="select-tone">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TONES.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Length</label>
              <div className="flex gap-2">
                {["short", "medium", "long"].map((l) => (
                  <button
                    key={l}
                    onClick={() => setLength(l)}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors capitalize ${length === l ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:border-primary/40"}`}
                    data-testid={`button-length-${l}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <Button
              className="w-full"
              onClick={() => generateMutation.mutate()}
              disabled={!topic || generateMutation.isPending || (user?.plan !== "ultra" && (user?.coins ?? 0) < COIN_COSTS.aiWriter)}
              data-testid="button-generate-content"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {generateMutation.isPending ? "Writing..." : <><span>Generate Content</span><Badge variant="secondary" className="ml-2 text-xs">{COIN_COSTS.aiWriter} coins</Badge></>}
            </Button>
            {user && user.plan !== "ultra" && (user.coins ?? 0) < COIN_COSTS.aiWriter && (
              <p className="text-xs text-destructive text-center mt-1">Not enough coins. You have {user.coins ?? 0} coins.</p>
            )}
          </div>

          {/* Output */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">Generated Content</label>
              {output && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewMode(!previewMode)}
                    data-testid="button-toggle-preview"
                  >
                    {previewMode ? (
                      <><Edit3 className="w-3.5 h-3.5 mr-1" />Edit</>
                    ) : (
                      <><Eye className="w-3.5 h-3.5 mr-1" />Preview</>
                    )}
                  </Button>
                  <Button variant="outline" size="sm" onClick={copyOutput} data-testid="button-copy-content">
                    <Copy className="w-3.5 h-3.5 mr-1" />Copy
                  </Button>
                </div>
              )}
            </div>
            {output && previewMode ? (
              <div
                className="flex-1 min-h-[350px] rounded-md border border-input bg-background px-3 py-3 overflow-y-auto"
                data-testid="output-writer-content"
              >
                <MarkdownRenderer content={output} />
              </div>
            ) : (
              <Textarea
                value={output}
                onChange={(e) => { setOutput(e.target.value); setPreviewMode(false); }}
                className="flex-1 min-h-[350px] resize-none"
                placeholder="Your generated content will appear here..."
                data-testid="output-writer-content"
              />
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
