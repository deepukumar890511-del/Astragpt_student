import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, serial, pgEnum, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const roleEnum = pgEnum("user_role", ["superadmin", "workspaceadmin", "supportuser", "agent", "teacher", "user"]);
export const planEnum = pgEnum("subscription_plan", ["free", "basic", "pro", "premium", "ultra"]);
export const paymentStatusEnum = pgEnum("payment_status", ["pending", "approved", "rejected"]);
export const apiStatusEnum = pgEnum("api_status", ["active", "disabled"]);
export const noteStatusEnum = pgEnum("note_status", ["draft", "published", "archived"]);
export const documentStatusEnum = pgEnum("document_status", ["processing", "ready", "failed"]);
export const workspaceMemberRoleEnum = pgEnum("workspace_member_role", ["admin", "member", "viewer"]);

// Users
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password"),
  googleId: text("google_id"),
  role: roleEnum("role").notNull().default("user"),
  plan: planEnum("plan").notNull().default("free"),
  isActive: boolean("is_active").notNull().default(true),
  isBanned: boolean("is_banned").notNull().default(false),
  theme: text("theme").notNull().default("light"),
  avatarEmoji: text("avatar_emoji").default(""),
  avatarUrl: text("avatar_url").default(""),
  coins: integer("coins").notNull().default(100),
  userApiKey: text("user_api_key").default(""),
  dailySummaryCount: integer("daily_summary_count").notNull().default(0),
  dailySummaryDate: timestamp("daily_summary_date"),
  totalSummaries: integer("total_summaries").notNull().default(0),
  totalDocuments: integer("total_documents").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Custom Agents
export const customAgents = pgTable("custom_agents", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  systemPrompt: text("system_prompt").notNull(),
  model: text("model").notNull().default("qwen/qwen3-next-80b-a3b-instruct:free"),
  icon: text("icon").notNull().default("🤖"),
  isPublic: boolean("is_public").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCustomAgentSchema = createInsertSchema(customAgents).omit({ id: true, createdAt: true });
export type CustomAgent = typeof customAgents.$inferSelect;
export type InsertCustomAgent = z.infer<typeof insertCustomAgentSchema>;

// Notifications
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  message: text("message").notNull(),
  meta: jsonb("meta"),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Notification = typeof notifications.$inferSelect;

// Coin Transactions
export const coinTransactions = pgTable("coin_transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  amount: integer("amount").notNull(),
  action: text("action").notNull(),
  description: text("description"),
  balanceAfter: integer("balance_after").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type CoinTransaction = typeof coinTransactions.$inferSelect;

// Workspaces
export const workspaces = pgTable("workspaces", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  ownerId: integer("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  maxMembers: integer("max_members").notNull().default(5),
  maxSummariesPerDay: integer("max_summaries_per_day").notNull().default(50),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const workspaceMembers = pgTable("workspace_members", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: workspaceMemberRoleEnum("role").notNull().default("member"),
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
});

// Chats
export const chats = pgTable("chats", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull().default("New Chat"),
  documentId: integer("document_id"),
  agentId: integer("agent_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  chatId: integer("chat_id").notNull().references(() => chats.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  message: text("message").notNull(),
  response: text("response"),
  model: text("model"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Notes
export const notes = pgTable("notes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  workspaceId: integer("workspace_id").references(() => workspaces.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  content: text("content").notNull().default(""),
  sourceUrl: text("source_url"),
  sourceType: text("source_type"),
  aiSummary: text("ai_summary"),
  aiQnA: text("ai_qna"),
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
  folder: text("folder").notNull().default("General"),
  status: noteStatusEnum("status").notNull().default("draft"),
  isPublic: boolean("is_public").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Documents
export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size"),
  content: text("content"),
  summary: text("summary"),
  sectionSummary: text("section_summary"),
  qnaList: text("qna_list"),
  status: documentStatusEnum("status").notNull().default("processing"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Flashcards
export const flashcards = pgTable("flashcards", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  sourceType: text("source_type"),
  sourceId: integer("source_id"),
  cards: jsonb("cards").notNull().default(sql`'[]'::jsonb`),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Quizzes
export const quizzes = pgTable("quizzes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  questions: jsonb("questions").notNull().default(sql`'[]'::jsonb`),
  sourceType: text("source_type"),
  sourceId: integer("source_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Mind Maps
export const mindMaps = pgTable("mind_maps", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  mapData: jsonb("map_data").notNull().default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Subscriptions
export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  plan: planEnum("plan").notNull(),
  startDate: timestamp("start_date").notNull().defaultNow(),
  endDate: timestamp("end_date"),
  isActive: boolean("is_active").notNull().default(true),
});

// Payments
export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  plan: planEnum("plan").notNull(),
  amount: integer("amount").notNull(),
  utrNumber: text("utr_number").notNull(),
  status: paymentStatusEnum("status").notNull().default("pending"),
  adminNote: text("admin_note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
});

// Admin Settings
export const adminSettings = pgTable("admin_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// API Modules
export const apiModules = pgTable("api_modules", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  endpoint: text("endpoint").notNull(),
  apiKey: text("api_key"),
  provider: text("provider"),
  status: apiStatusEnum("status").notNull().default("active"),
  isPrimary: boolean("is_primary").notNull().default(true),
  backupFor: integer("backup_for").references((): any => apiModules.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Feature Toggles
export const featureToggles = pgTable("feature_toggles", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  label: text("label").notNull(),
  description: text("description"),
  isEnabled: boolean("is_enabled").notNull().default(true),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Usage Logs
export const usageLogs = pgTable("usage_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  details: text("details"),
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Sessions
export const sessions = pgTable("sessions", {
  sid: varchar("sid").primaryKey(),
  sess: text("sess").notNull(),
  expire: timestamp("expire").notNull(),
});

// Insert Schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertNoteSchema = createInsertSchema(notes).omit({ id: true, createdAt: true, updatedAt: true });
export const insertDocumentSchema = createInsertSchema(documents).omit({ id: true, createdAt: true });
export const insertFlashcardSchema = createInsertSchema(flashcards).omit({ id: true, createdAt: true });
export const insertQuizSchema = createInsertSchema(quizzes).omit({ id: true, createdAt: true });
export const insertPaymentSchema = createInsertSchema(payments).omit({ id: true, createdAt: true, reviewedAt: true, status: true, adminNote: true });
export const insertApiModuleSchema = createInsertSchema(apiModules).omit({ id: true, createdAt: true, updatedAt: true });
export const insertWorkspaceSchema = createInsertSchema(workspaces).omit({ id: true, createdAt: true });

// Feedback
export const feedback = pgTable("feedback", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name"),
  email: text("email"),
  rating: integer("rating").notNull().default(5),
  category: text("category").notNull().default("general"),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertFeedbackSchema = createInsertSchema(feedback).omit({ id: true, createdAt: true });
export type Feedback = typeof feedback.$inferSelect;
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;

// Error Reports
export const errorReports = pgTable("error_reports", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name"),
  email: text("email"),
  page: text("page"),
  description: text("description").notNull(),
  steps: text("steps"),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertErrorReportSchema = createInsertSchema(errorReports).omit({ id: true, createdAt: true, status: true });
export type ErrorReport = typeof errorReports.$inferSelect;
export type InsertErrorReport = z.infer<typeof insertErrorReportSchema>;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Workspace = typeof workspaces.$inferSelect;
export type WorkspaceMember = typeof workspaceMembers.$inferSelect;
export type Chat = typeof chats.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type Note = typeof notes.$inferSelect;
export type Document = typeof documents.$inferSelect;
export type Flashcard = typeof flashcards.$inferSelect;
export type Quiz = typeof quizzes.$inferSelect;
export type MindMap = typeof mindMaps.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type ApiModule = typeof apiModules.$inferSelect;
export type InsertApiModule = z.infer<typeof insertApiModuleSchema>;
export type FeatureToggle = typeof featureToggles.$inferSelect;

// Plan metadata
export const PLAN_PRICES: Record<string, number> = {
  free: 0, basic: 199, pro: 499, premium: 999, ultra: 1999,
};

export const PLAN_NAMES: Record<string, string> = {
  free: "Free", basic: "Starter", pro: "Pro", premium: "Growth", ultra: "Ultra",
};

export const PLAN_FEATURES: Record<string, string[]> = {
  free: ["100 free coins", "Limited AI chat", "YouTube transcripts", "3 notes", "No custom agents"],
  basic: ["500 coins/month", "Unlimited AI chat", "All languages", "50 summaries/day", "1 custom agent", "Unlimited notes"],
  pro: ["2000 coins/month", "Everything in Starter", "5 custom agents", "Flashcards & Quizzes", "Mind maps", "AI Writer"],
  premium: ["10000 coins/month", "Everything in Pro", "20 custom agents", "Image generator", "Workspace collaboration", "Priority support"],
  ultra: ["Unlimited coins", "Unlimited everything", "Unlimited agents", "Own API key", "Dedicated support", "Admin API access"],
};

export const PLAN_LIMITS: Record<string, { dailySummaries: number; documents: number; chatMessages: number }> = {
  free: { dailySummaries: 5, documents: 3, chatMessages: 10 },
  basic: { dailySummaries: 50, documents: 20, chatMessages: 100 },
  pro: { dailySummaries: -1, documents: 100, chatMessages: 500 },
  premium: { dailySummaries: -1, documents: -1, chatMessages: -1 },
  ultra: { dailySummaries: -1, documents: -1, chatMessages: -1 },
};

export const PLAN_COINS: Record<string, number> = {
  free: 100,
  basic: 500,
  pro: 2000,
  premium: 10000,
  ultra: 999999,
};

// Generated Images
export const generatedImages = pgTable("generated_images", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  prompt: text("prompt").notNull(),
  style: varchar("style", { length: 50 }).default("Realistic"),
  width: integer("width").default(512),
  height: integer("height").default(512),
  sizeLabel: varchar("size_label", { length: 50 }).default("Custom"),
  imageUrl: text("image_url").notNull(),
  visibility: varchar("visibility", { length: 10 }).default("private"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertGeneratedImageSchema = createInsertSchema(generatedImages).omit({ id: true, createdAt: true });
export type InsertGeneratedImage = z.infer<typeof insertGeneratedImageSchema>;
export type GeneratedImage = typeof generatedImages.$inferSelect;

export const AGENT_LIMITS: Record<string, number> = {
  free: 0,
  basic: 1,
  pro: 5,
  premium: 20,
  ultra: 999,
};

export const COIN_COSTS: Record<string, number> = {
  youtubeTranscript: 10,
  thumbnailGenerate: 40,
  imageGenerate: 30,
  documentSummary: 20,
  quizGenerate: 15,
  flashcardGenerate: 15,
  mindmapGenerate: 15,
  aiWriter: 10,
};

export const DEFAULT_FEATURES = [
  { key: "youtube_tools", label: "YouTube Tools", description: "Transcript generator, summarizer" },
  { key: "pdf_tools", label: "PDF & Document Tools", description: "Upload and summarize documents" },
  { key: "web_summarizer", label: "Web Summarizer", description: "Summarize web articles" },
  { key: "audio_transcription", label: "Audio Transcription", description: "Transcribe audio files" },
  { key: "flashcards", label: "Flashcards", description: "Generate flashcards from content" },
  { key: "mind_maps", label: "Mind Maps", description: "Generate mind maps" },
  { key: "ai_detector", label: "AI Content Detector", description: "Detect AI-generated content" },
  { key: "ai_image_gen", label: "AI Image Generator", description: "Generate images with AI" },
];

export const AI_MODELS = [
  { id: "qwen/qwen3-next-80b-a3b-instruct:free", name: "Qwen3 80B", badge: "Smart" },
  { id: "nvidia/nemotron-3-nano-30b-a3b:free", name: "Nemotron 30B", badge: "Fast" },
  { id: "meta-llama/llama-4-scout:free", name: "Llama 4 Scout", badge: "Creative" },
  { id: "deepseek/deepseek-r1:free", name: "DeepSeek R1", badge: "Reasoning" },
];
