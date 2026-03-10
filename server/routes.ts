import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import { storage, db } from "./storage";
import bcrypt from "bcryptjs";
import { sessions } from "@shared/schema";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) return res.status(401).json({ message: "Authentication required" });
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) return res.status(401).json({ message: "Authentication required" });
  storage.getUser(req.session.userId).then((user) => {
    if (!user || (user.role !== "admin" && user.role !== "agent")) {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  });
}

function requireAdminOnly(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) return res.status(401).json({ message: "Authentication required" });
  storage.getUser(req.session.userId).then((user) => {
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Admin-only access required" });
    }
    next();
  });
}

async function callAI(prompt: string, settings: Record<string, string>): Promise<string> {
  const apiKey = settings.openrouter_api_key;
  if (!apiKey) {
    return `[AI response - configure OpenRouter API key in admin settings to enable real AI responses]\n\nYour prompt was: "${prompt.slice(0, 100)}..."`;
  }

  try {
    const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://astragpt.ai",
        "X-Title": "AstraGpt",
      },
      body: JSON.stringify({
        model: "openai/gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 2000,
      }),
    });
    if (!resp.ok) throw new Error(`AI API error: ${resp.status}`);
    const data = await resp.json() as any;
    return data.choices?.[0]?.message?.content || "No response from AI";
  } catch (e: any) {
    throw new Error(e.message || "Failed to get AI response");
  }
}

async function getYoutubeTranscript(videoUrl: string, language: string): Promise<{ transcript: string; videoTitle: string }> {
  const videoIdMatch = videoUrl.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (!videoIdMatch) throw new Error("Invalid YouTube URL. Please paste a valid YouTube video link.");
  const videoId = videoIdMatch[1];

  try {
    const resp = await fetch(
      `https://www.youtube.com/watch?v=${videoId}`,
      { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" } }
    );
    const html = await resp.text();
    const titleMatch = html.match(/<title>(.*?)<\/title>/);
    const videoTitle = titleMatch ? titleMatch[1].replace(" - YouTube", "").trim() : "YouTube Video";

    const timedTextUrl = `https://www.youtube.com/api/timedtext?v=${videoId}&lang=${language}&fmt=json3`;
    const ttResp = await fetch(timedTextUrl);

    if (ttResp.ok) {
      const ttData = await ttResp.json() as any;
      if (ttData?.events?.length > 0) {
        const lines = ttData.events
          .filter((e: any) => e.segs)
          .map((e: any) => e.segs.map((s: any) => s.utf8).join("").trim())
          .filter((l: string) => l.length > 0);
        const transcript = lines.join(" ");
        if (transcript.length > 50) {
          return { transcript, videoTitle };
        }
      }
    }

    return {
      transcript: `[Demo Transcript - Video: ${videoTitle}]\n\nThis is a demo transcript for video ID: ${videoId}.\n\nTo get real transcripts, the system needs access to YouTube's transcript API. The video "${videoTitle}" has been detected.\n\nLanguage requested: ${language}\n\nNote: Some videos may not have transcripts available in all languages.`,
      videoTitle,
    };
  } catch (e: any) {
    throw new Error("Failed to fetch transcript. Please check the URL and try again.");
  }
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  const ConnectPgSimple = (await import("connect-pg-simple")).default;
  const pgSession = ConnectPgSimple(session);

  app.use(session({
    store: new pgSession({
      conString: process.env.DATABASE_URL,
      tableName: "sessions",
      createTableIfMissing: true,
    }),
    secret: process.env.SESSION_SECRET || "astragpt-secret-2024",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 },
  }));

  // AUTH ROUTES
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { name, email, password } = req.body;
      if (!name || !email || !password) return res.status(400).json({ message: "All fields required" });
      const existing = await storage.getUserByEmail(email);
      if (existing) return res.status(400).json({ message: "Email already registered" });
      const user = await storage.createUser({ name, email, password });
      req.session.userId = user.id;
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) return res.status(400).json({ message: "Email and password required" });
      const user = await storage.getUserByEmail(email);
      if (!user) return res.status(401).json({ message: "Invalid email or password" });
      if (!user.password) return res.status(401).json({ message: "This account uses Google login" });
      const match = await bcrypt.compare(password, user.password);
      if (!match) return res.status(401).json({ message: "Invalid email or password" });
      req.session.userId = user.id;
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) return res.status(401).json(null);
    const user = await storage.getUser(req.session.userId);
    if (!user) return res.status(401).json(null);
    const { password: _, ...safeUser } = user;
    res.json(safeUser);
  });

  // Google OAuth
  app.get("/api/auth/google", async (req, res) => {
    const settings = await storage.getAllSettings();
    if (settings.google_login_enabled !== "true" || !settings.google_client_id) {
      return res.redirect("/login?error=google_disabled");
    }
    const params = new URLSearchParams({
      client_id: settings.google_client_id,
      redirect_uri: `${req.protocol}://${req.get("host")}/api/auth/google/callback`,
      response_type: "code",
      scope: "openid email profile",
    });
    res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
  });

  app.get("/api/auth/google/callback", async (req, res) => {
    try {
      const { code } = req.query as { code: string };
      const settings = await storage.getAllSettings();
      if (!settings.google_client_id || !settings.google_client_secret) {
        return res.redirect("/login?error=google_config");
      }
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          client_id: settings.google_client_id,
          client_secret: settings.google_client_secret,
          redirect_uri: `${req.protocol}://${req.get("host")}/api/auth/google/callback`,
          grant_type: "authorization_code",
        }),
      });
      const tokenData = await tokenRes.json() as any;
      const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const profile = await profileRes.json() as any;

      let user = await storage.getUserByGoogleId(profile.id);
      if (!user) {
        const emailUser = await storage.getUserByEmail(profile.email);
        if (emailUser) {
          user = emailUser;
        } else {
          user = await storage.createUser({
            name: profile.name,
            email: profile.email,
            googleId: profile.id,
          });
        }
      }
      req.session.userId = user.id;
      res.redirect("/dashboard");
    } catch (e: any) {
      res.redirect("/login?error=google_failed");
    }
  });

  // PUBLIC SETTINGS
  app.get("/api/settings/public", async (req, res) => {
    const settings = await storage.getAllSettings();
    const publicKeys = ["google_login_enabled", "google_client_id", "upi_id"];
    const pub: Record<string, string> = {};
    publicKeys.forEach((k) => { if (settings[k]) pub[k] = settings[k]; });
    res.json(pub);
  });

  // TOOLS - Transcript (free for Hindi, login for others)
  app.post("/api/tools/transcript", async (req, res) => {
    try {
      const { videoUrl, language } = req.body;
      if (!videoUrl) return res.status(400).json({ message: "Video URL required" });

      const lang = language || "hi";
      if (lang !== "hi" && !req.session.userId) {
        return res.status(401).json({ message: "Login required for this language" });
      }

      const result = await getYoutubeTranscript(videoUrl, lang);
      res.json(result);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // TOOLS - Summarizer
  app.post("/api/tools/summarize", requireAuth, async (req, res) => {
    try {
      const { input } = req.body;
      const settings = await storage.getAllSettings();
      let content = input;
      
      if (input.includes("youtube.com") || input.includes("youtu.be")) {
        try {
          const t = await getYoutubeTranscript(input, "en");
          content = `Video: ${t.videoTitle}\n\nTranscript:\n${t.transcript.slice(0, 3000)}`;
        } catch {}
      }

      const summary = await callAI(
        `Please provide a comprehensive summary of the following content. Include key points, main topics, and important insights:\n\n${content}`,
        settings
      );
      res.json({ summary, output: summary });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // TOOLS - Script Generator
  app.post("/api/tools/script", requireAuth, async (req, res) => {
    try {
      const { input } = req.body;
      const settings = await storage.getAllSettings();
      const script = await callAI(
        `Create a detailed, engaging YouTube video script for the following topic: "${input}"\n\nInclude: catchy intro hook, main content sections, transitions, calls-to-action, and outro. Format it clearly with section headers.`,
        settings
      );
      res.json({ script, output: script });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // TOOLS - Writer
  app.post("/api/tools/write", requireAuth, async (req, res) => {
    try {
      const { input } = req.body;
      const settings = await storage.getAllSettings();
      const content = await callAI(input, settings);
      res.json({ content, output: content });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // TOOLS - Image (returns placeholder for now)
  app.post("/api/tools/image", requireAuth, async (req, res) => {
    try {
      const { input } = req.body;
      const encoded = encodeURIComponent(input.slice(0, 100));
      const imageUrl = `https://picsum.photos/seed/${Date.now()}/1280/720`;
      res.json({ imageUrl });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // CHATS
  app.get("/api/chats", requireAuth, async (req, res) => {
    const userChats = await storage.getChatsByUser(req.session.userId!);
    res.json(userChats);
  });

  app.post("/api/chats", requireAuth, async (req, res) => {
    const { title } = req.body;
    const chat = await storage.createChat(req.session.userId!, title || "New Chat");
    res.json(chat);
  });

  app.delete("/api/chats/:id", requireAuth, async (req, res) => {
    await storage.deleteChat(parseInt(req.params.id as string), req.session.userId!);
    res.json({ success: true });
  });

  app.delete("/api/chats", requireAuth, async (req, res) => {
    await storage.clearUserChats(req.session.userId!);
    res.json({ success: true });
  });

  app.get("/api/chats/:id/messages", requireAuth, async (req, res) => {
    const messages = await storage.getMessagesByChat(parseInt(req.params.id as string));
    res.json(messages);
  });

  app.post("/api/chats/:id/messages", requireAuth, async (req, res) => {
    try {
      const { message } = req.body;
      if (!message) return res.status(400).json({ message: "Message required" });
      const chatId = parseInt(req.params.id as string);

      const msg = await storage.createMessage({
        chatId,
        userId: req.session.userId!,
        message,
        response: undefined,
      });

      const settings = await storage.getAllSettings();
      const user = await storage.getUser(req.session.userId!);
      
      const history = await storage.getMessagesByChat(chatId);
      const recentHistory = history.slice(-10);
      
      const prompt = recentHistory.length > 1
        ? `Previous conversation:\n${recentHistory.slice(0, -1).map((m) => `User: ${m.message}\nAssistant: ${m.response || ""}`).join("\n")}\n\nUser: ${message}`
        : message;

      const response = await callAI(prompt, settings);
      await storage.updateMessageResponse(msg.id, response);

      const updatedMsg = { ...msg, response };
      res.json(updatedMsg);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // PAYMENTS
  app.post("/api/payments", requireAuth, async (req, res) => {
    try {
      const { plan, amount, utrNumber } = req.body;
      if (!plan || !amount || !utrNumber) return res.status(400).json({ message: "All fields required" });
      const payment = await storage.createPayment({
        userId: req.session.userId!,
        plan,
        amount: parseInt(amount),
        utrNumber,
      });
      res.json(payment);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/payments/my", requireAuth, async (req, res) => {
    const p = await storage.getPaymentsByUser(req.session.userId!);
    res.json(p);
  });

  // ADMIN ROUTES
  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    const allUsers = await storage.getAllUsers();
    const safe = allUsers.map(({ password: _, ...u }) => u);
    res.json(safe);
  });

  app.patch("/api/admin/users/:id/role", requireAdminOnly, async (req, res) => {
    try {
      const { role } = req.body;
      const user = await storage.updateUserRole(parseInt(req.params.id as string), role);
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/admin/payments", requireAdmin, async (req, res) => {
    const p = await storage.getAllPayments();
    res.json(p);
  });

  app.patch("/api/admin/payments/:id", requireAdmin, async (req, res) => {
    try {
      const { status, adminNote } = req.body;
      const payment = await storage.updatePaymentStatus(parseInt(req.params.id as string), status, adminNote);
      
      if (status === "approved") {
        await storage.updateUserPlan(payment.userId, payment.plan);
      }
      
      res.json(payment);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ADMIN SETTINGS
  app.post("/api/admin/settings", requireAdminOnly, async (req, res) => {
    try {
      const { key, value } = req.body;
      await storage.setSetting(key, value);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/admin/settings", requireAdminOnly, async (req, res) => {
    const settings = await storage.getAllSettings();
    res.json(settings);
  });

  // ADMIN API MODULES
  app.get("/api/admin/api-modules", requireAdminOnly, async (req, res) => {
    const modules = await storage.getAllApiModules();
    res.json(modules);
  });

  app.post("/api/admin/api-modules", requireAdminOnly, async (req, res) => {
    try {
      const mod = await storage.createApiModule(req.body);
      res.json(mod);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/admin/api-modules/:id", requireAdminOnly, async (req, res) => {
    try {
      const mod = await storage.updateApiModule(parseInt(req.params.id as string), req.body);
      res.json(mod);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/admin/api-modules/:id", requireAdminOnly, async (req, res) => {
    try {
      await storage.deleteApiModule(parseInt(req.params.id as string));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  return httpServer;
}
