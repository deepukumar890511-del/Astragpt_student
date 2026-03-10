import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LoginRequiredModal from "@/components/LoginRequiredModal";
import { useUser } from "@/hooks/use-user";
import {
  Youtube, Loader2, Copy, Download, Check, FileText,
  AlertCircle, Globe, Info
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const FREE_LANGUAGE = "hi";
const PAID_LANGUAGES = [
  { value: "hi", label: "Hindi" },
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "pt", label: "Portuguese" },
  { value: "ar", label: "Arabic" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
  { value: "zh", label: "Chinese" },
  { value: "ru", label: "Russian" },
  { value: "it", label: "Italian" },
];

export default function TranscriptPage() {
  const [searchParams] = useLocation();
  const urlParam = new URLSearchParams(searchParams.split("?")[1] || "").get("url") || "";

  const { user } = useUser();
  const { toast } = useToast();
  const [videoUrl, setVideoUrl] = useState(urlParam);
  const [language, setLanguage] = useState("hi");
  const [transcript, setTranscript] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (urlParam) {
      generateTranscript(urlParam, "hi");
    }
  }, []);

  function handleLanguageChange(val: string) {
    if (val !== FREE_LANGUAGE && !user) {
      setShowLoginModal(true);
      return;
    }
    setLanguage(val);
  }

  async function generateTranscript(url?: string, lang?: string) {
    const targetUrl = url || videoUrl;
    const targetLang = lang || language;
    if (!targetUrl.trim()) {
      setError("Please enter a YouTube video URL");
      return;
    }
    setError("");
    setLoading(true);
    setTranscript("");
    setVideoTitle("");
    try {
      const r = await apiRequest("POST", "/api/tools/transcript", {
        videoUrl: targetUrl,
        language: targetLang,
      });
      const res = await r.json();
      setTranscript(res.transcript);
      setVideoTitle(res.videoTitle || "");
    } catch (err: any) {
      setError(err.message || "Failed to generate transcript. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copyTranscript() {
    await navigator.clipboard.writeText(transcript);
    setCopied(true);
    toast({ title: "Copied!", description: "Transcript copied to clipboard." });
    setTimeout(() => setCopied(false), 2000);
  }

  function downloadTranscript() {
    const blob = new Blob([transcript], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `transcript-${Date.now()}.txt`;
    a.click();
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <LoginRequiredModal
        open={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        feature="transcripts in other languages"
      />

      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-10">
          <Badge variant="secondary" className="mb-3 text-xs">
            <FileText className="w-3 h-3 mr-1.5" />
            Transcript Generator
          </Badge>
          <h1 className="text-4xl font-bold text-foreground mb-3">YouTube Transcript Generator</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Paste any YouTube URL and get a full transcript instantly. Hindi is free for everyone.
          </p>
        </div>

        <Card className="border-card-border mb-6">
          <CardContent className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Youtube className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  data-testid="input-video-url"
                  placeholder="https://youtube.com/watch?v=..."
                  className="pl-10"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && generateTranscript()}
                />
              </div>
              <div className="sm:w-44">
                <Select value={language} onValueChange={handleLanguageChange}>
                  <SelectTrigger data-testid="select-language">
                    <Globe className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                    <SelectValue placeholder="Language" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAID_LANGUAGES.map((l) => (
                      <SelectItem
                        key={l.value}
                        value={l.value}
                        data-testid={`option-lang-${l.value}`}
                      >
                        {l.label}
                        {l.value !== FREE_LANGUAGE && !user && (
                          <span className="ml-2 text-xs text-muted-foreground">(Login)</span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={() => generateTranscript()}
                disabled={loading}
                className="sm:w-auto shrink-0"
                data-testid="button-generate"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Generate"}
              </Button>
            </div>

            {!user && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-primary/5 border border-primary/10">
                <Info className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground">Free:</strong> Hindi transcripts are available without login. 
                  <button onClick={() => setShowLoginModal(true)} className="text-primary ml-1 underline underline-offset-2">
                    Login
                  </button> to access 30+ languages.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {error && (
          <div className="flex items-center gap-2 p-4 rounded-lg bg-destructive/10 border border-destructive/20 mb-5 text-sm text-destructive" data-testid="error-message">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {loading && (
          <Card className="border-card-border">
            <CardContent className="p-12 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
              <p className="text-muted-foreground">Generating transcript...</p>
              <p className="text-xs text-muted-foreground mt-1">This may take a few seconds</p>
            </CardContent>
          </Card>
        )}

        {transcript && !loading && (
          <Card className="border-card-border">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <CardTitle className="text-base text-foreground">
                    {videoTitle || "Transcript"}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {transcript.split(" ").length.toLocaleString()} words
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={copyTranscript}
                    data-testid="button-copy-transcript"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span className="ml-1.5">{copied ? "Copied" : "Copy"}</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={downloadTranscript}
                    data-testid="button-download-transcript"
                  >
                    <Download className="w-3.5 h-3.5 mr-1.5" />
                    Download
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Textarea
                value={transcript}
                readOnly
                className="min-h-80 font-mono text-sm resize-none bg-muted/30 border-0 focus-visible:ring-0"
                data-testid="textarea-transcript"
              />
            </CardContent>
          </Card>
        )}
      </div>
      <Footer />
    </div>
  );
}
