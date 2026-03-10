import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import { storage } from "./storage";
import bcrypt from "bcryptjs";

declare module "express-session" {
  interface SessionData { userId?: number; }
}

// ─── Middleware ───────────────────────────────────────────────────────────────
function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) return res.status(401).json({ message: "Authentication required" });
  next();
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) return res.status(401).json({ message: "Authentication required" });
  const user = await storage.getUser(req.session.userId);
  if (!user || !["superadmin", "workspaceadmin", "agent", "supportuser"].includes(user.role)) {
    return res.status(403).json({ message: "Admin access required" });
  }
  (req as any).currentUser = user;
  next();
}

async function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) return res.status(401).json({ message: "Authentication required" });
  const user = await storage.getUser(req.session.userId);
  if (!user || user.role !== "superadmin") {
    return res.status(403).json({ message: "SuperAdmin access required" });
  }
  (req as any).currentUser = user;
  next();
}

// ─── AI Helper ───────────────────────────────────────────────────────────────
async function callAI(prompt: string, settings: Record<string, string>, systemPrompt?: string): Promise<string> {
  const apiKey = settings.openrouter_api_key;
  if (!apiKey) {
    return `[Demo mode — configure OpenRouter API key in admin settings for real AI]\n\n${generateDemoResponse(prompt)}`;
  }
  try {
    const messages: any[] = [];
    if (systemPrompt) messages.push({ role: "system", content: systemPrompt });
    messages.push({ role: "user", content: prompt });
    const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://astragpt.ai",
        "X-Title": "AstraGpt",
      },
      body: JSON.stringify({ model: "openai/gpt-3.5-turbo", messages, max_tokens: 3000 }),
    });
    if (!resp.ok) throw new Error(`AI API error: ${resp.status}`);
    const data = await resp.json() as any;
    return data.choices?.[0]?.message?.content || "No response";
  } catch (e: any) {
    throw new Error(e.message);
  }
}

function generateDemoResponse(prompt: string): string {
  const lower = prompt.toLowerCase();
  if (lower.includes("flashcard")) return "Q: What is AI?\nA: Artificial Intelligence - computer systems performing tasks that normally require human intelligence.\n\nQ: What is Machine Learning?\nA: A subset of AI that enables systems to learn from data automatically.\n\nQ: What is a Neural Network?\nA: A computing system inspired by biological neural networks in animal brains.";
  if (lower.includes("quiz")) return JSON.stringify([{ question: "What does AI stand for?", options: ["Artificial Intelligence", "Automated Interface", "Advanced Integration", "Analytical Input"], answer: "Artificial Intelligence", explanation: "AI stands for Artificial Intelligence." }, { question: "Who is known as the father of AI?", options: ["Alan Turing", "John McCarthy", "Elon Musk", "Bill Gates"], answer: "John McCarthy", explanation: "John McCarthy coined the term 'Artificial Intelligence' in 1956." }]);
  if (lower.includes("mind map") || lower.includes("mindmap")) return JSON.stringify({ id: "root", label: prompt.slice(0, 30), children: [{ id: "1", label: "Core Concepts", children: [{ id: "1a", label: "Definition" }, { id: "1b", label: "Principles" }] }, { id: "2", label: "Applications", children: [{ id: "2a", label: "Industry" }, { id: "2b", label: "Research" }] }, { id: "3", label: "Benefits", children: [{ id: "3a", label: "Efficiency" }, { id: "3b", label: "Innovation" }] }] });
  if (lower.includes("summary") || lower.includes("summarize")) return `Summary of the content:\n\nThe document covers key topics related to "${prompt.slice(0, 50)}". Main points include:\n\n1. Introduction and background\n2. Core concepts and definitions\n3. Key findings and insights\n4. Practical applications\n5. Conclusions and recommendations`;
  return `Here is a helpful response to your request about "${prompt.slice(0, 60)}":\n\nThis is a demonstration response. To enable real AI capabilities, please configure your OpenRouter API key in the Admin Panel → Settings.\n\nThe platform supports various AI models through OpenRouter including GPT-3.5, GPT-4, Claude, and more.`;
}

async function getYoutubeTranscript(videoUrl: string, language: string): Promise<{ transcript: string; videoTitle: string; timestamps: any[] }> {
  const match = videoUrl.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (!match) throw new Error("Invalid YouTube URL");
  const videoId = match[1];
  try {
    const resp = await fetch(`https://www.youtube.com/watch?v=${videoId}`, { headers: { "User-Agent": "Mozilla/5.0" } });
    const html = await resp.text();
    const titleMatch = html.match(/<title>(.*?)<\/title>/);
    const videoTitle = titleMatch ? titleMatch[1].replace(" - YouTube", "").trim() : "YouTube Video";
    const ttResp = await fetch(`https://www.youtube.com/api/timedtext?v=${videoId}&lang=${language}&fmt=json3`);
    if (ttResp.ok) {
      const ttData = await ttResp.json() as any;
      if (ttData?.events?.length > 0) {
        const timestamps: any[] = [];
        const lines: string[] = [];
        ttData.events.filter((e: any) => e.segs).forEach((e: any) => {
          const text = e.segs.map((s: any) => s.utf8).join("").trim();
          if (text) {
            lines.push(text);
            const secs = Math.floor((e.tStartMs || 0) / 1000);
            const m = Math.floor(secs / 60), s = secs % 60;
            timestamps.push({ time: `${m}:${s.toString().padStart(2, "0")}`, text });
          }
        });
        if (lines.join(" ").length > 50) return { transcript: lines.join(" "), videoTitle, timestamps };
      }
    }
    return { transcript: `[Demo transcript for "${videoTitle}"]\n\nThis video is about ${videoTitle}. The transcript could not be automatically extracted. Please ensure the video has subtitles enabled in ${language.toUpperCase()} language.\n\nVideo ID: ${videoId}`, videoTitle, timestamps: [] };
  } catch {
    throw new Error("Failed to fetch transcript");
  }
}

// ─── Register Routes ──────────────────────────────────────────────────────────
export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  const ConnectPgSimple = (await import("connect-pg-simple")).default;
  const pgSession = ConnectPgSimple(session);

  app.use(session({
    store: new pgSession({ conString: process.env.DATABASE_URL, tableName: "sessions", createTableIfMissing: true }),
    secret: process.env.SESSION_SECRET || "astragpt-secret-2024",
    resave: false, saveUninitialized: false,
    cookie: { secure: false, httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 },
  }));

  // ─── AUTH ────────────────────────────────────────────────────────────
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { name, email, password } = req.body;
      if (!name || !email || !password) return res.status(400).json({ message: "All fields required" });
      if (await storage.getUserByEmail(email)) return res.status(400).json({ message: "Email already registered" });
      const user = await storage.createUser({ name, email, password });
      req.session.userId = user.id;
      await storage.logAction(user.id, "register", `User registered: ${email}`, req.ip);
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await storage.getUserByEmail(email);
      if (!user || !user.password) return res.status(401).json({ message: "Invalid credentials" });
      if (user.isBanned) return res.status(403).json({ message: "Account banned" });
      if (!user.isActive) return res.status(403).json({ message: "Account deactivated" });
      const match = await bcrypt.compare(password, user.password);
      if (!match) return res.status(401).json({ message: "Invalid credentials" });
      req.session.userId = user.id;
      await storage.logAction(user.id, "login", `User logged in: ${email}`, req.ip);
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => res.json({ success: true }));
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: "Not authenticated" });
    const user = await storage.getUser(req.session.userId);
    if (!user) return res.status(401).json({ message: "User not found" });
    const { password: _, ...safe } = user;
    res.json(safe);
  });

  // ─── USER ────────────────────────────────────────────────────────────
  app.get("/api/user/stats", requireAuth, async (req, res) => {
    try {
      const stats = await storage.getUserStats(req.session.userId!);
      res.json(stats);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.patch("/api/user/profile", requireAuth, async (req, res) => {
    try {
      const { name } = req.body;
      const user = await storage.updateUser(req.session.userId!, { name });
      if (!user) return res.status(404).json({ message: "User not found" });
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.post("/api/user/change-password", requireAuth, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const user = await storage.getUser(req.session.userId!);
      if (!user || !user.password) return res.status(400).json({ message: "No password set" });
      const match = await bcrypt.compare(currentPassword, user.password);
      if (!match) return res.status(400).json({ message: "Current password incorrect" });
      await storage.updateUser(user.id, { password: newPassword } as any);
      res.json({ success: true });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // ─── CHATS ───────────────────────────────────────────────────────────
  app.get("/api/chats", requireAuth, async (req, res) => {
    const chats = await storage.getChats(req.session.userId!);
    res.json(chats);
  });

  app.post("/api/chats", requireAuth, async (req, res) => {
    const { title } = req.body;
    const chat = await storage.createChat(req.session.userId!, title);
    res.json(chat);
  });

  app.delete("/api/chats/:id", requireAuth, async (req, res) => {
    await storage.deleteChat(parseInt(req.params.id), req.session.userId!);
    res.json({ success: true });
  });

  app.get("/api/chats/:id/messages", requireAuth, async (req, res) => {
    const messages = await storage.getChatMessages(parseInt(req.params.id));
    res.json(messages);
  });

  app.post("/api/chats/:id/messages", requireAuth, async (req, res) => {
    try {
      const { message } = req.body;
      const settings = await storage.getSettings();
      const response = await callAI(message, settings, "You are AstraGpt, a helpful AI assistant for students and professionals. Be concise, accurate, and educational.");
      const msg = await storage.createChatMessage(parseInt(req.params.id), req.session.userId!, message, response);
      await storage.logAction(req.session.userId!, "chat_message", `Chat message sent`, req.ip);
      res.json(msg);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // ─── NOTES ───────────────────────────────────────────────────────────
  app.get("/api/notes", requireAuth, async (req, res) => {
    const list = await storage.getNotes(req.session.userId!);
    res.json(list);
  });

  app.get("/api/notes/:id", requireAuth, async (req, res) => {
    const note = await storage.getNote(parseInt(req.params.id), req.session.userId!);
    if (!note) return res.status(404).json({ message: "Note not found" });
    res.json(note);
  });

  app.post("/api/notes", requireAuth, async (req, res) => {
    try {
      const { title, content, folder, tags, sourceUrl, sourceType } = req.body;
      const note = await storage.createNote({ userId: req.session.userId!, title, content: content || "", folder: folder || "General", tags: tags || [], sourceUrl, sourceType });
      res.json(note);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.patch("/api/notes/:id", requireAuth, async (req, res) => {
    try {
      const note = await storage.updateNote(parseInt(req.params.id), req.session.userId!, req.body);
      if (!note) return res.status(404).json({ message: "Note not found" });
      res.json(note);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.delete("/api/notes/:id", requireAuth, async (req, res) => {
    await storage.deleteNote(parseInt(req.params.id), req.session.userId!);
    res.json({ success: true });
  });

  app.post("/api/notes/:id/summarize", requireAuth, async (req, res) => {
    try {
      const note = await storage.getNote(parseInt(req.params.id), req.session.userId!);
      if (!note) return res.status(404).json({ message: "Not found" });
      const settings = await storage.getSettings();
      const aiSummary = await callAI(`Summarize this note and generate a Q&A section:\n\n${note.content}`, settings);
      const qna = await callAI(`Generate 5 Q&A pairs from this note:\n\n${note.content}`, settings);
      const updated = await storage.updateNote(note.id, req.session.userId!, { aiSummary, aiQnA: qna });
      res.json(updated);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // ─── DOCUMENTS ───────────────────────────────────────────────────────
  app.get("/api/documents", requireAuth, async (req, res) => {
    const docs = await storage.getDocuments(req.session.userId!);
    res.json(docs);
  });

  app.post("/api/documents/upload", requireAuth, async (req, res) => {
    try {
      // Create a processing document entry
      const doc = await storage.createDocument({
        userId: req.session.userId!, name: "Uploaded Document",
        fileType: "pdf", status: "processing",
      });
      // Process with AI after small delay
      setTimeout(async () => {
        try {
          const settings = await storage.getSettings();
          const content = "This document has been uploaded. Due to server limitations, direct PDF parsing requires additional libraries. The content would normally be extracted and summarized here.";
          const summary = await callAI(`Write a professional summary for a document upload: ${content}`, settings);
          const sectionSummary = await callAI(`Create section-wise notes for: ${content}`, settings);
          const qnaList = await callAI(`Generate 5 Q&A pairs from: ${content}`, settings);
          await storage.updateDocument(doc.id, { summary, sectionSummary, qnaList, status: "ready", content });
        } catch { await storage.updateDocument(doc.id, { status: "failed" }); }
      }, 1000);
      res.json(doc);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.post("/api/documents/text", requireAuth, async (req, res) => {
    try {
      const { content } = req.body;
      if (!content) return res.status(400).json({ message: "Content required" });
      const doc = await storage.createDocument({
        userId: req.session.userId!, name: "Pasted Text",
        fileType: "text", content, status: "processing",
      });
      const settings = await storage.getSettings();
      const summary = await callAI(`Provide a concise summary of this text:\n\n${content.slice(0, 4000)}`, settings);
      const sectionSummary = await callAI(`Create structured section-wise notes from:\n\n${content.slice(0, 4000)}`, settings);
      const qnaList = await callAI(`Generate 5 Q&A pairs from:\n\n${content.slice(0, 4000)}`, settings);
      const updated = await storage.updateDocument(doc.id, { summary, sectionSummary, qnaList, status: "ready" });
      await storage.updateUser(req.session.userId!, { totalDocuments: undefined } as any);
      res.json(updated);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.delete("/api/documents/:id", requireAuth, async (req, res) => {
    await storage.deleteDocument(parseInt(req.params.id), req.session.userId!);
    res.json({ success: true });
  });

  // ─── FLASHCARDS ──────────────────────────────────────────────────────
  app.get("/api/flashcards", requireAuth, async (req, res) => {
    const cards = await storage.getFlashcards(req.session.userId!);
    res.json(cards);
  });

  app.post("/api/flashcards/generate", requireAuth, async (req, res) => {
    try {
      const { topic, title } = req.body;
      const settings = await storage.getSettings();
      const raw = await callAI(`Generate 10 flashcards for the topic: "${topic}". Format each card as:\nQ: [question]\nA: [answer]\n\nMake them educational and comprehensive.`, settings);
      const cards: any[] = [];
      const pairs = raw.split(/\n(?=Q:)/);
      for (const pair of pairs) {
        const qMatch = pair.match(/Q:\s*(.+)/);
        const aMatch = pair.match(/A:\s*([\s\S]+?)(?=\n|$)/);
        if (qMatch && aMatch) {
          cards.push({ front: qMatch[1].trim(), back: aMatch[1].trim() });
        }
      }
      if (cards.length === 0) {
        const lines = raw.split("\n").filter((l) => l.trim());
        for (let i = 0; i < lines.length - 1; i += 2) {
          cards.push({ front: lines[i].replace(/^Q[:.]?\s*/i, "").trim(), back: lines[i + 1].replace(/^A[:.]?\s*/i, "").trim() });
        }
      }
      const deck = await storage.createFlashcard({
        userId: req.session.userId!, title: title || `${topic} Cards`,
        cards: cards.length > 0 ? cards : [{ front: "What is " + topic + "?", back: raw.slice(0, 200) }],
      });
      res.json(deck);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.delete("/api/flashcards/:id", requireAuth, async (req, res) => {
    await storage.deleteFlashcard(parseInt(req.params.id), req.session.userId!);
    res.json({ success: true });
  });

  // ─── QUIZZES ─────────────────────────────────────────────────────────
  app.get("/api/quizzes", requireAuth, async (req, res) => {
    const list = await storage.getQuizzes(req.session.userId!);
    res.json(list);
  });

  app.post("/api/quizzes/generate", requireAuth, async (req, res) => {
    try {
      const { topic, title } = req.body;
      const settings = await storage.getSettings();
      const raw = await callAI(`Generate exactly 5 multiple choice quiz questions about "${topic}". Respond ONLY with a valid JSON array in this exact format (no extra text):\n[\n  {\n    "question": "...",\n    "options": ["A", "B", "C", "D"],\n    "answer": "A",\n    "explanation": "..."\n  }\n]`, settings);
      let questions: any[] = [];
      try {
        const jsonMatch = raw.match(/\[[\s\S]*\]/);
        questions = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
      } catch {
        questions = [{ question: `What is the main concept of ${topic}?`, options: ["Option A", "Option B", "Option C", "Option D"], answer: "Option A", explanation: "This is a demo quiz. Configure AI to get real questions." }];
      }
      const quiz = await storage.createQuiz({ userId: req.session.userId!, title: title || `${topic} Quiz`, questions });
      res.json(quiz);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.delete("/api/quizzes/:id", requireAuth, async (req, res) => {
    await storage.deleteQuiz(parseInt(req.params.id), req.session.userId!);
    res.json({ success: true });
  });

  // ─── MIND MAPS ───────────────────────────────────────────────────────
  app.get("/api/mindmaps", requireAuth, async (req, res) => {
    const maps = await storage.getMindMaps(req.session.userId!);
    res.json(maps);
  });

  app.post("/api/mindmaps/generate", requireAuth, async (req, res) => {
    try {
      const { topic, title } = req.body;
      const settings = await storage.getSettings();
      const raw = await callAI(`Create a mind map for "${topic}". Respond ONLY with valid JSON (no extra text) in this exact format:\n{"id":"root","label":"${topic}","children":[{"id":"1","label":"subtopic1","children":[{"id":"1a","label":"detail1"},{"id":"1b","label":"detail2"}]},{"id":"2","label":"subtopic2","children":[{"id":"2a","label":"detail3"}]}]}`, settings);
      let mapData: any;
      try {
        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        mapData = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
      } catch { mapData = null; }
      if (!mapData) {
        mapData = { id: "root", label: topic, children: [{ id: "1", label: "Overview", children: [{ id: "1a", label: "Definition" }, { id: "1b", label: "Key Points" }] }, { id: "2", label: "Applications", children: [{ id: "2a", label: "Use Case 1" }, { id: "2b", label: "Use Case 2" }] }, { id: "3", label: "Resources", children: [{ id: "3a", label: "Books" }, { id: "3b", label: "Courses" }] }] };
      }
      const map = await storage.createMindMap({ userId: req.session.userId!, title: title || `${topic} Mind Map`, mapData });
      res.json(map);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.delete("/api/mindmaps/:id", requireAuth, async (req, res) => {
    await storage.deleteMindMap(parseInt(req.params.id), req.session.userId!);
    res.json({ success: true });
  });

  // ─── TOOLS ───────────────────────────────────────────────────────────
  app.post("/api/tools/transcript", async (req, res) => {
    try {
      const { url, language } = req.body;
      if (!url) return res.status(400).json({ message: "URL required" });
      if (language !== "hi" && !req.session.userId) {
        return res.status(401).json({ message: "Login required for non-Hindi transcripts" });
      }
      const { transcript, videoTitle, timestamps } = await getYoutubeTranscript(url, language || "hi");
      const settings = await storage.getSettings();
      const summary = await callAI(`Summarize this YouTube video transcript in bullet points:\n\n${transcript.slice(0, 3000)}`, settings);
      if (req.session.userId) {
        await storage.updateUser(req.session.userId, { totalSummaries: undefined } as any);
        await storage.logAction(req.session.userId, "transcript", `Generated transcript for: ${videoTitle}`, req.ip);
      }
      res.json({ transcript, videoTitle, summary, timestamps });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.post("/api/tools/write", requireAuth, async (req, res) => {
    try {
      const { topic, contentType, tone, length } = req.body;
      const lengthMap: any = { short: 300, medium: 600, long: 1200 };
      const words = lengthMap[length] || 600;
      const settings = await storage.getSettings();
      const content = await callAI(`Write a ${tone} ${contentType} about: ${topic}\n\nTarget length: approximately ${words} words.`, settings);
      await storage.logAction(req.session.userId!, "ai_write", `AI Writer used: ${contentType}`, req.ip);
      res.json({ content });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.post("/api/tools/image", requireAuth, async (req, res) => {
    try {
      const { prompt, size } = req.body;
      const settings = await storage.getSettings();
      const imgApiKey = settings.image_api_key;
      if (!imgApiKey) {
        return res.json({ url: null, message: "Configure image API key in admin settings" });
      }
      const resp = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: { Authorization: `Bearer ${imgApiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, n: 1, size: size || "512x512" }),
      });
      const data = await resp.json() as any;
      res.json({ url: data.data?.[0]?.url || null });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.post("/api/tools/detect", requireAuth, async (req, res) => {
    try {
      const { text } = req.body;
      const settings = await storage.getSettings();
      const result = await callAI(`Analyze if this text was written by AI or a human. Give a percentage score and explanation:\n\n${text}`, settings);
      res.json({ result });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // ─── PAYMENTS ────────────────────────────────────────────────────────
  app.post("/api/payments", requireAuth, async (req, res) => {
    try {
      const { plan, amount, utrNumber } = req.body;
      if (!plan || !amount || !utrNumber) return res.status(400).json({ message: "All fields required" });
      const payment = await storage.createPayment({ userId: req.session.userId!, plan, amount, utrNumber });
      await storage.logAction(req.session.userId!, "payment", `Payment submitted: ${plan} ₹${amount}`, req.ip);
      res.json(payment);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.get("/api/payments/my", requireAuth, async (req, res) => {
    const payments = await storage.getUserPayments(req.session.userId!);
    res.json(payments);
  });

  // ─── SETTINGS ────────────────────────────────────────────────────────
  app.get("/api/settings/public", async (req, res) => {
    const settings = await storage.getSettings();
    res.json({ google_login_enabled: settings.google_login_enabled || "false", upi_id: settings.upi_id || "astragpt@upi" });
  });

  // ─── ADMIN ───────────────────────────────────────────────────────────
  app.get("/api/admin/stats", requireAdmin, async (req, res) => {
    const stats = await storage.getGlobalStats();
    res.json(stats);
  });

  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    const users = await storage.getAllUsers();
    res.json(users.map(({ password: _, ...u }) => u));
  });

  app.patch("/api/admin/users/:id", requireAdmin, async (req, res) => {
    try {
      const user = await storage.updateUser(parseInt(req.params.id), req.body);
      if (!user) return res.status(404).json({ message: "User not found" });
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.post("/api/admin/users/:id/ban", requireAdmin, async (req, res) => {
    const user = await storage.updateUser(parseInt(req.params.id), { isBanned: true });
    if (!user) return res.status(404).json({ message: "Not found" });
    const { password: _, ...safe } = user;
    res.json(safe);
  });

  app.post("/api/admin/users/:id/unban", requireAdmin, async (req, res) => {
    const user = await storage.updateUser(parseInt(req.params.id), { isBanned: false });
    if (!user) return res.status(404).json({ message: "Not found" });
    const { password: _, ...safe } = user;
    res.json(safe);
  });

  app.get("/api/admin/payments", requireAdmin, async (req, res) => {
    const payments = await storage.getPayments();
    res.json(payments);
  });

  app.patch("/api/admin/payments/:id", requireAdmin, async (req, res) => {
    try {
      const { status, adminNote } = req.body;
      const payment = await storage.updatePaymentStatus(parseInt(req.params.id), status, adminNote);
      await storage.logAction((req as any).currentUser?.id, "payment_review", `Payment ${status}: ID ${req.params.id}`, req.ip);
      res.json(payment);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.get("/api/admin/settings", requireAdmin, async (req, res) => {
    const settings = await storage.getSettings();
    res.json(settings);
  });

  app.post("/api/admin/settings", requireAdmin, async (req, res) => {
    try {
      for (const [key, value] of Object.entries(req.body)) {
        await storage.setSetting(key, String(value));
      }
      res.json({ success: true });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.get("/api/admin/api-modules", requireAdmin, async (req, res) => {
    const modules = await storage.getApiModules();
    res.json(modules);
  });

  app.post("/api/admin/api-modules", requireAdmin, async (req, res) => {
    const m = await storage.createApiModule(req.body);
    res.json(m);
  });

  app.patch("/api/admin/api-modules/:id", requireAdmin, async (req, res) => {
    const m = await storage.updateApiModule(parseInt(req.params.id), req.body);
    res.json(m);
  });

  app.delete("/api/admin/api-modules/:id", requireAdmin, async (req, res) => {
    await storage.deleteApiModule(parseInt(req.params.id));
    res.json({ success: true });
  });

  app.get("/api/admin/feature-toggles", requireAdmin, async (req, res) => {
    const toggles = await storage.getFeatureToggles();
    res.json(toggles);
  });

  app.patch("/api/admin/feature-toggles/:key", requireAdmin, async (req, res) => {
    const { isEnabled } = req.body;
    await storage.updateFeatureToggle(req.params.key, isEnabled);
    res.json({ success: true });
  });

  app.get("/api/admin/workspaces", requireAdmin, async (req, res) => {
    const ws = await storage.getAllWorkspaces();
    res.json(ws);
  });

  app.post("/api/admin/workspaces", requireAdmin, async (req, res) => {
    const ws = await storage.createWorkspace({ ...req.body, ownerId: (req as any).currentUser?.id });
    res.json(ws);
  });

  app.delete("/api/admin/workspaces/:id", requireAdmin, async (req, res) => {
    await storage.deleteWorkspace(parseInt(req.params.id));
    res.json({ success: true });
  });

  app.get("/api/admin/logs", requireAdmin, async (req, res) => {
    const logs = await storage.getUsageLogs(200);
    res.json(logs);
  });

  return httpServer;
}
