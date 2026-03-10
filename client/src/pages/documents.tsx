import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useUser } from "@/hooks/use-user";
import type { Document } from "@shared/schema";
import { COIN_COSTS } from "@shared/schema";
import {
  Upload, FileText, Trash2, Sparkles, MessageSquare,
  CheckCircle, Clock, XCircle, Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function DocumentsPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [textInput, setTextInput] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const { data: documents = [], isLoading } = useQuery<Document[]>({
    queryKey: ["/api/documents"],
  });

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: (doc) => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      setSelectedDoc(doc);
      toast({ title: "Document uploaded and processed!" });
    },
    onError: (e: any) => toast({ title: "Upload failed", description: e.message, variant: "destructive" }),
  });

  const textSummarizeMutation = useMutation({
    mutationFn: async (text: string) => {
      const res = await apiRequest("POST", "/api/documents/text", { content: text });
      return res.json();
    },
    onSuccess: (doc) => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      setSelectedDoc(doc);
      setTextInput("");
      toast({ title: "Text summarized!" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/documents/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      if (selectedDoc) setSelectedDoc(null);
      toast({ title: "Document deleted" });
    },
  });

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const file = files[0];
    const allowed = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain", "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation"];
    if (!allowed.some((t) => file.type === t) && !file.name.endsWith(".pdf") && !file.name.endsWith(".docx") && !file.name.endsWith(".txt")) {
      toast({ title: "Unsupported file type", description: "Please upload PDF, DOCX, PPT, or TXT files", variant: "destructive" });
      return;
    }
    const formData = new FormData();
    formData.append("file", file);
    uploadMutation.mutate(formData);
  }

  const statusIcon = (status: string) => {
    if (status === "ready") return <CheckCircle className="w-3.5 h-3.5 text-green-500" />;
    if (status === "failed") return <XCircle className="w-3.5 h-3.5 text-red-500" />;
    return <Clock className="w-3.5 h-3.5 text-yellow-500 animate-pulse" />;
  };

  return (
    <AppLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
          {/* Left: Upload + Doc list */}
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-foreground">Document Summarizer</h1>

            {/* Upload Zone */}
            <div
              className={cn(
                "border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer",
                isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
              )}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFiles(e.dataTransfer.files); }}
              onClick={() => fileRef.current?.click()}
              data-testid="dropzone-upload"
            >
              <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm font-medium text-foreground">Drop files here or click to upload</p>
              <p className="text-xs text-muted-foreground mt-1">PDF, DOCX, PPT, TXT supported</p>
              {uploadMutation.isPending && <p className="text-xs text-primary mt-2 animate-pulse">Processing...</p>}
            </div>
            <input ref={fileRef} type="file" className="hidden" accept=".pdf,.docx,.doc,.ppt,.pptx,.txt" onChange={(e) => handleFiles(e.target.files)} data-testid="input-file-upload" />

            {/* Paste Text */}
            <div className="space-y-2">
              <Textarea
                placeholder="Or paste text directly here..."
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                rows={3}
                data-testid="input-text-paste"
              />
              <Button
                className="w-full"
                onClick={() => textSummarizeMutation.mutate(textInput)}
                disabled={!textInput || textSummarizeMutation.isPending || (user?.plan !== "ultra" && (user?.coins ?? 0) < COIN_COSTS.documentSummary)}
                data-testid="button-summarize-text"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {textSummarizeMutation.isPending ? "Summarizing..." : <><span>Summarize Text</span><Badge variant="secondary" className="ml-2 text-xs">{COIN_COSTS.documentSummary} coins</Badge></>}
              </Button>
              {user && user.plan !== "ultra" && (user.coins ?? 0) < COIN_COSTS.documentSummary && (
                <p className="text-xs text-destructive text-center">Not enough coins. You have {user.coins ?? 0} coins.</p>
              )}
            </div>

            {/* Document List */}
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />)}
              </div>
            ) : documents.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                <FileText className="w-8 h-8 mx-auto mb-2" />No documents yet
              </div>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className={cn(
                      "group flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all",
                      selectedDoc?.id === doc.id
                        ? "border-primary bg-primary/5"
                        : "border-card-border bg-card hover:border-primary/40"
                    )}
                    onClick={() => setSelectedDoc(doc)}
                    data-testid={`card-document-${doc.id}`}
                  >
                    <FileText className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{doc.name}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        {statusIcon(doc.status)}
                        <span className="text-xs text-muted-foreground capitalize">{doc.status}</span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(doc.id); }}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/10 hover:text-destructive transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Document Detail */}
          <div className="lg:col-span-2">
            {selectedDoc ? (
              <Card className="border-card-border h-full">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-primary" />
                    <CardTitle className="text-base">{selectedDoc.name}</CardTitle>
                    <Badge variant="secondary" className="text-xs capitalize">{selectedDoc.fileType}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="summary">
                    <TabsList>
                      <TabsTrigger value="summary">Summary</TabsTrigger>
                      <TabsTrigger value="sections">Section Notes</TabsTrigger>
                      <TabsTrigger value="qna">Q&A</TabsTrigger>
                    </TabsList>
                    <TabsContent value="summary" className="mt-4">
                      {selectedDoc.summary ? (
                        <div className="prose prose-sm max-w-none dark:prose-invert text-foreground whitespace-pre-wrap">{selectedDoc.summary}</div>
                      ) : (
                        <div className="text-center py-12 text-muted-foreground text-sm">
                          {selectedDoc.status === "processing" ? "Processing document..." : "No summary available"}
                        </div>
                      )}
                    </TabsContent>
                    <TabsContent value="sections" className="mt-4">
                      {selectedDoc.sectionSummary ? (
                        <div className="prose prose-sm max-w-none dark:prose-invert text-foreground whitespace-pre-wrap">{selectedDoc.sectionSummary}</div>
                      ) : (
                        <div className="text-center py-12 text-muted-foreground text-sm">No section summary available</div>
                      )}
                    </TabsContent>
                    <TabsContent value="qna" className="mt-4">
                      {selectedDoc.qnaList ? (
                        <div className="prose prose-sm max-w-none dark:prose-invert text-foreground whitespace-pre-wrap">{selectedDoc.qnaList}</div>
                      ) : (
                        <div className="text-center py-12 text-muted-foreground text-sm">No Q&A generated yet</div>
                      )}
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            ) : (
              <div className="h-full flex items-center justify-center rounded-xl border-2 border-dashed border-border">
                <div className="text-center">
                  <Eye className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground font-medium">Select a document to view details</p>
                  <p className="text-xs text-muted-foreground mt-1">Upload a file or paste text to get started</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
