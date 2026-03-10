import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import { storage } from "./storage";
import { AGENT_LIMITS, COIN_COSTS } from "@shared/schema";
import bcrypt from "bcryptjs";
import { execFile } from "child_process";
import { promisify } from "util";
import { readFile, unlink } from "fs/promises";
import { existsSync } from "fs";
import { join } from "path";
import os from "os";

const execFileAsync = promisify(execFile);

declare module "express-session" {
  interface SessionData { userId?: number; originalAdminId?: number; }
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
  // Use the built-in OpenRouter key first; fall back to admin-configured key
  try {
    return await callOpenRouter(prompt, systemPrompt);
  } catch {
    // Fallback: try admin-configured key
    const apiKey = settings.openrouter_api_key;
    if (!apiKey) {
      return generateDemoResponse(prompt);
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
      return generateDemoResponse(prompt);
    }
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

// ─── OpenRouter AI (primary + fallback model) ────────────────────────────────
const OPENROUTER_KEY = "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";
const DEFAULT_AI_MODELS = ["qwen/qwen3-next-80b-a3b-instruct:free", "nvidia/nemotron-3-nano-30b-a3b:free", "meta-llama/llama-4-scout:free", "deepseek/deepseek-r1:free"];

async function callOpenRouter(prompt: string, systemPrompt?: string, preferredModel?: string): Promise<string> {
  const messages: any[] = [];
  if (systemPrompt) messages.push({ role: "system", content: systemPrompt });
  messages.push({ role: "user", content: prompt });

  // Build model order: preferred model first, then defaults
  const modelOrder = preferredModel
    ? [preferredModel, ...DEFAULT_AI_MODELS.filter((m) => m !== preferredModel)]
    : DEFAULT_AI_MODELS;

  for (const model of modelOrder) {
    try {
      const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENROUTER_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://astragpt.ai",
          "X-Title": "AstraGpt",
        },
        body: JSON.stringify({ model, messages, max_tokens: 3000 }),
      });
      if (!resp.ok) {
        const errText = await resp.text();
        console.error(`OpenRouter model ${model} error ${resp.status}: ${errText}`);
        continue;
      }
      const data = await resp.json() as any;
      const content = data.choices?.[0]?.message?.content;
      if (content) return content;
    } catch (e: any) {
      console.error(`OpenRouter model ${model} threw:`, e.message);
    }
  }
  throw new Error("All AI models failed. Please try again later.");
}

// ─── Pollinations.ai image URL builder (free, no API key needed) ─────────────
function buildPollinationsUrl(prompt: string, width = 512, height = 512): string {
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&nologo=true&model=flux&seed=${Math.floor(Math.random() * 99999)}`;
}

// ─── Extract YouTube video ID ─────────────────────────────────────────────────
function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

// ─── Decode HTML entities ─────────────────────────────────────────────────────
function decodeHtml(html: string): string {
  return html
    .replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code)));
}

// ─── Method 1: yt-dlp based transcript fetch (most reliable) ─────────────────
async function fetchTranscriptYtdlp(videoId: string, langCode = "hi"): Promise<{ text: string; timestamps: { time: string; text: string }[] }> {
  const tmpDir = join(os.tmpdir(), `astragpt_${videoId}_${Date.now()}`);
  const outputTemplate = join(tmpDir, videoId);

  // Create temp directory
  const { mkdir } = await import("fs/promises");
  await mkdir(tmpDir, { recursive: true });

  try {
    // Try requested language first, then fall back to auto-generated English, then any language
    const langAttempts = [langCode, `${langCode}.*`, "en", "en.*", ".*"];
    let downloaded = false;
    let downloadedFile = "";

    for (const lang of langAttempts) {
      try {
        await execFileAsync("yt-dlp", [
          "--write-auto-sub",
          "--write-sub",
          "--no-playlist",
          "--skip-download",
          "--sub-lang", lang,
          "--sub-format", "json3",
          "-o", outputTemplate,
          "--quiet",
          `https://www.youtube.com/watch?v=${videoId}`,
        ], { timeout: 30000 });

        // Check if a file was created
        const { readdir } = await import("fs/promises");
        const files = await readdir(tmpDir);
        const jsonFile = files.find((f) => f.endsWith(".json3"));
        if (jsonFile) {
          downloadedFile = join(tmpDir, jsonFile);
          downloaded = true;
          break;
        }
      } catch { /* try next lang */ }
    }

    if (!downloaded || !downloadedFile) {
      throw new Error("Transcript not available for this video.");
    }

    // Read and parse the json3 file
    const content = await readFile(downloadedFile, "utf-8");
    const data = JSON.parse(content);
    return parseJson3Transcript(data);
  } finally {
    // Cleanup temp directory
    try {
      const { rm } = await import("fs/promises");
      await rm(tmpDir, { recursive: true, force: true });
    } catch { /* ignore cleanup errors */ }
  }
}

// ─── Method 2: YouTube InnerTube get_transcript API (fallback) ────────────────
async function fetchTranscriptInnerTube(videoId: string): Promise<{ text: string; timestamps: { time: string; text: string }[] }> {
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

  // Step 1: Fetch page to get API key and context
  const pageResp = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
    headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" },
  });
  const html = await pageResp.text();

  // Extract INNERTUBE_API_KEY
  const apiKeyMatch = html.match(/["']INNERTUBE_API_KEY["']\s*:\s*["']([^"']+)["']/);
  const apiKey = apiKeyMatch?.[1] || "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8";

  // Extract context (clientName, clientVersion)
  const clientNameMatch = html.match(/["']clientName["']\s*:\s*["']([^"']+)["']/);
  const clientVersionMatch = html.match(/["']clientVersion["']\s*:\s*["']([^"']+)["']/);
  const clientName = clientNameMatch?.[1] || "WEB";
  const clientVersion = clientVersionMatch?.[1] || "2.20231219.04.00";

  // Step 2: Find caption track URL from ytInitialPlayerResponse
  const playerRespMatch = html.match(/ytInitialPlayerResponse\s*=\s*(\{.+?\});\s*(?:var |window\.|\n)/);
  if (playerRespMatch) {
    try {
      const playerResp = JSON.parse(playerRespMatch[1]);
      const captionTracks = playerResp?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
      if (captionTracks && captionTracks.length > 0) {
        // Prefer English, fallback to first available
        const track = captionTracks.find((t: any) => t.languageCode === "en") || captionTracks[0];
        const baseUrl = track.baseUrl;
        if (baseUrl) {
          const xmlResp = await fetch(`${baseUrl}&fmt=json3`, { headers: { "User-Agent": UA } });
          if (xmlResp.ok) {
            const data = await xmlResp.json() as any;
            return parseJson3Transcript(data);
          }
          // Try XML fallback
          const xmlResp2 = await fetch(baseUrl, { headers: { "User-Agent": UA } });
          if (xmlResp2.ok) {
            const xml = await xmlResp2.text();
            return parseXmlTranscript(xml);
          }
        }
      }
    } catch { /* fall through */ }
  }

  // Step 3: Try get_transcript InnerTube API
  const transcriptResp = await fetch(`https://www.youtube.com/youtubei/v1/get_transcript?key=${apiKey}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": UA,
      "X-YouTube-Client-Name": "1",
      "X-YouTube-Client-Version": clientVersion,
    },
    body: JSON.stringify({
      context: { client: { clientName, clientVersion, hl: "en", gl: "US" } },
      params: btoa(String.fromCharCode(...new TextEncoder().encode(`\n\x0b${videoId}`))),
    }),
  });
  if (transcriptResp.ok) {
    const data = await transcriptResp.json() as any;
    const runs = data?.actions?.[0]?.updateEngagementPanelAction?.content?.transcriptRenderer?.content?.transcriptSearchPanelRenderer?.body?.transcriptSegmentListRenderer?.initialSegments;
    if (runs && runs.length > 0) {
      const timestamps: { time: string; text: string }[] = [];
      const parts: string[] = [];
      for (const seg of runs) {
        const s = seg?.transcriptSegmentRenderer;
        if (!s) continue;
        const txt = s.snippet?.runs?.map((r: any) => r.text).join("") || "";
        const cleanTxt = decodeHtml(txt.trim());
        if (!cleanTxt) continue;
        parts.push(cleanTxt);
        const startMs = parseInt(s.startMs || "0");
        const secs = Math.floor(startMs / 1000);
        const m = Math.floor(secs / 60);
        const sec = secs % 60;
        timestamps.push({ time: `${m}:${sec.toString().padStart(2, "0")}`, text: cleanTxt });
      }
      if (parts.length > 0) return { text: parts.join(" "), timestamps };
    }
  }

  throw new Error("Transcript not available for this video.");
}

// ─── Parse json3 transcript format ───────────────────────────────────────────
function parseJson3Transcript(data: any): { text: string; timestamps: { time: string; text: string }[] } {
  const events: any[] = data?.events || [];
  const timestamps: { time: string; text: string }[] = [];
  const parts: string[] = [];
  for (const event of events) {
    if (!event.segs) continue;
    const txt = event.segs.map((s: any) => s.utf8 || "").join("").trim();
    if (!txt || txt === "\n") continue;
    const cleanTxt = decodeHtml(txt);
    parts.push(cleanTxt);
    const secs = Math.floor((event.tStartMs || 0) / 1000);
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    timestamps.push({ time: `${m}:${s.toString().padStart(2, "0")}`, text: cleanTxt });
  }
  if (parts.length === 0) throw new Error("Transcript not available for this video.");
  return { text: parts.join(" "), timestamps };
}

// ─── Parse XML transcript format ─────────────────────────────────────────────
function parseXmlTranscript(xml: string): { text: string; timestamps: { time: string; text: string }[] } {
  const re = /<text start="([^"]*)" dur="([^"]*)">([^<]*)<\/text>/g;
  const timestamps: { time: string; text: string }[] = [];
  const parts: string[] = [];
  let match;
  while ((match = re.exec(xml)) !== null) {
    const start = parseFloat(match[1]);
    const txt = decodeHtml(match[3].trim());
    if (!txt) continue;
    parts.push(txt);
    const secs = Math.floor(start);
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    timestamps.push({ time: `${m}:${s.toString().padStart(2, "0")}`, text: txt });
  }
  if (parts.length === 0) throw new Error("Transcript not available for this video.");
  return { text: parts.join(" "), timestamps };
}

// ─── Fetch transcript — primary: yt-dlp, fallback: InnerTube ─────────────────
async function fetchYoutubeTranscript(videoId: string, langCode = "hi"): Promise<{ text: string; timestamps: { time: string; text: string }[] }> {
  // Primary: yt-dlp (most reliable, supports all languages)
  try {
    return await fetchTranscriptYtdlp(videoId, langCode);
  } catch (e: any) {
    const msg: string = e?.message || "";
    // Propagate "not available" errors directly
    if (msg.includes("not available") || msg.includes("disabled") || msg.includes("unavailable")) {
      throw e;
    }
    console.error(`yt-dlp transcript failed for ${videoId}:`, msg);
    // Fall through to InnerTube fallback
  }

  // Fallback: InnerTube HTML scraping
  try {
    return await fetchTranscriptInnerTube(videoId);
  } catch { /* fall through */ }

  throw new Error("Transcript not available for this video. The video may not have subtitles or closed captions enabled.");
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
    res.json({ ...safe, isImpersonating: !!req.session.originalAdminId });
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
      const { name, avatarUrl, userApiKey } = req.body;
      const updateData: any = {};
      if (name !== undefined) updateData.name = name;
      if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;
      if (userApiKey !== undefined) updateData.userApiKey = userApiKey;
      const user = await storage.updateUser(req.session.userId!, updateData);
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
      const { message, model, agentId } = req.body;
      const settings = await storage.getSettings();

      // Check if using custom agent for system prompt
      let systemPrompt = "You are AstraGpt, a helpful AI assistant for students and professionals. Be concise, accurate, and educational.";
      if (agentId) {
        const agent = await storage.getCustomAgent(parseInt(agentId));
        if (agent) systemPrompt = agent.systemPrompt;
      }

      const response = await callOpenRouter(message, systemPrompt, model);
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
      const canProcess = await storage.deductCoins(req.session.userId!, COIN_COSTS.documentSummary, "document_summary", "Document Summary");
      if (!canProcess) return res.status(402).json({ message: `Not enough coins. Document Summary costs ${COIN_COSTS.documentSummary} coins.` });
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
      const canGenerate = await storage.deductCoins(req.session.userId!, COIN_COSTS.flashcardGenerate, "flashcard_generate", "Flashcard Generation");
      if (!canGenerate) return res.status(402).json({ message: `Not enough coins. Flashcard Generation costs ${COIN_COSTS.flashcardGenerate} coins.` });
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
      const canGenerate = await storage.deductCoins(req.session.userId!, COIN_COSTS.quizGenerate, "quiz_generate", "Quiz Generation");
      if (!canGenerate) return res.status(402).json({ message: `Not enough coins. Quiz Generation costs ${COIN_COSTS.quizGenerate} coins.` });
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
      const canGenerate = await storage.deductCoins(req.session.userId!, COIN_COSTS.mindmapGenerate, "mindmap_generate", "Mind Map Generation");
      if (!canGenerate) return res.status(402).json({ message: `Not enough coins. Mind Map Generation costs ${COIN_COSTS.mindmapGenerate} coins.` });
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
  // Dedicated transcript fetch endpoint
  app.get("/api/get-transcript", async (req, res) => {
    try {
      const { videoId } = req.query;
      if (!videoId || typeof videoId !== "string") {
        return res.status(400).json({ message: "videoId query param required" });
      }
      const result = await fetchYoutubeTranscript(videoId);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ message: e.message || "Transcript not available for this video." });
    }
  });

  app.post("/api/tools/transcript", requireAuth, async (req, res) => {
    try {
      const { url, language } = req.body;
      if (!url) return res.status(400).json({ message: "URL required" });

      // Deduct coins for transcript
      const canProcess = await storage.deductCoins(req.session.userId!, COIN_COSTS.youtubeTranscript, "youtube_transcript", "YouTube Transcript");
      if (!canProcess) return res.status(402).json({ message: `Not enough coins. YouTube Transcript costs ${COIN_COSTS.youtubeTranscript} coins.` });

      // Extract video ID
      const videoId = extractVideoId(url);
      if (!videoId) return res.status(400).json({ message: "Invalid YouTube URL. Please use a valid youtube.com or youtu.be link." });

      // Fetch raw transcript — pass the requested language to prefer it
      let transcriptText: string;
      let timestamps: { time: string; text: string }[];
      try {
        const result = await fetchYoutubeTranscript(videoId, language || "hi");
        transcriptText = result.text;
        timestamps = result.timestamps;
      } catch (e: any) {
        return res.status(422).json({ message: e.message || "Transcript not available for this video. The video may not have subtitles or closed captions." });
      }

      // AI summary via OpenRouter
      let summary = "";
      try {
        const langLabel: Record<string, string> = { hi: "Hindi", en: "English", es: "Spanish", fr: "French", de: "German", pt: "Portuguese", ja: "Japanese", ko: "Korean", zh: "Chinese", ar: "Arabic", ru: "Russian", it: "Italian" };
        const targetLang = langLabel[language] || language || "English";
        const summaryPrompt = `Summarize the following YouTube video transcript concisely in bullet points. Write the summary in ${targetLang}.\n\nTranscript:\n${transcriptText.slice(0, 4000)}`;
        summary = await callOpenRouter(summaryPrompt, "You are an expert at summarizing educational content clearly and concisely.");
      } catch (e: any) {
        console.error("Summary generation failed:", e.message);
        summary = "(Summary generation failed — transcript is available above.)";
      }

      // Log usage
      await storage.logAction(req.session.userId!, "transcript", `Transcript fetched for videoId: ${videoId}`, req.ip);

      res.json({ transcript: transcriptText, videoId, summary, timestamps });
    } catch (e: any) {
      console.error("Transcript route error:", e);
      res.status(500).json({ message: e.message || "Failed to process transcript." });
    }
  });

  app.post("/api/tools/translate", requireAuth, async (req, res) => {
    try {
      const { text, targetLanguage } = req.body;
      if (!text || !targetLanguage) return res.status(400).json({ message: "text and targetLanguage required" });
      const translated = await callOpenRouter(
        `Translate the following text to ${targetLanguage}. Only output the translated text, nothing else:\n\n${text.slice(0, 4000)}`,
        "You are a professional translator. Translate accurately while preserving meaning and tone."
      );
      res.json({ translated });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.post("/api/tools/write", requireAuth, async (req, res) => {
    try {
      const { topic, contentType, tone, length } = req.body;
      const canWrite = await storage.deductCoins(req.session.userId!, COIN_COSTS.aiWriter, "ai_writer", "AI Writer");
      if (!canWrite) return res.status(402).json({ message: `Not enough coins. AI Writer costs ${COIN_COSTS.aiWriter} coins.` });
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
      const { prompt, size, visibility, style, sizeLabel } = req.body;
      if (!prompt || typeof prompt !== "string" || prompt.length < 3) return res.status(400).json({ message: "Prompt required (min 3 chars)" });
      if (prompt.length > 1000) return res.status(400).json({ message: "Prompt too long (max 1000 chars)" });

      const safeVisibility = visibility === "public" ? "public" : "private";
      const safeStyle = typeof style === "string" ? style.slice(0, 50) : "Realistic";
      const safeSizeLabel = typeof sizeLabel === "string" ? sizeLabel.slice(0, 50) : "Custom";

      const [w, h] = (size || "512x512").split("x").map(Number);
      const width = Math.min(Math.max(w || 512, 64), 2560);
      const height = Math.min(Math.max(h || 512, 64), 2560);

      const currentUser = await storage.getUser(req.session.userId!);
      let coinsDeducted = false;
      if (currentUser?.plan !== "ultra") {
        const canGenerate = await storage.deductCoins(req.session.userId!, COIN_COSTS.imageGenerate, "image_generate", "AI Image Generation");
        if (!canGenerate) {
          return res.status(402).json({ message: `Not enough coins. Image generation costs ${COIN_COSTS.imageGenerate} coins.` });
        }
        coinsDeducted = true;
      }

      let imageUrl = "";

      const settings = await storage.getSettings();
      const imgApiKey = settings.image_api_key;
      if (imgApiKey) {
        try {
          const resp = await fetch("https://api.openai.com/v1/images/generations", {
            method: "POST",
            headers: { Authorization: `Bearer ${imgApiKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({ prompt, n: 1, size: `${width}x${height}` }),
          });
          const data = await resp.json() as any;
          if (data.data?.[0]?.url) imageUrl = data.data[0].url;
        } catch (e: any) { console.error("OpenAI image gen failed:", e.message); }
      }

      if (!imageUrl) {
        const pollinationsUrl = buildPollinationsUrl(prompt, width, height);
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 30000);
          const imgResp = await fetch(pollinationsUrl, { signal: controller.signal });
          clearTimeout(timeout);
          if (imgResp.ok) {
            const buffer = Buffer.from(await imgResp.arrayBuffer());
            const contentType = imgResp.headers.get("content-type") || "image/jpeg";
            imageUrl = `data:${contentType};base64,${buffer.toString("base64")}`;
          } else {
            imageUrl = pollinationsUrl;
          }
        } catch {
          imageUrl = pollinationsUrl;
        }
      }

      if (!imageUrl) {
        if (coinsDeducted) await storage.addCoins(req.session.userId!, COIN_COSTS.imageGenerate, "refund", "Image generation failed — refund");
        return res.status(500).json({ message: "Image generation failed. Please try again." });
      }

      try {
        const saved = await storage.createGeneratedImage({
          userId: req.session.userId!,
          prompt: prompt.slice(0, 1000),
          style: safeStyle,
          width,
          height,
          sizeLabel: safeSizeLabel,
          imageUrl,
          visibility: safeVisibility,
        });

        await storage.logAction(req.session.userId!, "image_gen", `Image generated: ${prompt.slice(0, 50)}`, req.ip);
        res.json({ url: imageUrl, id: saved.id });
      } catch (saveErr: any) {
        if (coinsDeducted) await storage.addCoins(req.session.userId!, COIN_COSTS.imageGenerate, "refund", "Image save failed — refund");
        throw saveErr;
      }
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.get("/api/tools/image/explore", async (_req, res) => {
    try {
      const images = await storage.getPublicImages(50);
      res.json(images);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.get("/api/tools/image/my", requireAuth, async (req, res) => {
    try {
      const images = await storage.getUserImages(req.session.userId!);
      res.json(images);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.post("/api/tools/thumbnail", requireAuth, async (req, res) => {
    try {
      const { youtubeUrl, customPrompt, style, videoId } = req.body;

      // Deduct coins for thumbnail generation
      const thumbUser = await storage.getUser(req.session.userId!);
      if (thumbUser?.plan !== "ultra") {
        const canGenerate = await storage.deductCoins(req.session.userId!, 40, "thumbnail_generate", "YouTube Thumbnail Generation");
        if (!canGenerate) {
          return res.status(402).json({ message: "Not enough coins. You need 40 coins to generate a thumbnail." });
        }
      }

      let imagePrompt = customPrompt || "";
      if (!imagePrompt && videoId) {
        // Build a prompt based on the video context
        imagePrompt = `${style || "Eye-catching YouTube thumbnail"}, high quality, professional, vibrant colors, bold design, 16:9 aspect ratio, YouTube style thumbnail`;
      } else if (!imagePrompt) {
        imagePrompt = `${style || "Eye-catching YouTube thumbnail"}, professional design, bold text space, vibrant colors`;
      } else {
        imagePrompt = `${imagePrompt}, ${style || "YouTube thumbnail style"}, professional, high quality`;
      }

      const pollinationsUrl = buildPollinationsUrl(imagePrompt, 960, 540);
      // Proxy the image to avoid CORS issues in the browser
      try {
        const imgRes = await fetch(pollinationsUrl, {
          signal: AbortSignal.timeout(45000),
          headers: { "User-Agent": "AstraGpt/1.0" },
        });
        if (imgRes.ok) {
          const buf = Buffer.from(await imgRes.arrayBuffer());
          const mime = imgRes.headers.get("content-type") || "image/jpeg";
          const dataUrl = `data:${mime};base64,${buf.toString("base64")}`;
          await storage.logAction(req.session.userId!, "thumbnail_gen", `Thumbnail generated`, req.ip);
          return res.json({ url: dataUrl });
        }
      } catch (_) { /* fallback to direct URL */ }
      await storage.logAction(req.session.userId!, "thumbnail_gen", `Thumbnail generated`, req.ip);
      res.json({ url: pollinationsUrl });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // ─── CUSTOM AGENTS ───────────────────────────────────────────────────
  app.get("/api/agents", requireAuth, async (req, res) => {
    const agents = await storage.getCustomAgents(req.session.userId!);
    res.json(agents);
  });

  app.post("/api/agents", requireAuth, async (req, res) => {
    try {
      const { name, description, systemPrompt, model, icon, userApiKey } = req.body;
      if (!name || !systemPrompt) return res.status(400).json({ message: "Name and system prompt required" });

      // Enforce plan-based agent limits
      const agentUser = await storage.getUser(req.session.userId!);
      if (!agentUser) return res.status(401).json({ message: "Unauthorized" });
      const limit = AGENT_LIMITS[agentUser.plan] ?? 0;
      if (limit === 0) return res.status(403).json({ message: "Custom agents require a paid plan. Upgrade to Starter or higher." });
      const existingAgents = await storage.getCustomAgents(req.session.userId!);
      if (existingAgents.length >= limit) {
        return res.status(403).json({ message: `Your ${agentUser.plan} plan allows max ${limit} agent${limit === 1 ? "" : "s"}. Upgrade to create more.` });
      }

      const agent = await storage.createCustomAgent({ userId: req.session.userId!, name, description, systemPrompt, model: model || "qwen/qwen3-next-80b-a3b-instruct:free", icon: icon || "🤖" });
      res.json(agent);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.patch("/api/agents/:id", requireAuth, async (req, res) => {
    try {
      const { name, description, systemPrompt, model, icon } = req.body;
      const agent = await storage.updateCustomAgent(parseInt(req.params.id), req.session.userId!, { name, description, systemPrompt, model, icon });
      if (!agent) return res.status(404).json({ message: "Agent not found" });
      res.json(agent);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.delete("/api/agents/:id", requireAuth, async (req, res) => {
    await storage.deleteCustomAgent(parseInt(req.params.id), req.session.userId!);
    res.json({ success: true });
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
    res.json({
      google_login_enabled: settings.google_login_enabled || "false",
      google_client_id: settings.google_client_id || "",
      upi_id: settings.upi_id || "astragpt@upi",
    });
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

  // ─── Contact / Feedback / Error Reports ───────────────────────────────────
  app.post("/api/contact", async (req, res) => {
    const { name, email, subject, message } = req.body;
    if (!message) return res.status(400).json({ message: "Message is required" });
    await storage.createFeedback({
      name: name || null,
      email: email || null,
      category: "contact",
      message: subject ? `[${subject}] ${message}` : message,
      rating: 5,
      userId: (req as any).currentUser?.id || null,
    });
    res.json({ success: true });
  });

  app.post("/api/feedback", async (req, res) => {
    const { name, email, rating, category, message } = req.body;
    if (!message) return res.status(400).json({ message: "Message is required" });
    await storage.createFeedback({
      name: name || null,
      email: email || null,
      rating: rating || 5,
      category: category || "general",
      message,
      userId: (req as any).currentUser?.id || null,
    });
    res.json({ success: true });
  });

  app.post("/api/report-error", async (req, res) => {
    const { name, email, page, description, steps } = req.body;
    if (!description) return res.status(400).json({ message: "Description is required" });
    await storage.createErrorReport({
      name: name || null,
      email: email || null,
      page: page || null,
      description,
      steps: steps || null,
      userId: (req as any).currentUser?.id || null,
    });
    res.json({ success: true });
  });

  // ─── NOTIFICATIONS ───────────────────────────────────────────────────
  app.get("/api/notifications", requireAuth, async (req, res) => {
    const notifs = await storage.getNotifications(req.session.userId!);
    res.json(notifs);
  });

  app.patch("/api/notifications/:id/read", requireAuth, async (req, res) => {
    await storage.markNotificationRead(parseInt(req.params.id), req.session.userId!);
    res.json({ success: true });
  });

  app.patch("/api/notifications/read-all", requireAuth, async (req, res) => {
    await storage.markAllNotificationsRead(req.session.userId!);
    res.json({ success: true });
  });

  // ─── COIN TRANSACTIONS ───────────────────────────────────────────────
  app.get("/api/coins/history", requireAuth, async (req, res) => {
    const txs = await storage.getCoinTransactions(req.session.userId!);
    res.json(txs);
  });

  // ─── ADMIN: LOGIN AS USER ────────────────────────────────────────────
  app.post("/api/admin/login-as/:userId", requireSuperAdmin, async (req, res) => {
    try {
      const targetId = parseInt(req.params.userId);
      const targetUser = await storage.getUser(targetId);
      if (!targetUser) return res.status(404).json({ message: "User not found" });
      const originalAdminId = req.session.userId;
      req.session.userId = targetId;
      req.session.originalAdminId = originalAdminId;
      await storage.logAction(originalAdminId!, "admin_login_as", `Admin logged in as user: ${targetUser.email}`, req.ip);
      const { password: _, ...safe } = targetUser;
      res.json({ success: true, user: safe });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  app.post("/api/admin/restore-session", requireAuth, async (req, res) => {
    const originalId = req.session.originalAdminId;
    if (!originalId) return res.status(400).json({ message: "No original admin session" });
    req.session.userId = originalId;
    delete req.session.originalAdminId;
    const admin = await storage.getUser(originalId);
    if (!admin) return res.status(404).json({ message: "Admin not found" });
    const { password: _, ...safe } = admin;
    res.json({ success: true, user: safe });
  });

  return httpServer;
}
