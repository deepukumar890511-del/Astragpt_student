# AstraGpt - AI Tools for YouTube Creators

## Overview
A full-featured AI tools platform for YouTube creators, similar to NoteGPT. Built with React/TypeScript/Express/PostgreSQL.

## Tech Stack
- Frontend: React 18, TypeScript, TailwindCSS, shadcn/ui
- Backend: Express.js, Node.js
- Database: PostgreSQL (Drizzle ORM)
- Auth: Express sessions + bcryptjs

## Key Features
1. **YouTube Transcript Generator** - Free in Hindi, other languages require login
2. **AI Chat** - Per-user chat history (never shared across accounts)
3. **Video Summarizer, Script Generator, AI Writer, Image Generator** - AI-powered tools
4. **Subscription Plans** - Free/Basic/Pro/Premium/Ultra (₹199-₹1999/month)
5. **UPI Payment System** - QR code generation, UTR verification workflow
6. **Admin Panel** - User management, payment approval, API modules, settings
7. **Role-Based Access** - Admin, Agent, Teacher, User roles
8. **Google Login** - Admin-controlled (can enable/disable, set Client ID/Secret)

## Default Credentials
- Admin: admin@astragpt.ai / admin123
- Demo User: demo@astragpt.ai / demo123

## Database Tables
- users, chats, chat_messages, subscriptions, payments, admin_settings, api_modules, tool_usage, sessions

## Routes
- / - Homepage with hero, tools grid, pricing
- /login, /register - Auth pages
- /dashboard - User dashboard
- /tools - All tools listing
- /tools/transcript - YouTube Transcript Generator (free Hindi)
- /tools/summarizer, /tools/script, /tools/writer, /tools/image - Premium tools
- /chat - AI Chat with per-user history
- /payment?plan=X - UPI payment page
- /pricing - Pricing plans
- /admin - Admin panel (admin/agent roles only)

## API Routes
- POST /api/auth/login, register, logout
- GET /api/auth/me
- GET /api/settings/public
- POST /api/tools/transcript, summarize, script, write, image
- GET/POST/DELETE /api/chats, /api/chats/:id/messages
- POST/GET /api/payments, /api/payments/my
- GET/PATCH /api/admin/users, payments, api-modules, settings
