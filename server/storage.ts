import { drizzle } from "drizzle-orm/node-postgres";
import { eq, desc, and, sql, count } from "drizzle-orm";
import pg from "pg";
import {
  users, chats, chatMessages, payments, adminSettings, apiModules,
  notes, documents, flashcards, quizzes, mindMaps, workspaces, workspaceMembers,
  featureToggles, usageLogs, feedback, errorReports, customAgents, notifications, coinTransactions,
  type User, type InsertUser, type Chat, type ChatMessage,
  type Payment, type ApiModule, type Note, type Document,
  type Flashcard, type Quiz, type MindMap, type Workspace, type FeatureToggle,
  type CustomAgent, type Notification, type CoinTransaction,
  generatedImages, type GeneratedImage,
} from "@shared/schema";
import bcrypt from "bcryptjs";

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool);

export interface IStorage {
  // Auth
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(data: Partial<InsertUser>): Promise<User>;
  updateUser(id: number, data: Partial<User>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;

  // Chats
  getChats(userId: number): Promise<Chat[]>;
  createChat(userId: number, title?: string): Promise<Chat>;
  deleteChat(id: number, userId: number): Promise<void>;
  getChatMessages(chatId: number): Promise<ChatMessage[]>;
  createChatMessage(chatId: number, userId: number, message: string, response: string): Promise<ChatMessage>;

  // Notes
  getNotes(userId: number): Promise<Note[]>;
  getNote(id: number, userId: number): Promise<Note | undefined>;
  createNote(data: any): Promise<Note>;
  updateNote(id: number, userId: number, data: any): Promise<Note | undefined>;
  deleteNote(id: number, userId: number): Promise<void>;

  // Documents
  getDocuments(userId: number): Promise<Document[]>;
  getDocument(id: number, userId: number): Promise<Document | undefined>;
  createDocument(data: any): Promise<Document>;
  updateDocument(id: number, data: any): Promise<Document | undefined>;
  deleteDocument(id: number, userId: number): Promise<void>;

  // Flashcards
  getFlashcards(userId: number): Promise<Flashcard[]>;
  createFlashcard(data: any): Promise<Flashcard>;
  deleteFlashcard(id: number, userId: number): Promise<void>;

  // Quizzes
  getQuizzes(userId: number): Promise<Quiz[]>;
  createQuiz(data: any): Promise<Quiz>;
  deleteQuiz(id: number, userId: number): Promise<void>;

  // Mind Maps
  getMindMaps(userId: number): Promise<MindMap[]>;
  createMindMap(data: any): Promise<MindMap>;
  deleteMindMap(id: number, userId: number): Promise<void>;

  // Payments
  getPayments(): Promise<any[]>;
  getUserPayments(userId: number): Promise<Payment[]>;
  createPayment(data: any): Promise<Payment>;
  updatePaymentStatus(id: number, status: string, note?: string): Promise<Payment | undefined>;

  // Admin settings
  getSetting(key: string): Promise<string | undefined>;
  setSetting(key: string, value: string): Promise<void>;
  getSettings(): Promise<Record<string, string>>;

  // API Modules
  getApiModules(): Promise<ApiModule[]>;
  createApiModule(data: any): Promise<ApiModule>;
  updateApiModule(id: number, data: any): Promise<ApiModule | undefined>;
  deleteApiModule(id: number): Promise<void>;

  // Feature Toggles
  getFeatureToggles(): Promise<FeatureToggle[]>;
  updateFeatureToggle(key: string, isEnabled: boolean): Promise<void>;

  // Workspaces
  getWorkspaces(userId: number): Promise<Workspace[]>;
  getAllWorkspaces(): Promise<any[]>;
  createWorkspace(data: any): Promise<Workspace>;
  deleteWorkspace(id: number): Promise<void>;

  // Stats
  getUserStats(userId: number): Promise<{ summaries: number; documents: number; notes: number; chats: number }>;
  getGlobalStats(): Promise<any>;

  // Logs
  logAction(userId: number | null, action: string, details?: string, ip?: string): Promise<void>;
  getUsageLogs(limit?: number): Promise<any[]>;

  // Feedback & Error Reports
  createFeedback(data: any): Promise<any>;
  createErrorReport(data: any): Promise<any>;

  // Custom Agents
  getCustomAgents(userId: number): Promise<CustomAgent[]>;
  getCustomAgent(id: number): Promise<CustomAgent | undefined>;
  createCustomAgent(data: any): Promise<CustomAgent>;
  updateCustomAgent(id: number, userId: number, data: any): Promise<CustomAgent | undefined>;
  deleteCustomAgent(id: number, userId: number): Promise<void>;

  // Coins
  deductCoins(userId: number, amount: number, action?: string, description?: string): Promise<boolean>;
  addCoins(userId: number, amount: number, action?: string, description?: string): Promise<void>;

  // Notifications
  getNotifications(userId: number): Promise<Notification[]>;
  markNotificationRead(id: number, userId: number): Promise<void>;
  markAllNotificationsRead(userId: number): Promise<void>;

  // Generated Images
  createGeneratedImage(data: any): Promise<GeneratedImage>;
  getPublicImages(limit?: number): Promise<any[]>;
  getUserImages(userId: number): Promise<GeneratedImage[]>;

  // Coin Transactions
  getCoinTransactions(userId: number, limit?: number): Promise<CoinTransaction[]>;
}

class DatabaseStorage implements IStorage {
  // ─── Auth ────────────────────────────────────────────────────────────
  async getUser(id: number) {
    const [u] = await db.select().from(users).where(eq(users.id, id));
    return u;
  }

  async getUserByEmail(email: string) {
    const [u] = await db.select().from(users).where(eq(users.email, email));
    return u;
  }

  async createUser(data: Partial<InsertUser>) {
    const hashedPw = data.password ? await bcrypt.hash(data.password, 10) : undefined;
    const [u] = await db.insert(users).values({ ...data, password: hashedPw } as any).returning();
    return u;
  }

  async updateUser(id: number, data: Partial<User>) {
    if ((data as any).password) {
      (data as any).password = await bcrypt.hash((data as any).password, 10);
    }
    const [u] = await db.update(users).set(data as any).where(eq(users.id, id)).returning();
    return u;
  }

  async getAllUsers() {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  // ─── Chats ───────────────────────────────────────────────────────────
  async getChats(userId: number) {
    return db.select().from(chats).where(eq(chats.userId, userId)).orderBy(desc(chats.createdAt));
  }

  async createChat(userId: number, title = "New Chat") {
    const [c] = await db.insert(chats).values({ userId, title }).returning();
    return c;
  }

  async deleteChat(id: number, userId: number) {
    await db.delete(chats).where(and(eq(chats.id, id), eq(chats.userId, userId)));
  }

  async getChatMessages(chatId: number) {
    return db.select().from(chatMessages).where(eq(chatMessages.chatId, chatId)).orderBy(chatMessages.createdAt);
  }

  async createChatMessage(chatId: number, userId: number, message: string, response: string) {
    const [m] = await db.insert(chatMessages).values({ chatId, userId, message, response }).returning();
    return m;
  }

  // ─── Notes ───────────────────────────────────────────────────────────
  async getNotes(userId: number) {
    return db.select().from(notes).where(eq(notes.userId, userId)).orderBy(desc(notes.updatedAt));
  }

  async getNote(id: number, userId: number) {
    const [n] = await db.select().from(notes).where(and(eq(notes.id, id), eq(notes.userId, userId)));
    return n;
  }

  async createNote(data: any) {
    const [n] = await db.insert(notes).values(data).returning();
    return n;
  }

  async updateNote(id: number, userId: number, data: any) {
    data.updatedAt = new Date();
    const [n] = await db.update(notes).set(data).where(and(eq(notes.id, id), eq(notes.userId, userId))).returning();
    return n;
  }

  async deleteNote(id: number, userId: number) {
    await db.delete(notes).where(and(eq(notes.id, id), eq(notes.userId, userId)));
  }

  // ─── Documents ───────────────────────────────────────────────────────
  async getDocuments(userId: number) {
    return db.select().from(documents).where(eq(documents.userId, userId)).orderBy(desc(documents.createdAt));
  }

  async getDocument(id: number, userId: number) {
    const [d] = await db.select().from(documents).where(and(eq(documents.id, id), eq(documents.userId, userId)));
    return d;
  }

  async createDocument(data: any) {
    const [d] = await db.insert(documents).values(data).returning();
    return d;
  }

  async updateDocument(id: number, data: any) {
    const [d] = await db.update(documents).set(data).where(eq(documents.id, id)).returning();
    return d;
  }

  async deleteDocument(id: number, userId: number) {
    await db.delete(documents).where(and(eq(documents.id, id), eq(documents.userId, userId)));
  }

  // ─── Flashcards ──────────────────────────────────────────────────────
  async getFlashcards(userId: number) {
    return db.select().from(flashcards).where(eq(flashcards.userId, userId)).orderBy(desc(flashcards.createdAt));
  }

  async createFlashcard(data: any) {
    const [f] = await db.insert(flashcards).values(data).returning();
    return f;
  }

  async deleteFlashcard(id: number, userId: number) {
    await db.delete(flashcards).where(and(eq(flashcards.id, id), eq(flashcards.userId, userId)));
  }

  // ─── Quizzes ─────────────────────────────────────────────────────────
  async getQuizzes(userId: number) {
    return db.select().from(quizzes).where(eq(quizzes.userId, userId)).orderBy(desc(quizzes.createdAt));
  }

  async createQuiz(data: any) {
    const [q] = await db.insert(quizzes).values(data).returning();
    return q;
  }

  async deleteQuiz(id: number, userId: number) {
    await db.delete(quizzes).where(and(eq(quizzes.id, id), eq(quizzes.userId, userId)));
  }

  // ─── Mind Maps ───────────────────────────────────────────────────────
  async getMindMaps(userId: number) {
    return db.select().from(mindMaps).where(eq(mindMaps.userId, userId)).orderBy(desc(mindMaps.createdAt));
  }

  async createMindMap(data: any) {
    const [m] = await db.insert(mindMaps).values(data).returning();
    return m;
  }

  async deleteMindMap(id: number, userId: number) {
    await db.delete(mindMaps).where(and(eq(mindMaps.id, id), eq(mindMaps.userId, userId)));
  }

  // ─── Payments ────────────────────────────────────────────────────────
  async getPayments() {
    return db.select({
      id: payments.id, userId: payments.userId, plan: payments.plan,
      amount: payments.amount, utrNumber: payments.utrNumber,
      status: payments.status, adminNote: payments.adminNote,
      createdAt: payments.createdAt, reviewedAt: payments.reviewedAt,
      userName: users.name, userEmail: users.email,
    }).from(payments).leftJoin(users, eq(payments.userId, users.id)).orderBy(desc(payments.createdAt));
  }

  async getUserPayments(userId: number) {
    return db.select().from(payments).where(eq(payments.userId, userId)).orderBy(desc(payments.createdAt));
  }

  async createPayment(data: any) {
    const [p] = await db.insert(payments).values(data).returning();
    return p;
  }

  async updatePaymentStatus(id: number, status: string, note?: string) {
    const [p] = await db.update(payments)
      .set({ status: status as any, adminNote: note, reviewedAt: new Date() })
      .where(eq(payments.id, id)).returning();
    if (p && status === "approved") {
      // Coin pack: plan starts with "coins_" (e.g. "coins_500")
      if (p.plan.startsWith("coins_")) {
        const coinAmount = parseInt(p.plan.split("_")[1]) || 0;
        if (coinAmount > 0) {
          await this.addCoins(p.userId, coinAmount, "coin_pack_purchase", `Coin pack purchase: ${coinAmount} coins (₹${p.amount})`);
        }
      } else {
        // Plan upgrade: update the user's plan and reset coins
        const { PLAN_COINS } = await import("@shared/schema");
        const newCoins = PLAN_COINS[p.plan] ?? 0;
        await db.update(users).set({ plan: p.plan, coins: newCoins }).where(eq(users.id, p.userId));
        await this.createNotification(p.userId, `Your ${p.plan} plan is now active! You have ${newCoins.toLocaleString()} coins.`, "plan_activated");
      }
    }
    return p;
  }

  // ─── Admin Settings ──────────────────────────────────────────────────
  async getSetting(key: string) {
    const [s] = await db.select().from(adminSettings).where(eq(adminSettings.key, key));
    return s?.value;
  }

  async setSetting(key: string, value: string) {
    await db.insert(adminSettings).values({ key, value }).onConflictDoUpdate({ target: adminSettings.key, set: { value, updatedAt: new Date() } });
  }

  async getSettings() {
    const rows = await db.select().from(adminSettings);
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  // ─── API Modules ─────────────────────────────────────────────────────
  async getApiModules() {
    return db.select().from(apiModules).orderBy(apiModules.name);
  }

  async createApiModule(data: any) {
    const [m] = await db.insert(apiModules).values(data).returning();
    return m;
  }

  async updateApiModule(id: number, data: any) {
    const [m] = await db.update(apiModules).set({ ...data, updatedAt: new Date() }).where(eq(apiModules.id, id)).returning();
    return m;
  }

  async deleteApiModule(id: number) {
    await db.delete(apiModules).where(eq(apiModules.id, id));
  }

  // ─── Feature Toggles ─────────────────────────────────────────────────
  async getFeatureToggles() {
    return db.select().from(featureToggles).orderBy(featureToggles.label);
  }

  async updateFeatureToggle(key: string, isEnabled: boolean) {
    await db.update(featureToggles).set({ isEnabled, updatedAt: new Date() }).where(eq(featureToggles.key, key));
  }

  // ─── Workspaces ──────────────────────────────────────────────────────
  async getWorkspaces(userId: number) {
    return db.select().from(workspaces).where(eq(workspaces.ownerId, userId)).orderBy(desc(workspaces.createdAt));
  }

  async getAllWorkspaces() {
    return db.select({
      id: workspaces.id, name: workspaces.name, description: workspaces.description,
      ownerId: workspaces.ownerId, maxMembers: workspaces.maxMembers,
      createdAt: workspaces.createdAt, ownerName: users.name, ownerEmail: users.email,
    }).from(workspaces).leftJoin(users, eq(workspaces.ownerId, users.id)).orderBy(desc(workspaces.createdAt));
  }

  async createWorkspace(data: any) {
    const [w] = await db.insert(workspaces).values(data).returning();
    return w;
  }

  async deleteWorkspace(id: number) {
    await db.delete(workspaces).where(eq(workspaces.id, id));
  }

  // ─── Stats ───────────────────────────────────────────────────────────
  async getUserStats(userId: number) {
    const [notesCount] = await db.select({ count: count() }).from(notes).where(eq(notes.userId, userId));
    const [docsCount] = await db.select({ count: count() }).from(documents).where(eq(documents.userId, userId));
    const [chatsCount] = await db.select({ count: count() }).from(chats).where(eq(chats.userId, userId));
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    return {
      summaries: user?.totalSummaries || 0,
      documents: docsCount?.count || 0,
      notes: notesCount?.count || 0,
      chats: chatsCount?.count || 0,
    };
  }

  async getGlobalStats() {
    const [totalUsers] = await db.select({ count: count() }).from(users);
    const [totalPayments] = await db.select({ count: count() }).from(payments).where(eq(payments.status, "approved" as any));
    const [pendingPayments] = await db.select({ count: count() }).from(payments).where(eq(payments.status, "pending" as any));
    const [totalDocs] = await db.select({ count: count() }).from(documents);
    const [totalNotes] = await db.select({ count: count() }).from(notes);
    return {
      totalUsers: totalUsers.count,
      approvedPayments: totalPayments.count,
      pendingPayments: pendingPayments.count,
      totalDocuments: totalDocs.count,
      totalNotes: totalNotes.count,
    };
  }

  // ─── Logs ────────────────────────────────────────────────────────────
  async logAction(userId: number | null, action: string, details?: string, ip?: string) {
    await db.insert(usageLogs).values({ userId, action, details, ipAddress: ip });
  }

  async createFeedback(data: any) {
    const [row] = await db.insert(feedback).values(data).returning();
    return row;
  }

  async createErrorReport(data: any) {
    const [row] = await db.insert(errorReports).values(data).returning();
    return row;
  }

  // ─── Custom Agents ───────────────────────────────────────────────────
  async getCustomAgents(userId: number) {
    return db.select().from(customAgents).where(eq(customAgents.userId, userId)).orderBy(desc(customAgents.createdAt));
  }

  async getCustomAgent(id: number) {
    const [a] = await db.select().from(customAgents).where(eq(customAgents.id, id));
    return a;
  }

  async createCustomAgent(data: any) {
    const [a] = await db.insert(customAgents).values(data).returning();
    return a;
  }

  async updateCustomAgent(id: number, userId: number, data: any) {
    const [a] = await db.update(customAgents).set(data).where(and(eq(customAgents.id, id), eq(customAgents.userId, userId))).returning();
    return a;
  }

  async deleteCustomAgent(id: number, userId: number) {
    await db.delete(customAgents).where(and(eq(customAgents.id, id), eq(customAgents.userId, userId)));
  }

  // ─── Coins ───────────────────────────────────────────────────────────
  async deductCoins(userId: number, amount: number, action = "usage", description?: string): Promise<boolean> {
    const user = await this.getUser(userId);
    if (!user || user.coins < amount) return false;
    const newBalance = user.coins - amount;
    await db.update(users).set({ coins: newBalance }).where(eq(users.id, userId));
    await db.insert(coinTransactions).values({ userId, amount: -amount, action, description, balanceAfter: newBalance });
    await db.insert(notifications).values({
      userId,
      type: "coin_deducted",
      message: `${amount} coins used for ${description || action}. Balance: ${newBalance} coins`,
      meta: { amount, action, description, balanceAfter: newBalance },
    });
    return true;
  }

  async addCoins(userId: number, amount: number, action = "credit", description?: string) {
    const user = await this.getUser(userId);
    if (!user) return;
    const newBalance = user.coins + amount;
    await db.update(users).set({ coins: newBalance }).where(eq(users.id, userId));
    await db.insert(coinTransactions).values({ userId, amount, action, description, balanceAfter: newBalance });
    await db.insert(notifications).values({
      userId,
      type: "coin_added",
      message: `${amount} coins added${description ? ` — ${description}` : ""}. Balance: ${newBalance} coins`,
      meta: { amount, action, description, balanceAfter: newBalance },
    });
  }

  // ─── Notifications ───────────────────────────────────────────────────
  async getNotifications(userId: number) {
    return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(50);
  }

  async markNotificationRead(id: number, userId: number) {
    await db.update(notifications).set({ isRead: true }).where(and(eq(notifications.id, id), eq(notifications.userId, userId)));
  }

  async markAllNotificationsRead(userId: number) {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.userId, userId));
  }

  // ─── Coin Transactions ────────────────────────────────────────────────
  async getCoinTransactions(userId: number, limit = 50) {
    return db.select().from(coinTransactions).where(eq(coinTransactions.userId, userId)).orderBy(desc(coinTransactions.createdAt)).limit(limit);
  }

  // ─── Generated Images ────────────────────────────────────────────────
  async createGeneratedImage(data: any) {
    const [img] = await db.insert(generatedImages).values(data).returning();
    return img;
  }

  async getPublicImages(limit = 50) {
    return db.select({
      id: generatedImages.id,
      prompt: generatedImages.prompt,
      style: generatedImages.style,
      width: generatedImages.width,
      height: generatedImages.height,
      sizeLabel: generatedImages.sizeLabel,
      imageUrl: generatedImages.imageUrl,
      createdAt: generatedImages.createdAt,
      userName: users.name,
    }).from(generatedImages)
      .leftJoin(users, eq(generatedImages.userId, users.id))
      .where(eq(generatedImages.visibility, "public"))
      .orderBy(desc(generatedImages.createdAt))
      .limit(limit);
  }

  async getUserImages(userId: number) {
    return db.select().from(generatedImages).where(eq(generatedImages.userId, userId)).orderBy(desc(generatedImages.createdAt)).limit(50);
  }

  async getUsageLogs(limit = 100) {
    return db.select({
      id: usageLogs.id, action: usageLogs.action, details: usageLogs.details,
      ipAddress: usageLogs.ipAddress, createdAt: usageLogs.createdAt,
      userName: users.name, userEmail: users.email,
    }).from(usageLogs).leftJoin(users, eq(usageLogs.userId, users.id))
      .orderBy(desc(usageLogs.createdAt)).limit(limit);
  }
}

export const storage = new DatabaseStorage();
