import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useUser } from "@/hooks/use-user";
import { AppLayout } from "@/components/AppLayout";
import { Youtube, Copy, Download, Languages, Clock, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

const LANGUAGES = [
  { code: "hi", label: "Hindi" },
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "pt", label: "Portuguese" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "zh", label: "Chinese" },
  { code: "ar", label: "Arabic" },
  { code: "ru", label: "Russian" },
  { code: "it", label: "Italian" },
];

export default function TranscriptPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [location] = useLocation();
  const urlParam = new URLSearchParams(location.split("?")[1] || "").get("url") || "";

  const [videoUrl, setVideoUrl] = useState(urlParam);
  const [language, setLanguage] = useState("hi");
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [summary, setSummary] = useState("");
  const [timestamps, setTimestamps] = useState<{ time: string; text: string }[]>([]);
  const [activeTab, setActiveTab] = useState("transcript");

  const transcriptMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/tools/transcript", { url: videoUrl, language });
      return res.json();
    },
    onSuccess: (data) => {
      setTranscript(data.transcript || "");
      setSummary(data.summary || "");
      setTimestamps(data.timestamps || []);
      toast({ title: "Transcript generated!" });
    },
    onError: () => toast({ title: "Failed to fetch transcript", variant: "destructive" }),
  });

  function handleLanguageChange(lang: string) {
    if (lang !== "hi" && !user) {
      setShowLoginModal(true);
      return;
    }
    setLanguage(lang);
  }

  function handleGenerate() {
    if (language !== "hi" && !user) {
      setShowLoginModal(true);
      return;
    }
    if (!videoUrl) {
      toast({ title: "Please enter a YouTube URL", variant: "destructive" });
      return;
    }
    transcriptMutation.mutate();
  }

  function copyText(text: string) {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied!" });
  }

  return (
    <AppLayout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Youtube className="w-6 h-6 text-red-500" />YouTube Transcript Generator
          </h1>
          <p className="text-sm text-muted-foreground">Extract and translate transcripts from any YouTube video</p>
        </div>

        {/* Input */}
        <Card className="border-card-border">
          <CardContent className="p-5 space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">YouTube URL</label>
              <div className="flex gap-2">
                <Input
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  data-testid="input-video-url"
                  className="flex-1"
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 flex items-center gap-2">
                <Languages className="w-4 h-4" />Language
                {!user && (
                  <Badge variant="secondary" className="text-xs ml-auto flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" />Hindi free · Login for others
                  </Badge>
                )}
              </label>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => handleLanguageChange(lang.code)}
                    data-testid={`option-lang-${lang.code}`}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-all",
                      language === lang.code
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-foreground border-border hover:border-primary/50",
                      lang.code !== "hi" && !user && "opacity-60"
                    )}
                  >
                    {lang.label}
                    {lang.code !== "hi" && !user && <Lock className="w-2.5 h-2.5" />}
                  </button>
                ))}
              </div>
            </div>
            <Button
              onClick={handleGenerate}
              disabled={!videoUrl || transcriptMutation.isPending}
              className="w-full sm:w-auto"
              data-testid="button-generate"
            >
              {transcriptMutation.isPending ? "Generating..." : "Generate Transcript"}
            </Button>
          </CardContent>
        </Card>

        {/* Output */}
        {(transcript || summary || timestamps.length > 0) && (
          <Card className="border-card-border">
            <CardContent className="p-5">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList>
                  <TabsTrigger value="transcript">Full Transcript</TabsTrigger>
                  <TabsTrigger value="summary">Summary</TabsTrigger>
                  <TabsTrigger value="timestamps">Timestamps</TabsTrigger>
                </TabsList>

                <TabsContent value="transcript" className="mt-4">
                  <div className="flex justify-between items-center mb-3">
                    <p className="text-sm text-muted-foreground">{transcript.split(" ").length} words</p>
                    <Button variant="outline" size="sm" onClick={() => copyText(transcript)}>
                      <Copy className="w-3.5 h-3.5 mr-1" />Copy
                    </Button>
                  </div>
                  <Textarea value={transcript} readOnly className="min-h-64 resize-none" data-testid="output-transcript" />
                </TabsContent>

                <TabsContent value="summary" className="mt-4">
                  <div className="flex justify-between items-center mb-3">
                    <p className="text-sm font-medium text-foreground">AI Summary</p>
                    <Button variant="outline" size="sm" onClick={() => copyText(summary)}>
                      <Copy className="w-3.5 h-3.5 mr-1" />Copy
                    </Button>
                  </div>
                  <div className="prose prose-sm max-w-none dark:prose-invert text-foreground whitespace-pre-wrap bg-muted p-4 rounded-lg">
                    {summary || "Summary not available"}
                  </div>
                </TabsContent>

                <TabsContent value="timestamps" className="mt-4">
                  {timestamps.length > 0 ? (
                    <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-thin">
                      {timestamps.map((ts, i) => (
                        <div key={i} className="flex gap-3 p-2 rounded-lg hover:bg-muted transition-colors">
                          <Badge variant="secondary" className="font-mono text-xs flex-shrink-0">
                            <Clock className="w-3 h-3 mr-1" />{ts.time}
                          </Badge>
                          <p className="text-sm text-foreground">{ts.text}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-8">No timestamps available</p>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Login Modal */}
      <Dialog open={showLoginModal} onOpenChange={setShowLoginModal}>
        <DialogContent data-testid="modal-login-required">
          <DialogHeader>
            <DialogTitle>Login Required</DialogTitle>
            <DialogDescription>
              Hindi transcripts are free for everyone. For other languages, please log in to continue.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 mt-4">
            <Button variant="outline" onClick={() => setShowLoginModal(false)} className="flex-1">Cancel</Button>
            <Button asChild className="flex-1" data-testid="button-login-redirect">
              <a href="/login">Login to Continue</a>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
