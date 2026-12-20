# Petnexa

Pet vaccination tracker with a vaccine calendar, emergency collar QR (dynamic link), pet store, AI emotion analyzer and community.

- **Frontend:** React + TypeScript + Vite + Tailwind
- **Database, Auth & Storage of records:** [Supabase](https://supabase.com) (Postgres + Row Level Security), called directly from the browser with `@supabase/supabase-js`
- **Node API (`server/`):** small Express service that keeps server-only keys for Google Gemini (AI features) and Supabase Auth admin (account deletion)

There is no MongoDB in this project anymore.

## Run on your computer

### 1. Create the Supabase tables (once)

1. Open your project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Go to **SQL Editor → New query**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and press **Run**.
   It creates the tables, Row Level Security policies, the signup trigger, the public QR lookup, and starter community posts/alerts. It is safe to run again.

### 2. Fill the root `.env`

Copy `.env.example` to `.env` (already done locally; `.env` is git-ignored) and set:

| Variable | Where to find it | Safe in browser? |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Supabase Dashboard → **Project Settings → Data API → Project URL** (`https://<project-ref>.supabase.co`) | Yes |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | **Project Settings → API Keys → Publishable key** (`sb_publishable_…`) | Yes, RLS protects every row |
| `VITE_API_URL` | Your Node API base, local default `http://localhost:4000/api` | Yes |

> `VITE_SUPABASE_URL` is the project address, **not** a key. A key alone cannot tell the app which Supabase project to talk to.
> The app shows a setup screen with these same steps until a valid URL is present.

Never put the `sb_secret_…` key in the root `.env` or behind a `VITE_` name — Vite would ship it to every visitor and it bypasses Row Level Security.

### 3. Fill `server/.env`

See `server/.env.example`:

| Variable | Used by |
| --- | --- |
| `SUPABASE_URL` | Same Project URL as above |
| `SUPABASE_SECRET_KEY` | Supabase **Secret key** (`sb_secret_…`). Server-only. Used to verify logins and delete accounts |
| `GEMINI_API_KEY_ANALYZER` | Pet video emotion analysis |
| `GEMINI_API_KEY_CHAT` | PetNexa-only help chat |
| `GEMINI_VIDEO_MODEL`, `GEMINI_CHAT_MODEL` | Optional model overrides (default `gemini-3.5-flash-lite`) |
| `FRONTEND_ORIGIN` | Optional comma-separated list of allowed website origins |
| `PORT` | API port (default `4000`) |

### 4. Install and start

Terminal 1 — Node API:

```
cd server
npm install
npm start
```

You should see `Petnexa API running on http://localhost:4000` (plus a warning for any missing key).

Terminal 2 — website, from the project root:

```
npm install
npm run dev
```

### 5. Supabase Auth settings to check

- **Authentication → URL Configuration:** set the Site URL to where you run the site (for example `http://localhost:5173/petNexa/` or your deployed URL).
- **Email confirmation:** if it is ON (the default), new users see a “check your email” message and can log in after clicking the link. If it is OFF they are logged in immediately. Both work; the optional first pet chosen at signup is created on the first login.

## What is saved in Supabase

| Table | Contents | Who can read/write |
| --- | --- | --- |
| `profiles` | Name, email, phone, city, avatar, saved litter-alert reminders | Logged-in owner only |
| `pets` | Pet details, emergency tag info, lost flag, random `public_id` for the QR link | Logged-in owner only |
| `vaccines` | Vaccine name, due date, given date, linked to a pet | Logged-in owner only |
| `posts` | Community posts, tag, likes (`liked_by`) | All logged-in members read; author inserts/deletes; likes go through `toggle_post_like()` |
| `post_comments` | Comments on posts | All logged-in members read; author inserts/deletes |
| `litter_alerts` | Newborn litter announcements | All logged-in members read; author inserts/deletes |

Row Level Security is enabled on every table. The `profiles` row is created automatically by a trigger on `auth.users` when someone signs up. The shopping cart still lives only in the browser.

### Collar QR

The QR holds a link like `https://your-site/petNexa/#/pet/a1b2c3d4e5f6`. The link never changes. Anyone who scans it calls the limited database function `get_public_pet(public_id)` (no login), which returns only the pet’s name/type/breed, lost flag, the emergency details typed on the Emergency QR page, and the owner’s name and phone. No other column or account data is exposed. Generate the QR from the deployed site, not from localhost.

### Account deletion

Changing passwords, editing the profile and all normal reads/writes happen directly against Supabase. Deleting an account needs the Auth admin API, so it goes through `DELETE /api/account` on the Node server, which verifies the caller’s Supabase access token and then removes the profile, pets, vaccines and authored community content using `SUPABASE_SECRET_KEY`.

## AI features (Google Gemini)

Two separate Google AI Studio keys power two separate features. Both are read **only on the Node server** and are never sent to the browser.

- **AI Analyzer** (`/analyzer`): upload an MP4, MOV or WebM pet video (up to 25 MB, ideally 10 to 30 seconds with one pet in frame). The page shows whether a pet was detected, the most likely mood, a confidence score, intensity scores for Happy / Excited / Playful / Relaxed / Scared / Stressed with visible evidence, body-language cues, activities, and practical advice. It is an AI estimate, not a veterinary diagnosis.
- **PetNexa Assistant** (floating paw button, bottom-right on every page after login): opens a text-only chat that answers questions about PetNexa only. It refuses unrelated requests and cannot perform actions in the app; it explains which page or steps the user can take instead.

API endpoints (Supabase login required, rate-limited per IP):

- `POST /api/ai/analyze-video` with `multipart/form-data` field `video` → `{ analysis }`. The server uploads the clip to the Gemini Files API, waits for processing, analyzes it, and deletes the uploaded file afterwards.
- `POST /api/ai/chat` with `{ "messages": [{ "role": "user" | "assistant", "text": "..." }] }` → `{ "reply": "..." }`.

If a model name changes or is unavailable in your AI Studio project, update `GEMINI_VIDEO_MODEL` / `GEMINI_CHAT_MODEL` in `server/.env` and restart the API.

## Go live

- **Database/Auth:** the same Supabase project used locally; `supabase/schema.sql` must have been run there.
- **Website:** build with `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_API_URL=https://your-api-host/api` in the environment (for example `.env.production`), run `npm run build`, and publish `dist/`.
- **Node API:** deploy the `server/` folder (for example on Render). Set `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY_ANALYZER`, `GEMINI_API_KEY_CHAT`, optionally `FRONTEND_ORIGIN=https://yourname.github.io` and the model overrides.
- **Security:** keep `server/.env`, the `sb_secret_…` key and both Gemini keys private. They were shared in chat while setting this up, so rotate the Gemini keys in Google AI Studio and the Supabase secret key in the dashboard before a public launch.

## Structure

```
supabase/schema.sql         Tables, Row Level Security, triggers, RPC functions, seed rows
server/                     Small Express API (keeps server-only keys)
  app.js, index.js          app factory and server start-up
  gemini.js                 Gemini calls, video analysis schema + prompts, chat prompt
  middleware.js             verifies Supabase access tokens (requireAuth) + admin client
  routes/ai.js              /api/ai/analyze-video and /api/ai/chat
  routes/account.js         DELETE /api/account (Auth admin, removes authored content)
  loadEnv.js                always reads server/.env
src/
  lib/supabase.ts           browser Supabase client (publishable key only)
  lib/db.ts                 all table queries, mapped to the app's TypeScript types
  lib/api.ts                fetch helpers for the Node AI/account endpoints
  context/                  Auth (Supabase Auth), Pet (pets + vaccines), Cart, Toast
  components/VaccineCalendar.tsx   curved calendar with syringes on upcoming dates
  components/ChatWidget.tsx        floating PetNexa Assistant chat button and panel
  components/SetupNotice.tsx       setup screen shown until the Supabase URL is set
  pages/                    Auth, Home, Vaccination, EmergencyQR, PublicPet, Community, Store, AIAnalyzer, Profile
```
