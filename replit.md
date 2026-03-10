# AstraGpt — AI Productivity & Learning Platform

## Overview
A full-featured AI productivity and learning platform built with React/TypeScript/Express/PostgreSQL. Features YouTube transcript (with 1-100 progress counter), document summarizer, AI chat (streaming word-by-word), notes, flashcards, quizzes, mind maps, AI writer, image generator, YouTube thumbnail generator, custom AI agent builder, workspace collaboration, coin/credit system, GlassDash dark green design (only theme), 6 user roles, and admin panel.

## Architecture
- **Frontend**: React + TypeScript + Vite, TanStack Query, Wouter routing, Shadcn UI, Tailwind CSS
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL via Drizzle ORM
- **AI**: OpenRouter API (Qwen3 primary + Nemotron/LLaMA/DeepSeek fallbacks) + Pollinations.ai for images (free, no API key needed)
- **Transcripts**: yt-dlp (system package, v2026.03.03) for YouTube caption extraction

## Key Features
- **Markdown Rendering**: `react-markdown` + `remark-gfm` via `MarkdownRenderer` component — used in Chat (AI responses), AI Writer output (Preview mode), Transcript summary
- **Chat**: Optimistic UI (message shows instantly), animated typing indicator, mobile sidebar toggle, proper dark mode colors
- **Public Pages**: /privacy, /terms, /contact, /feedback, /report-error — all with working backend routes
- **Admin**: API module edit (pencil icon → modal with all fields including masked API key with reveal toggle); Login As User button on each user row
- **DB Tables**: `feedback`, `error_reports`, `notifications`, `coin_transactions` for storing form submissions and activity logs
- **Notifications**: Bell icon in header with unread count badge, popover with message list, mark read/all read
- **Coin Transactions**: Full history logged for every coin deduction/addition with description, balance tracking
- **Settings Page**: Fully redesigned with photo upload (base64), 2 themes only (Night/Amber), coin history tab, API key section
- **Agent Plan Limits**: AGENT_LIMITS per plan enforced on backend + frontend warning banners; usage counter shown
- **Admin Impersonation**: "Login as user" button, amber banner shows current impersonation, "Restore Session" restores admin account

## Stack
- `shared/schema.ts` — Drizzle schema + Zod insert schemas + TypeScript types
- `server/storage.ts` — Database storage interface (IStorage + DatabaseStorage)
- `server/routes.ts` — Express API routes
- `client/src/App.tsx` — Routing and app structure
- `client/src/components/AppLayout.tsx` — Sidebar layout for authenticated pages
- `client/src/components/ThemeProvider.tsx` — Dark/light mode context

## User Roles
1. `superadmin` — Full platform access
2. `workspaceadmin` — Workspace management
3. `supportuser` — Support operations
4. `agent` — Agent operations
5. `teacher` — Teaching features
6. `user` — Standard user

## Plans & Pricing (UPI-based)
- **free** — ₹0/mo
- **basic** — ₹199/mo
- **pro** — ₹499/mo (most popular)
- **premium** — ₹999/mo
- **ultra** — ₹1999/mo

## Default Credentials
- Admin: `admin@astragpt.ai` / `admin123` (superadmin, ultra plan)
- Demo: `demo@astragpt.ai` / `demo123`

## Pages / Routes
### Public
- `/` — Home page (hero, tools grid, pricing preview)
- `/login` — Login
- `/register` — Registration
- `/pricing` — Full pricing page
- `/payment` — UPI payment page

### Authenticated (AppLayout sidebar)
- `/dashboard` — User dashboard with stats
- `/chat` — AI Chat with conversation history
- `/notes` — Notes library
- `/notes/:id` — Note detail with AI summary
- `/documents` — Document summarizer (text paste)
- `/flashcards` — AI flashcard generator
- `/quiz` — AI quiz generator
- `/mindmap` — AI mind map generator
- `/tools/transcript` — YouTube transcript tool
- `/tools/writer` — AI content writer
- `/tools/image` — AI image generator (Pollinations.ai, free)
- `/tools/thumbnail` — YouTube thumbnail generator (Pollinations.ai)
- `/tools/agents` — Custom AI agent builder (create/edit/delete agents with custom system prompts)
- `/settings` — User profile, settings, theme picker, emoji avatar

### Admin
- `/admin` — Admin panel (users, payments, API modules, feature toggles, workspaces, logs, settings)

## Database Tables
- `users` — User accounts with roles, plans, usage stats, `coins` (default 100), `avatarEmoji`
- `chat_sessions` — AI chat conversations
- `chat_messages` — Individual messages
- `notes` — User notes with AI summaries
- `documents` — Uploaded/pasted documents with AI analysis
- `flashcards` — AI-generated flashcard decks
- `quizzes` — AI-generated quiz sets
- `mind_maps` — AI-generated mind map data
- `payments` — UPI payment submissions and status
- `admin_settings` — Key-value platform settings
- `api_modules` — AI provider API configuration
- `feature_toggles` — Per-feature on/off switches
- `usage_logs` — Action audit log
- `workspaces` — Collaboration workspaces
- `workspace_members` — Workspace membership
- `sessions` — Express session store
- `custom_agents` — User-defined AI agents with custom system prompts
- `generated_images` — AI-generated images with visibility (public/private), prompt, size, style

## API Endpoints
- `POST /api/auth/register|login|logout` — Authentication
- `GET /api/auth/me` — Current user
- `GET/POST /api/chats` — Chat sessions
- `POST /api/chats/:id/messages` — Send chat message (AI response)
- `GET/POST/PATCH/DELETE /api/notes` — Notes CRUD
- `POST /api/notes/:id/summarize` — AI note summary
- `POST /api/documents/text` — Summarize pasted text
- `GET/POST/DELETE /api/flashcards` — Flashcard decks
- `POST /api/flashcards/generate` — AI flashcard generation
- `GET/POST/DELETE /api/quizzes` — Quiz sets
- `POST /api/quizzes/generate` — AI quiz generation
- `GET/POST/DELETE /api/mindmaps` — Mind maps
- `POST /api/mindmaps/generate` — AI mind map generation
- `POST /api/tools/transcript` — YouTube transcript
- `POST /api/tools/write` — AI writer
- `POST /api/tools/image` — Image generation with visibility, preset sizes (fetches Pollinations server-side, saves to DB)
- `GET /api/tools/image/explore` — Public images gallery
- `GET /api/tools/image/my` — User's generated images
- `POST /api/tools/thumbnail` — YouTube thumbnail generation (Pollinations.ai, 40 coins)
- `POST /api/tools/detect` — AI content detector
- `GET/POST/PATCH/DELETE /api/agents` — Custom AI agent CRUD
- `POST /api/payments` — Submit UPI payment
- `GET /api/settings/public` — Public settings
- Admin endpoints under `/api/admin/*`

## Admin Settings Keys
- `openrouter_api_key` — OpenRouter API key for AI features
- `image_api_key` — OpenAI API key for image generation
- `upi_id` — UPI ID for payments
- `google_login_enabled` — "true"/"false"
- `google_client_id`, `google_client_secret` — Google OAuth
- `max_file_size`, `max_video_duration` — Upload limits

## Feature Toggles
- `youtube_tools`, `pdf_tools`, `web_summarizer`, `audio_transcription`
- `flashcards`, `mind_maps`, `ai_detector`, `ai_image_gen`

## Theme
GlassDash Forest Green — single dark theme. Background `hsl(145,28%,6%)`, primary `hsl(142,65%,50%)`, card `hsl(145,26%,9%)`. No theme toggle; always dark mode.

## Coin System
- Users start with 100 coins on registration
- `COIN_COSTS` in schema.ts: chatMessage=1, imageGenerate=30, thumbnailGenerate=40, youtubeTranscript=10, documentSummary=20, quizGenerate=15, flashcardGenerate=15
- `ultra` plan users get unlimited (no deduction)
- Coin balance shown in sidebar bottom section
- `storage.deductCoins(userId, amount)` returns `boolean` (false = insufficient balance)

## Custom AI Agents
- Users create agents with: name, icon (emoji), description, system prompt, AI model
- Agents stored in `custom_agents` DB table with `userId`, `name`, `description`, `systemPrompt`, `model`, `icon`
- Chat route accepts `agentId` parameter to use agent's system prompt
- Chat route accepts `model` parameter to select AI model per message

## Key Notes
- DB was migrated directly with raw SQL (drizzle-kit push has interactive prompt issue)
- `apiRequest` returns `Promise<Response>` — callers must call `.json()` on the result
- Without an OpenRouter API key, tools return demo/placeholder responses
- YouTube transcript falls back to demo text if video has no CC subtitles
- UPI QR code generated from `api.qrserver.com` with the admin's configured UPI ID
