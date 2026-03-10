import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import Navbar from "@/components/Navbar";
import { useUser } from "@/hooks/use-user";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Send, Loader2, MessageSquare, Plus, Trash2, Bot,
  User as UserIcon, Zap, AlertCircle
} from "lucide-react";
import type { Chat, ChatMessage } from "@shared/schema";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function ChatPage() {
  const { user, isLoading: userLoading } = useUser();
  const { toast } = useToast();
  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: chats = [], isLoading: chatsLoading } = useQuery<Chat[]>({
    queryKey: ["/api/chats"],
    enabled: !!user,
  });

  const { data: messages = [], isLoading: msgsLoading } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chats", activeChatId, "messages"],
    enabled: !!activeChatId,
  });

  const createChat = useMutation({
    mutationFn: async () => {
      const r = await apiRequest("POST", "/api/chats", { title: "New Chat" });
      return r.json() as Promise<Chat>;
    },
    onSuccess: (chat: Chat) => {
      queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
      setActiveChatId(chat.id);
    },
  });

  const deleteChat = useMutation({
    mutationFn: async (id: number) => { const r = await apiRequest("DELETE", `/api/chats/${id}`); return r.json(); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
      if (activeChatId) setActiveChatId(null);
    },
  });

  const sendMessage = useMutation({
    mutationFn: async ({ chatId, message }: { chatId: number; message: string }) => {
      const r = await apiRequest("POST", `/api/chats/${chatId}/messages`, { message });
      return r.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chats", activeChatId, "messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
    },
    onError: (err: any) => {
      toast({ title: "Failed to send message", description: err.message, variant: "destructive" });
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend() {
    if (!input.trim() || !user) return;
    let chatId = activeChatId;
    if (!chatId) {
      const chat = await createChat.mutateAsync();
      chatId = chat.id;
    }
    const msg = input.trim();
    setInput("");
    await sendMessage.mutateAsync({ chatId, message: msg });
  }

  if (!user && !userLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
          <div className="text-center max-w-md px-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-5">
              <MessageSquare className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-3">Login to Chat</h2>
            <p className="text-muted-foreground mb-6">Your chat history is saved and private to your account.</p>
            <div className="flex gap-3 justify-center">
              <Button asChild>
                <Link href="/login">Login</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/register">Sign Up Free</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <div className="flex flex-1 overflow-hidden h-[calc(100vh-4rem)]">
        {/* Sidebar */}
        <div className="w-64 border-r border-border/50 bg-card/30 flex flex-col shrink-0">
          <div className="p-3 border-b border-border/50">
            <Button
              onClick={() => { createChat.mutate(); }}
              className="w-full"
              size="sm"
              disabled={createChat.isPending}
              data-testid="button-new-chat"
            >
              <Plus className="w-3.5 h-3.5 mr-2" />
              New Chat
            </Button>
          </div>
          <ScrollArea className="flex-1 p-2">
            {chatsLoading ? (
              <div className="text-center py-6">
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground mx-auto" />
              </div>
            ) : chats.length === 0 ? (
              <div className="text-center py-8">
                <MessageSquare className="w-6 h-6 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">No chats yet</p>
              </div>
            ) : (
              <div className="space-y-1">
                {chats.map((chat) => (
                  <div
                    key={chat.id}
                    className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                      activeChatId === chat.id
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                    }`}
                    onClick={() => setActiveChatId(chat.id)}
                    data-testid={`chat-item-${chat.id}`}
                  >
                    <span className="text-xs truncate flex-1">{chat.title}</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteChat.mutate(chat.id); }}
                      className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all p-0.5"
                      data-testid={`button-delete-chat-${chat.id}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
          {user && (
            <div className="p-3 border-t border-border/50">
              <div className="flex items-center gap-2">
                <Avatar className="w-6 h-6">
                  <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                    {user.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{user.name}</p>
                  <Badge variant="secondary" className="text-xs px-1.5 py-0 capitalize">{user.plan}</Badge>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {!activeChatId ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center max-w-sm px-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Bot className="w-8 h-8 text-primary" />
                </div>
                <h2 className="text-xl font-bold text-foreground mb-2">Start a conversation</h2>
                <p className="text-sm text-muted-foreground mb-5">Ask anything — get AI-powered answers instantly.</p>
                <Button onClick={() => createChat.mutate()} data-testid="button-start-chat">
                  <Zap className="w-4 h-4 mr-2" />
                  New Conversation
                </Button>
              </div>
            </div>
          ) : (
            <>
              <ScrollArea className="flex-1 p-4">
                {msgsLoading ? (
                  <div className="text-center py-8">
                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground mx-auto" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center py-12">
                    <Bot className="w-8 h-8 text-muted-foreground/50 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">Send a message to start chatting</p>
                  </div>
                ) : (
                  <div className="space-y-5 max-w-2xl mx-auto">
                    {messages.map((msg) => (
                      <div key={msg.id} data-testid={`message-${msg.id}`}>
                        <div className="flex items-start gap-3 mb-3">
                          <Avatar className="w-7 h-7 shrink-0">
                            <AvatarFallback className="text-xs bg-secondary text-secondary-foreground">
                              <UserIcon className="w-3.5 h-3.5" />
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-muted-foreground mb-1">You</p>
                            <p className="text-sm text-foreground leading-relaxed bg-card rounded-lg px-3 py-2 border border-card-border inline-block max-w-full">
                              {msg.message}
                            </p>
                          </div>
                        </div>
                        {msg.response && (
                          <div className="flex items-start gap-3">
                            <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0">
                              <Bot className="w-3.5 h-3.5 text-primary-foreground" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-muted-foreground mb-1">AstraGpt</p>
                              <div className="text-sm text-foreground leading-relaxed prose prose-sm max-w-none">
                                <p className="whitespace-pre-wrap">{msg.response}</p>
                              </div>
                            </div>
                          </div>
                        )}
                        {msg.response === null && (
                          <div className="flex items-center gap-2 ml-10">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                            <span className="text-xs text-muted-foreground">Thinking...</span>
                          </div>
                        )}
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </ScrollArea>

              <div className="border-t border-border/50 p-4">
                <div className="max-w-2xl mx-auto">
                  <div className="flex items-end gap-3 bg-card rounded-xl border border-card-border p-3">
                    <Textarea
                      data-testid="input-chat-message"
                      placeholder="Message AstraGpt..."
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      className="flex-1 resize-none border-0 bg-transparent focus-visible:ring-0 text-sm min-h-0 max-h-32"
                      rows={1}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                    />
                    <Button
                      size="icon"
                      onClick={handleSend}
                      disabled={!input.trim() || sendMessage.isPending}
                      data-testid="button-send-message"
                    >
                      {sendMessage.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground text-center mt-2">Press Enter to send, Shift+Enter for new line</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
