import { drizzle } from "drizzle-orm/node-postgres";
import { eq, desc, and } from "drizzle-orm";
import pg from "pg";
import {
  users, chats, chatMessages, subscriptions, payments,
  adminSettings, apiModules, toolUsage,
  type User, type InsertUser, type Chat, type ChatMessage,
  type Payment, type ApiModule, type AdminSetting,
} from "@shared/schema";
import bcrypt from "bcryptjs";

const { Pool } = pg;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool);

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  createUser(data: { name: string; email: string; password?: string; googleId?: string }): Promise<User>;
  getAllUsers(): Promise<User[]>;
  updateUserRole(id: number, role: string): Promise<User>;
  updateUserPlan(id: number, plan: string): Promise<User>;

  // Chats
  getChatsByUser(userId: number): Promise<Chat[]>;
  createChat(userId: number, title: string): Promise<Chat>;
  deleteChat(id: number, userId: number): Promise<void>;
  clearUserChats(userId: number): Promise<void>;

  // Chat Messages
  getMessagesByChat(chatId: number): Promise<ChatMessage[]>;
  createMessage(data: { chatId: number; userId: number; message: string; response?: string }): Promise<ChatMessage>;
  updateMessageResponse(id: number, response: string): Promise<void>;

  // Payments
  createPayment(data: { userId: number; plan: string; amount: number; utrNumber: string }): Promise<Payment>;
  getAllPayments(): Promise<Payment[]>;
  getPaymentsByUser(userId: number): Promise<Payment[]>;
  updatePaymentStatus(id: number, status: string, adminNote?: string): Promise<Payment>;

  // Settings
  getSetting(key: string): Promise<string | undefined>;
  getAllSettings(): Promise<Record<string, string>>;
  setSetting(key: string, value: string): Promise<void>;

  // API Modules
  getAllApiModules(): Promise<ApiModule[]>;
  getApiModuleByName(name: string): Promise<ApiModule | undefined>;
  createApiModule(data: any): Promise<ApiModule>;
  updateApiModule(id: number, data: any): Promise<ApiModule>;
  deleteApiModule(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.googleId, googleId));
    return user;
  }

  async createUser(data: { name: string; email: string; password?: string; googleId?: string }): Promise<User> {
    const hashedPassword = data.password ? await bcrypt.hash(data.password, 10) : null;
    const [user] = await db.insert(users).values({
      name: data.name,
      email: data.email,
      password: hashedPassword ?? undefined,
      googleId: data.googleId,
    }).returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUserRole(id: number, role: string): Promise<User> {
    const [user] = await db.update(users)
      .set({ role: role as any })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateUserPlan(id: number, plan: string): Promise<User> {
    const [user] = await db.update(users)
      .set({ plan: plan as any })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async getChatsByUser(userId: number): Promise<Chat[]> {
    return db.select().from(chats).where(eq(chats.userId, userId)).orderBy(desc(chats.createdAt));
  }

  async createChat(userId: number, title: string): Promise<Chat> {
    const [chat] = await db.insert(chats).values({ userId, title }).returning();
    return chat;
  }

  async deleteChat(id: number, userId: number): Promise<void> {
    await db.delete(chats).where(and(eq(chats.id, id), eq(chats.userId, userId)));
  }

  async clearUserChats(userId: number): Promise<void> {
    await db.delete(chats).where(eq(chats.userId, userId));
  }

  async getMessagesByChat(chatId: number): Promise<ChatMessage[]> {
    return db.select().from(chatMessages).where(eq(chatMessages.chatId, chatId)).orderBy(chatMessages.createdAt);
  }

  async createMessage(data: { chatId: number; userId: number; message: string; response?: string }): Promise<ChatMessage> {
    const [msg] = await db.insert(chatMessages).values({
      chatId: data.chatId,
      userId: data.userId,
      message: data.message,
      response: data.response,
    }).returning();
    return msg;
  }

  async updateMessageResponse(id: number, response: string): Promise<void> {
    await db.update(chatMessages).set({ response }).where(eq(chatMessages.id, id));
  }

  async createPayment(data: { userId: number; plan: string; amount: number; utrNumber: string }): Promise<Payment> {
    const [payment] = await db.insert(payments).values({
      userId: data.userId,
      plan: data.plan as any,
      amount: data.amount,
      utrNumber: data.utrNumber,
    }).returning();
    return payment;
  }

  async getAllPayments(): Promise<Payment[]> {
    return db.select().from(payments).orderBy(desc(payments.createdAt));
  }

  async getPaymentsByUser(userId: number): Promise<Payment[]> {
    return db.select().from(payments).where(eq(payments.userId, userId)).orderBy(desc(payments.createdAt));
  }

  async updatePaymentStatus(id: number, status: string, adminNote?: string): Promise<Payment> {
    const [payment] = await db.update(payments)
      .set({ status: status as any, adminNote, reviewedAt: new Date() })
      .where(eq(payments.id, id))
      .returning();
    return payment;
  }

  async getSetting(key: string): Promise<string | undefined> {
    const [setting] = await db.select().from(adminSettings).where(eq(adminSettings.key, key));
    return setting?.value;
  }

  async getAllSettings(): Promise<Record<string, string>> {
    const settings = await db.select().from(adminSettings);
    return Object.fromEntries(settings.map((s) => [s.key, s.value]));
  }

  async setSetting(key: string, value: string): Promise<void> {
    await db.insert(adminSettings)
      .values({ key, value })
      .onConflictDoUpdate({ target: adminSettings.key, set: { value, updatedAt: new Date() } });
  }

  async getAllApiModules(): Promise<ApiModule[]> {
    return db.select().from(apiModules).orderBy(apiModules.name);
  }

  async getApiModuleByName(name: string): Promise<ApiModule | undefined> {
    const [mod] = await db.select().from(apiModules).where(eq(apiModules.name, name));
    return mod;
  }

  async createApiModule(data: any): Promise<ApiModule> {
    const [mod] = await db.insert(apiModules).values(data).returning();
    return mod;
  }

  async updateApiModule(id: number, data: any): Promise<ApiModule> {
    const [mod] = await db.update(apiModules)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(apiModules.id, id))
      .returning();
    return mod;
  }

  async deleteApiModule(id: number): Promise<void> {
    await db.delete(apiModules).where(eq(apiModules.id, id));
  }
}

export const storage = new DatabaseStorage();
