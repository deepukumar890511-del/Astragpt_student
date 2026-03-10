import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useUser } from "@/hooks/use-user";
import { AppLayout } from "@/components/AppLayout";
import { COIN_COSTS } from "@shared/schema";
import {
  Youtube, Copy, Languages, Clock, Lock, AlertCircle,
  CheckCircle, FileText, Globe, Download, Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";

const LANGUAGES = [
  { code: "hi", label: "Hindi", nativeName: "हिंदी" },
  { code: "en", label: "English", nativeName: "English" },
  { code: "es", label: "Spanish", nativeName: "Español" },
  { code: "fr", label: "French", nativeName: "Français" },
  { code: "de", label: "German", nativeName: "Deutsch" },
  { code: "pt", label: "Portuguese", nativeName: "Português" },
  { code: "ja", label: "Japanese", nativeName: "日本語" },
  { code: "ko", label: "Korean", nativeName: "한국어" },
  { code: "zh", label: "Chinese", nativeName: "中文" },
  { code: "ar", label: "Arabic", nativeName: "العربية" },
  { code: "ru", label: "Russian", nativeName: "Русский" },
  { code: "it", label: "Italian", nativeName: "Italiano" },
];

const LANG_NAMES: Record<string, string> = Object.fromEntries(LANGUAGES.map((l) => [l.code, l.label]));

export default function TranscriptPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [location] = useLocation();
  const urlParam = new URLSearchParams(location.split("?")[1] || "").get("url") || "";

  const [videoUrl, setVideoUrl] = useState(urlParam);
  const [summaryLang, setSummaryLang] = useState("hi");
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [activeTab, setActiveTab] = useState("transcript");

  const [transcript, setTranscript] = useState("");
  const [summary, setSummary] = useState("");
  const [timestamps, setTimestamps] = useState<{ time: string; text: string }[]>([]);
  const [videoId, setVideoId] = useState("");
  const [translated, setTranslated] = useState("");
  const [translateLang, setTranslateLang] = useState("hi");

  const [progress, setProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function startProgress() {
    setProgress(0);
    setIsProcessing(true);
    let current = 0;
    progressRef.current = setInterval(() => {
      current += 1;
      if (current <= 30) {
        setProgress(current);
      } else if (current <= 70) {
        if (Math.random() > 0.3) setProgress(current);
      } else if (current <= 90) {
        if (Math.random() > 0.5) setProgress(current);
      } else if (current < 95) {
        if (Math.random() > 0.7) setProgress(current);
      }
      if (current >= 95) {
        setProgress(95);
      }
    }, 300);
  }

  function finishProgress() {
    if (progressRef.current) clearInterval(progressRef.current);
    setProgress(100);
    setTimeout(() => {
      setIsProcessing(false);
      setProgress(0);
    }, 600);
  }

  function stopProgress() {
    if (progressRef.current) clearInterval(progressRef.current);
    setIsProcessing(false);
    setProgress(0);
  }

  const transcriptMutation = useMutation({
    mutationFn: async () => {
      startProgress();
      const res = await apiRequest("POST", "/api/tools/transcript", {
        url: videoUrl,
        language: summaryLang,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to generate transcript");
      return data;
    },
    onSuccess: (data) => {
      finishProgress();
      setTranscript(data.transcript || "");
      setSummary(data.summary || "");
      setTimestamps(data.timestamps || []);
      setVideoId(data.videoId || "");
      setTranslated("");
      setActiveTab("transcript");
      toast({ title: "Transcript generated successfully!" });
    },
    onError: (e: any) => {
      stopProgress();
      toast({
        title: e.message || "Failed to fetch transcript",
        variant: "destructive",
      });
    },
  });

  const translateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/tools/translate", {
        text: transcript,
        targetLanguage: LANG_NAMES[translateLang] || translateLang,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Translation failed");
      return data;
    },
    onSuccess: (data) => {
      setTranslated(data.translated || "");
      setActiveTab("translation");
      toast({ title: "Translation complete!" });
    },
    onError: (e: any) => {
      toast({ title: e.message || "Translation failed", variant: "destructive" });
    },
  });

  useEffect(() => {
    return () => {
      if (progressRef.current) clearInterval(progressRef.current);
    };
  }, []);

  function handleLangClick(code: string) {
    if (code !== "hi" && !user) {
      setShowLoginModal(true);
      return;
    }
    setSummaryLang(code);
  }

  function handleGenerate() {
    if (!videoUrl.trim()) {
      toast({ title: "Please enter a YouTube URL", variant: "destructive" });
      return;
    }
    transcriptMutation.mutate();
  }

  function copyText(text: string) {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard!" });
  }

  function downloadText(text: string, filename: string) {
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  const hasResults = transcript || summary || timestamps.length > 0;

  return (
    <AppLayout>
      <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2" data-testid="text-page-title">
            <Youtube className="w-6 h-6 text-red-500" />YouTube Transcript Generator
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Extract transcripts from any YouTube video, get AI summaries and translations
          </p>
        </div>

        <Card className="border-card-border">
          <CardContent className="p-5 space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">YouTube URL</label>
              <Input
                placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                data-testid="input-video-url"
                className="text-sm"
                disabled={isProcessing}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 flex items-center gap-2">
                <Languages className="w-4 h-4" />Summary Language
                {!user && (
                  <Badge variant="secondary" className="text-xs ml-auto flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" />Hindi free · Login for all
                  </Badge>
                )}
              </label>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => handleLangClick(lang.code)}
                    data-testid={`option-lang-${lang.code}`}
                    disabled={isProcessing}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-all",
                      summaryLang === lang.code
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-foreground border-border hover:border-primary/50",
                      lang.code !== "hi" && !user && "opacity-60 cursor-not-allowed"
                    )}
                  >
                    {lang.label}
                    {lang.code !== "hi" && !user && <Lock className="w-2.5 h-2.5" />}
                  </button>
                ))}
              </div>
            </div>

            {isProcessing ? (
              <div className="space-y-3" data-testid="progress-container">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm font-medium text-foreground">
                      {progress < 30
                        ? "Fetching video data..."
                        : progress < 60
                        ? "Extracting transcript..."
                        : progress < 85
                        ? "Generating AI summary..."
                        : progress < 100
                        ? "Finalizing..."
                        : "Complete!"}
                    </span>
                  </div>
                  <span className="text-2xl font-bold text-primary tabular-nums" data-testid="progress-counter">
                    {progress}%
                  </span>
                </div>
                <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-emerald-400 rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground text-center">
                  Please wait while we process your video...
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <Button
                    onClick={handleGenerate}
                    disabled={!videoUrl.trim() || transcriptMutation.isPending || (user?.plan !== "ultra" && (user?.coins ?? 0) < COIN_COSTS.youtubeTranscript)}
                    className="sm:w-auto w-full"
                    data-testid="button-generate"
                  >
                    <Youtube className="w-4 h-4 mr-2" />Generate Transcript
                    <Badge variant="secondary" className="ml-2 text-xs">{COIN_COSTS.youtubeTranscript} coins</Badge>
                  </Button>
                </div>
                {user && user.plan !== "ultra" && (user.coins ?? 0) < COIN_COSTS.youtubeTranscript && (
                  <p className="text-xs text-destructive">Not enough coins. You have {user.coins ?? 0} coins.</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {transcriptMutation.isError && !isProcessing && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/30">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-destructive">Failed to generate transcript</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                {(transcriptMutation.error as any)?.message || "This video may not have subtitles or closed captions enabled."}
              </p>
            </div>
          </div>
        )}

        {hasResults && (
          <Card className="border-card-border">
            <CardContent className="p-5">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <TabsList>
                    <TabsTrigger value="transcript" data-testid="tab-transcript">
                      <FileText className="w-3.5 h-3.5 mr-1.5" />Transcript
                    </TabsTrigger>
                    <TabsTrigger value="summary" data-testid="tab-summary">
                      <CheckCircle className="w-3.5 h-3.5 mr-1.5" />Summary
                    </TabsTrigger>
                    {timestamps.length > 0 && (
                      <TabsTrigger value="timestamps" data-testid="tab-timestamps">
                        <Clock className="w-3.5 h-3.5 mr-1.5" />Timestamps
                      </TabsTrigger>
                    )}
                    {user && (
                      <TabsTrigger value="translation" data-testid="tab-translation">
                        <Globe className="w-3.5 h-3.5 mr-1.5" />Translation
                      </TabsTrigger>
                    )}
                  </TabsList>
                  {videoId && (
                    <Badge variant="secondary" className="font-mono text-xs self-start sm:self-auto">
                      ID: {videoId}
                    </Badge>
                  )}
                </div>

                <TabsContent value="transcript">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm text-muted-foreground">
                      {transcript.split(" ").length.toLocaleString()} words
                    </p>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => copyText(transcript)} data-testid="button-copy-transcript">
                        <Copy className="w-3.5 h-3.5 mr-1" />Copy
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => downloadText(transcript, `transcript-${videoId}.txt`)} data-testid="button-download-transcript">
                        <Download className="w-3.5 h-3.5 mr-1" />Download
                      </Button>
                    </div>
                  </div>
                  <Textarea
                    value={transcript}
                    readOnly
                    className="min-h-72 resize-y text-sm leading-relaxed scrollbar-thin"
                    data-testid="output-transcript"
                  />
                </TabsContent>

                <TabsContent value="summary">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-medium text-foreground flex items-center gap-2">
                      <Zap className="w-4 h-4 text-primary" />AI Summary
                      <Badge variant="secondary" className="text-xs capitalize">{LANG_NAMES[summaryLang] || summaryLang}</Badge>
                    </p>
                    <Button variant="outline" size="sm" onClick={() => copyText(summary)} data-testid="button-copy-summary">
                      <Copy className="w-3.5 h-3.5 mr-1" />Copy
                    </Button>
                  </div>
                  <div className="bg-muted rounded-lg p-4 min-h-32" data-testid="output-summary">
                    {summary ? (
                      <MarkdownRenderer content={summary} />
                    ) : (
                      <p className="text-sm text-muted-foreground">Summary not available</p>
                    )}
                  </div>
                </TabsContent>

                {timestamps.length > 0 && (
                  <TabsContent value="timestamps">
                    <div className="space-y-1.5 max-h-96 overflow-y-auto scrollbar-thin pr-1">
                      {timestamps.map((ts, i) => (
                        <div
                          key={i}
                          className="flex gap-3 p-2 rounded-lg hover:bg-muted transition-colors"
                          data-testid={`timestamp-item-${i}`}
                        >
                          <Badge
                            variant="secondary"
                            className="font-mono text-xs flex-shrink-0 self-start mt-0.5 min-w-[3.5rem] justify-center"
                          >
                            {ts.time}
                          </Badge>
                          <p className="text-sm text-foreground">{ts.text}</p>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                )}

                {user && (
                  <TabsContent value="translation">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <p className="text-sm font-medium text-foreground">Translate to:</p>
                        <div className="flex flex-wrap gap-2">
                          {LANGUAGES.map((lang) => (
                            <button
                              key={lang.code}
                              onClick={() => setTranslateLang(lang.code)}
                              className={cn(
                                "px-3 py-1 rounded-lg text-xs font-medium border transition-all",
                                translateLang === lang.code
                                  ? "bg-primary text-primary-foreground border-primary"
                                  : "bg-card text-foreground border-border hover:border-primary/50"
                              )}
                              data-testid={`translate-lang-${lang.code}`}
                            >
                              {lang.label}
                            </button>
                          ))}
                        </div>
                        <Button
                          size="sm"
                          onClick={() => translateMutation.mutate()}
                          disabled={!transcript || translateMutation.isPending}
                          className="ml-auto"
                          data-testid="button-translate"
                        >
                          {translateMutation.isPending ? (
                            <><div className="w-3.5 h-3.5 mr-1.5 border-2 border-white border-t-transparent rounded-full animate-spin" />Translating...</>
                          ) : (
                            <><Globe className="w-3.5 h-3.5 mr-1.5" />Translate</>
                          )}
                        </Button>
                      </div>

                      {translated ? (
                        <>
                          <div className="flex items-center justify-between">
                            <p className="text-sm text-muted-foreground">Translated to {LANG_NAMES[translateLang]}</p>
                            <Button variant="outline" size="sm" onClick={() => copyText(translated)} data-testid="button-copy-translation">
                              <Copy className="w-3.5 h-3.5 mr-1" />Copy
                            </Button>
                          </div>
                          <Textarea
                            value={translated}
                            readOnly
                            className="min-h-72 resize-y text-sm leading-relaxed scrollbar-thin"
                            data-testid="output-translation"
                          />
                        </>
                      ) : (
                        <div className="text-center py-12 text-muted-foreground">
                          <Globe className="w-10 h-10 mx-auto mb-3 opacity-40" />
                          <p className="text-sm">Select a target language and click Translate</p>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                )}
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={showLoginModal} onOpenChange={setShowLoginModal}>
        <DialogContent data-testid="modal-login-required">
          <DialogHeader>
            <DialogTitle>Login Required</DialogTitle>
            <DialogDescription>
              Hindi transcripts are free for everyone. For summaries in other languages and translation, please log in to continue.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 mt-2">
            <Button variant="outline" onClick={() => setShowLoginModal(false)} className="flex-1">
              Cancel
            </Button>
            <Button asChild className="flex-1" data-testid="button-login-redirect">
              <a href="/login">Login to Continue</a>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
