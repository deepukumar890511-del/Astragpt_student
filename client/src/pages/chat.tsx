import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/use-user";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { AppLayout } from "@/components/AppLayout";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import type { Chat, ChatMessage } from "@shared/schema";
import { AI_MODELS, COIN_COSTS } from "@shared/schema";
import {
  Send, Plus, Trash2, MessageSquare, Sparkles,
  ChevronLeft, ChevronDown, Coins, Bot,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { Link } from "wouter";

interface OptimisticMessage {
  id: string;
  message: string;
  response: string | null;
  isPending: boolean;
}

interface StreamState {
  chatMsgId: number;
  displayed: string;
  full: string;
  done: boolean;
}

const ASTRAGPT_ICON = (
  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-600 via-primary to-indigo-500 flex items-center justify-center flex-shrink-0 shadow-sm">
    <span className="text-white font-bold text-xs">A</span>
  </div>
);

export default function ChatPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [optimisticMsg, setOptimisticMsg] = useState<OptimisticMessage | null>(null);
  const [showSidebar, setShowSidebar] = useState(false);
  const [selectedModel, setSelectedModel] = useState(AI_MODELS[0]);
  const [streaming, setStreaming] = useState<StreamState | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: chats = [] } = useQuery<Chat[]>({
    queryKey: ["/api/chats"],
    enabled: !!user,
  });

  const { data: messages = [], isLoading: msgsLoading } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chats", activeChatId, "messages"],
    enabled: !!activeChatId,
  });

  // Streaming animation — word by word
  useEffect(() => {
    if (!streaming || streaming.done) return;
    if (streaming.displayed === streaming.full) {
      setStreaming((s) => s ? { ...s, done: true } : null);
      return;
    }
    const words = streaming.full.split(" ");
    const displayedWords = streaming.displayed ? streaming.displayed.split(" ") : [];
    if (displayedWords.length >= words.length) {
      setStreaming((s) => s ? { ...s, done: true } : null);
      return;
    }
    const delay = Math.min(25, 300 / words.length);
    const t = setTimeout(() => {
      const nextWord = words[displayedWords.length];
      setStreaming((s) => s ? {
        ...s,
        displayed: s.displayed ? s.displayed + " " + nextWord : nextWord,
      } : null);
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, delay);
    return () => clearTimeout(t);
  }, [streaming]);

  const createChatMutation = useMutation({
    mutationFn: async (title?: string) => {
      const res = await apiRequest("POST", "/api/chats", { title: title || "New Chat" });
      return res.json();
    },
    onSuccess: (chat) => {
      queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
      setActiveChatId(chat.id);
    },
  });

  const deleteChatMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/chats/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
      setActiveChatId(null);
    },
  });

  const sendMutation = useMutation({
    mutationFn: async ({ msg, chatId }: { msg: string; chatId: number }) => {
      const res = await apiRequest("POST", `/api/chats/${chatId}/messages`, { message: msg, model: selectedModel.id });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/chats", activeChatId, "messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      setOptimisticMsg(null);
      if (data?.response) {
        setStreaming({ chatMsgId: data.id, displayed: "", full: data.response, done: false });
      }
    },
    onError: () => {
      setOptimisticMsg(null);
      toast({ title: "Failed to send message. Please try again.", variant: "destructive" });
    },
  });

  async function handleSend() {
    const msg = message.trim();
    if (!msg || sendMutation.isPending) return;

    setMessage("");
    const tempId = `opt-${Date.now()}`;
    setOptimisticMsg({ id: tempId, message: msg, response: null, isPending: true });

    let chatId = activeChatId;
    if (!chatId) {
      try {
        const chat = await createChatMutation.mutateAsync(msg.slice(0, 50));
        chatId = chat.id;
        setActiveChatId(chat.id);
      } catch {
        setOptimisticMsg(null);
        setMessage(msg);
        return;
      }
    }

    sendMutation.mutate({ msg, chatId });
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, optimisticMsg]);

  const SUGGESTIONS = [
    "Explain quantum computing simply",
    "Summarize machine learning concepts",
    "Generate study notes on photosynthesis",
    "Create a quiz about world history",
  ];

  if (!user) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center p-8">
            <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-foreground mb-2">Login to use AI Chat</h2>
            <p className="text-sm text-muted-foreground mb-4">Your chat history is saved and synced.</p>
            <Button asChild><Link href="/login"><a>Login</a></Link></Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex h-full overflow-hidden">
        {/* Desktop chat sidebar */}
        <aside className="flex-col w-60 border-r border-border bg-card/80 flex-shrink-0 hidden md:flex">
          <div className="p-3 border-b border-border">
            <Button
              onClick={() => { setActiveChatId(null); createChatMutation.mutate(); }}
              size="sm"
              className="w-full"
              data-testid="button-new-chat"
            >
              <Plus className="w-4 h-4 mr-1" />New Chat
            </Button>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-0.5">
              {chats.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">No chats yet</p>
              ) : (
                chats.map((chat) => (
                  <div
                    key={chat.id}
                    className={cn(
                      "group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors text-sm",
                      activeChatId === chat.id
                        ? "bg-primary/10 text-primary font-medium"
                        : "text-foreground hover:bg-accent"
                    )}
                    onClick={() => setActiveChatId(chat.id)}
                    data-testid={`chat-item-${chat.id}`}
                  >
                    <MessageSquare className="w-3.5 h-3.5 flex-shrink-0 opacity-70" />
                    <span className="flex-1 truncate">{chat.title}</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteChatMutation.mutate(chat.id); }}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/10 hover:text-destructive transition-all flex-shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </aside>

        {/* Mobile sidebar overlay */}
        {showSidebar && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div className="flex flex-col w-72 max-w-[85vw] bg-card border-r border-border shadow-2xl">
              <div className="p-3 border-b border-border flex items-center gap-2">
                <Button
                  onClick={() => { setActiveChatId(null); createChatMutation.mutate(); setShowSidebar(false); }}
                  size="sm"
                  className="flex-1"
                >
                  <Plus className="w-4 h-4 mr-1" />New Chat
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setShowSidebar(false)}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
              </div>
              <ScrollArea className="flex-1">
                <div className="p-2 space-y-0.5">
                  {chats.map((chat) => (
                    <div
                      key={chat.id}
                      className={cn(
                        "group flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors text-sm",
                        activeChatId === chat.id ? "bg-primary/10 text-primary font-medium" : "hover:bg-accent"
                      )}
                      onClick={() => { setActiveChatId(chat.id); setShowSidebar(false); }}
                    >
                      <MessageSquare className="w-3.5 h-3.5 flex-shrink-0 opacity-70" />
                      <span className="flex-1 truncate">{chat.title}</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
            <div className="flex-1 bg-black/40" onClick={() => setShowSidebar(false)} />
          </div>
        )}

        {/* Main chat area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Chat header */}
          <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border bg-card/50 flex-shrink-0">
            <button
              className="md:hidden p-1.5 rounded-lg hover:bg-accent transition-colors"
              onClick={() => setShowSidebar(true)}
              data-testid="button-open-chat-sidebar"
            >
              <MessageSquare className="w-4 h-4 text-muted-foreground" />
            </button>
            {ASTRAGPT_ICON}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">
                {activeChatId ? (chats.find((c) => c.id === activeChatId)?.title || "AstraGpt AI") : "AstraGpt AI"}
              </p>
              <p className="text-xs text-muted-foreground">AstraGpt AI Assistant</p>
            </div>

            {/* Model selector */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-7 text-xs gap-1 px-2" data-testid="button-model-selector">
                  <span className="truncate max-w-[80px]">{selectedModel.name}</span>
                  <ChevronDown className="w-3 h-3 flex-shrink-0" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {AI_MODELS.map((m) => (
                  <DropdownMenuItem
                    key={m.id}
                    onClick={() => setSelectedModel(m)}
                    className={cn("gap-2", selectedModel.id === m.id && "bg-primary/10 text-primary")}
                  >
                    <span className="flex-1 text-sm">{m.name}</span>
                    <Badge variant="secondary" className="text-xs py-0">{m.badge}</Badge>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Coin balance */}
            <div className="flex items-center gap-1 text-xs text-amber-500 font-medium bg-amber-500/10 rounded-full px-2 py-0.5">
              <Coins className="w-3 h-3" />
              <span>{user.coins ?? 0}</span>
            </div>
          </div>

          {/* Messages */}
          <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-4 scroll-smooth">
            {!activeChatId && !optimisticMsg ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center max-w-sm w-full">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-500/20 via-primary/20 to-indigo-500/20 flex items-center justify-center mx-auto mb-4 border border-primary/20">
                    <Sparkles className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-1">How can I help you?</h3>
                  <p className="text-sm text-muted-foreground mb-5">Ask me anything — concepts, summaries, ideas, quizzes, and more.</p>
                  <div className="grid grid-cols-1 gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => { setMessage(s); textareaRef.current?.focus(); }}
                        className="p-3 text-sm text-left rounded-xl border border-border hover:border-primary/50 hover:bg-primary/5 transition-colors text-muted-foreground hover:text-foreground"
                        data-testid={`suggestion-${s.slice(0, 20).replace(/\s+/g, "-").toLowerCase()}`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : msgsLoading ? (
              <div className="flex items-center justify-center h-24">
                <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="space-y-5 max-w-3xl mx-auto pb-2">
                {messages.map((msg) => (
                  <div key={msg.id} className="space-y-4">
                    {/* User message */}
                    <div className="flex items-end gap-2.5 justify-end">
                      <div className="max-w-[78%] bg-primary text-primary-foreground rounded-2xl rounded-br-sm px-4 py-2.5 text-sm shadow-sm" data-testid={`msg-user-${msg.id}`}>
                        {msg.message}
                      </div>
                      <Avatar className="w-7 h-7 flex-shrink-0">
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                          {user.avatarEmoji ? user.avatarEmoji : user.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                    {/* AI response */}
                    {msg.response && (
                      <div className="flex items-end gap-2.5">
                        {ASTRAGPT_ICON}
                        <div className="max-w-[78%] bg-card border border-border rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm" data-testid={`msg-ai-${msg.id}`}>
                          {streaming && streaming.chatMsgId === msg.id && !streaming.done
                            ? <MarkdownRenderer content={streaming.displayed || "▊"} />
                            : <MarkdownRenderer content={msg.response} />
                          }
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {/* Optimistic user message + typing indicator */}
                {optimisticMsg && (
                  <div className="space-y-4">
                    <div className="flex items-end gap-2.5 justify-end">
                      <div className="max-w-[78%] bg-primary text-primary-foreground rounded-2xl rounded-br-sm px-4 py-2.5 text-sm shadow-sm opacity-90">
                        {optimisticMsg.message}
                      </div>
                      <Avatar className="w-7 h-7 flex-shrink-0">
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                          {user.avatarEmoji ? user.avatarEmoji : user.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                    <div className="flex items-end gap-2.5">
                      {ASTRAGPT_ICON}
                      <div className="bg-card border border-border rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm" data-testid="typing-indicator">
                        <div className="flex gap-1.5 items-center h-5">
                          <span className="w-2 h-2 bg-primary/50 rounded-full animate-bounce" style={{ animationDelay: "0ms", animationDuration: "1s" }} />
                          <span className="w-2 h-2 bg-primary/50 rounded-full animate-bounce" style={{ animationDelay: "200ms", animationDuration: "1s" }} />
                          <span className="w-2 h-2 bg-primary/50 rounded-full animate-bounce" style={{ animationDelay: "400ms", animationDuration: "1s" }} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-3 sm:p-4 border-t border-border bg-background flex-shrink-0">
            <div className="max-w-3xl mx-auto">
              <div className="flex gap-2 items-end">
                <Textarea
                  ref={textareaRef}
                  placeholder="Message AstraGpt AI... (Enter to send, Shift+Enter for newline)"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={1}
                  className="resize-none flex-1 min-h-[44px] max-h-32 text-sm"
                  data-testid="input-chat-message"
                  disabled={sendMutation.isPending}
                />
                <Button
                  onClick={handleSend}
                  disabled={!message.trim() || sendMutation.isPending}
                  size="icon"
                  className="h-11 w-11 flex-shrink-0 bg-primary hover:bg-primary/90"
                  data-testid="button-send-message"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5 text-center">
                {COIN_COSTS.chatMessage} coin per message · {user.coins ?? 0} coins remaining
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
