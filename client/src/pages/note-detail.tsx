import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Note } from "@shared/schema";
import { ArrowLeft, Save, Sparkles, MessageSquare, Folder, Tag } from "lucide-react";

export default function NoteDetailPage({ params }: { params?: { id: string } }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const noteId = params?.id ? parseInt(params.id) : 0;
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  const { data: note, isLoading } = useQuery<Note>({
    queryKey: ["/api/notes", noteId],
    enabled: !!noteId,
    select: (data: any) => {
      if (!isEditing) {
        setEditTitle(data.title);
        setEditContent(data.content);
      }
      return data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", `/api/notes/${noteId}`, { title: editTitle, content: editContent });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes", noteId] });
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      setIsEditing(false);
      toast({ title: "Note saved!" });
    },
  });

  const aiSummarizeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/notes/${noteId}/summarize`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes", noteId] });
      toast({ title: "AI summary generated!" });
    },
  });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="p-6 flex items-center justify-center h-64">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </AppLayout>
    );
  }

  if (!note) {
    return (
      <AppLayout>
        <div className="p-6 text-center">
          <p className="text-muted-foreground">Note not found</p>
          <Button className="mt-4" onClick={() => setLocation("/notes")}>Back to Notes</Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setLocation("/notes")} data-testid="button-back-notes">
            <ArrowLeft className="w-4 h-4 mr-1" />Back
          </Button>
          <div className="flex-1" />
          {isEditing ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>Cancel</Button>
              <Button size="sm" onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending} data-testid="button-save-note">
                <Save className="w-4 h-4 mr-1" />{updateMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => aiSummarizeMutation.mutate()} disabled={aiSummarizeMutation.isPending}>
                <Sparkles className="w-4 h-4 mr-1" />{aiSummarizeMutation.isPending ? "Generating..." : "AI Summary"}
              </Button>
              <Button size="sm" onClick={() => setIsEditing(true)} data-testid="button-edit-note">
                Edit
              </Button>
            </>
          )}
        </div>

        {/* Note Content */}
        {isEditing ? (
          <div className="space-y-4">
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="text-xl font-bold border-0 border-b rounded-none px-0 text-foreground focus-visible:ring-0"
              placeholder="Note title"
              data-testid="input-edit-note-title"
            />
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="min-h-[400px] border-0 rounded-none px-0 resize-none focus-visible:ring-0"
              placeholder="Write your note here..."
              data-testid="input-edit-note-content"
            />
          </div>
        ) : (
          <div>
            <h1 className="text-2xl font-bold text-foreground mb-1">{note.title}</h1>
            <div className="flex items-center gap-2 mb-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><Folder className="w-3 h-3" />{note.folder}</span>
              {(note.tags as string[])?.map((t) => (
                <span key={t} className="flex items-center gap-1"><Tag className="w-3 h-3" />{t}</span>
              ))}
            </div>
            <Tabs defaultValue="content">
              <TabsList>
                <TabsTrigger value="content">Content</TabsTrigger>
                <TabsTrigger value="summary">AI Summary</TabsTrigger>
                <TabsTrigger value="qna">Q&A</TabsTrigger>
              </TabsList>
              <TabsContent value="content" className="mt-4">
                <div className="prose prose-sm max-w-none dark:prose-invert text-foreground whitespace-pre-wrap">
                  {note.content || <span className="text-muted-foreground italic">No content yet. Click Edit to add content.</span>}
                </div>
              </TabsContent>
              <TabsContent value="summary" className="mt-4">
                {note.aiSummary ? (
                  <div className="prose prose-sm max-w-none dark:prose-invert text-foreground whitespace-pre-wrap">{note.aiSummary}</div>
                ) : (
                  <div className="text-center py-12">
                    <Sparkles className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-muted-foreground mb-3">No AI summary yet</p>
                    <Button size="sm" onClick={() => aiSummarizeMutation.mutate()} disabled={aiSummarizeMutation.isPending}>
                      <Sparkles className="w-4 h-4 mr-1" />Generate Summary
                    </Button>
                  </div>
                )}
              </TabsContent>
              <TabsContent value="qna" className="mt-4">
                {note.aiQnA ? (
                  <div className="prose prose-sm max-w-none dark:prose-invert text-foreground whitespace-pre-wrap">{note.aiQnA}</div>
                ) : (
                  <div className="text-center py-12">
                    <MessageSquare className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-muted-foreground">No Q&A generated yet</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
