import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Note } from "@shared/schema";
import {
  Plus, Search, BookOpen, Folder, Tag, Trash2, Edit,
  Clock, Globe, Lock, MoreVertical,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function NotesPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [folderFilter, setFolderFilter] = useState("All");
  const [showCreate, setShowCreate] = useState(false);
  const [newNote, setNewNote] = useState({ title: "", content: "", folder: "General", tags: "" });

  const { data: notes = [], isLoading } = useQuery<Note[]>({
    queryKey: ["/api/notes"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/notes", {
        ...data,
        tags: data.tags ? data.tags.split(",").map((t: string) => t.trim()).filter(Boolean) : [],
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      setShowCreate(false);
      setNewNote({ title: "", content: "", folder: "General", tags: "" });
      toast({ title: "Note created!" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/notes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      toast({ title: "Note deleted" });
    },
  });

  const folders = ["All", ...Array.from(new Set(notes.map((n) => n.folder)))];
  const filtered = notes.filter((n) => {
    const matchesSearch = !search || n.title.toLowerCase().includes(search.toLowerCase()) || n.content.toLowerCase().includes(search.toLowerCase());
    const matchesFolder = folderFilter === "All" || n.folder === folderFilter;
    return matchesSearch && matchesFolder;
  });

  return (
    <AppLayout>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-foreground">Notes Library</h1>
            <p className="text-sm text-muted-foreground">{notes.length} notes across {folders.length - 1} folders</p>
          </div>
          <Button onClick={() => setShowCreate(true)} data-testid="button-create-note">
            <Plus className="w-4 h-4 mr-2" />New Note
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search-notes"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {folders.map((f) => (
              <button
                key={f}
                onClick={() => setFolderFilter(f)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                  folderFilter === f
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
                data-testid={`filter-folder-${f.toLowerCase()}`}
              >
                <Folder className="w-3.5 h-3.5" />
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Notes Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-44 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium text-foreground">No notes yet</p>
            <p className="text-sm text-muted-foreground mb-4">Create your first note to get started</p>
            <Button onClick={() => setShowCreate(true)}>
              <Plus className="w-4 h-4 mr-2" />Create Note
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((note) => (
              <div
                key={note.id}
                className="group relative flex flex-col p-4 rounded-xl bg-card border border-card-border hover:border-primary/40 hover:shadow-sm transition-all"
                data-testid={`card-note-${note.id}`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <Link href={`/notes/${note.id}`}>
                    <a className="font-semibold text-sm text-foreground hover:text-primary line-clamp-2 flex-1">{note.title}</a>
                  </Link>
                  <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => deleteMutation.mutate(note.id)}
                      className="p-1 rounded hover:bg-destructive/10 hover:text-destructive transition-colors"
                      data-testid={`button-delete-note-${note.id}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-3 flex-1 mb-3">
                  {note.content || "No content yet..."}
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="flex items-center gap-1 text-xs px-2 py-0.5 bg-accent rounded-full text-muted-foreground">
                      <Folder className="w-2.5 h-2.5" />{note.folder}
                    </span>
                    {(note.tags as string[])?.slice(0, 2).map((tag) => (
                      <span key={tag} className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded-full">
                        <Tag className="w-2.5 h-2.5 inline mr-0.5" />{tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    {note.isPublic ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                    <Clock className="w-3 h-3 ml-1" />
                    {new Date(note.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Note Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create New Note</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Note title"
              value={newNote.title}
              onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
              data-testid="input-note-title"
            />
            <Textarea
              placeholder="Write your note here..."
              value={newNote.content}
              onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
              rows={5}
              data-testid="input-note-content"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Folder</label>
                <Input
                  placeholder="General"
                  value={newNote.folder}
                  onChange={(e) => setNewNote({ ...newNote, folder: e.target.value })}
                  data-testid="input-note-folder"
                />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Tags (comma separated)</label>
                <Input
                  placeholder="ai, study, work"
                  value={newNote.tags}
                  onChange={(e) => setNewNote({ ...newNote, tags: e.target.value })}
                  data-testid="input-note-tags"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button
              onClick={() => createMutation.mutate(newNote)}
              disabled={!newNote.title || createMutation.isPending}
              data-testid="button-submit-note"
            >
              {createMutation.isPending ? "Creating..." : "Create Note"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
