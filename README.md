# ClipForge AI

**Turn long videos into vertical YouTube Shorts with AI.**

Paste a YouTube URL (or upload a video you own), and ClipForge AI transcribes it,
finds the highest-retention moments, writes hooks, burns smart-captioned subtitles,
reframes to 9:16, and exports ready-to-publish clips.

> **Legal / platform note.** ClipForge AI is built for videos you **own**, have
> **permission to process**, or that are **legally provided**. It does **not**
> bypass DRM, authentication, paywalls, or access restrictions. This is stated in
> the UI and enforced by design — there is no code path that attacks YouTube
> protections.

---

## 1. Project structure

```
clipforge-ai/
├── backend/                 # Node + TypeScript Express API
│   └── src/
│       ├── config/env.ts        # env validation (single source of truth)
│       ├── types/               # shared domain types
│       ├── data/                # Repository abstraction
│       │   ├── repository.ts         # interface
│       │   ├── mockRepository.ts      # file-based (dev / demo)
│       │   ├── supabaseRepository.ts  # Supabase Postgres + RLS
│       │   ├── authStore.ts          # mock-mode password hashes
│       │   └── index.ts              # provider selector
│       ├── services/
│       │   ├── ai/              # AI provider abstraction (Gemini/OpenAI/Anthropic/Mock)
│       │   ├── transcription/   # STT provider abstraction (OpenAI Whisper/Mock)
│       │   ├── storage/         # Storage abstraction (Supabase/Mock)
│       │   ├── video/           # ffmpeg renderer + pure-JS PNG fallback
│       │   ├── jobs/            # job/progress manager
│       │   └── pipeline.ts      # the async processing orchestrator
│       ├── routes/              # Express routers (auth, projects, clips, usage, storage)
│       ├── middleware/          # auth (JWT) + Zod validation
│       └── index.ts             # server entry
├── frontend/                # React + Vite + TS + Tailwind
│   └── src/
│       ├── components/ui/       # shadcn-style primitives
│       ├── components/layout/   # Navbar, Footer, Dashboard shell
│       ├── context/AuthContext  # auth state
│       ├── lib/                 # api client, utils, constants
│       └── pages/               # Landing, Auth, Dashboard, Project, Editor…
├── supabase/migrations/     # 0001_init.sql (tables + RLS + storage)
├── package.json             # root scripts (concurrently runs both)
└── .env.example
```

---

## 2. Setup instructions

Prerequisites: **Node 20+**.

```bash
# 1. Install everything (root runs install for both packages)
npm run install:all

# 2. Configure environment
cp backend/.env.example backend/.env
# optional:
cp frontend/.env.example frontend/.env

# 3. Run both servers (backend :4000, frontend :5173)
npm run dev
```

Open http://localhost:5173. The app works **out of the box in mock mode** — no API
keys required (see §11).

---

## 3. Environment variables

All variables are read through `backend/src/config/env.ts`. Backend `.env`:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `DATA_PROVIDER` | `mock` | `mock` (file) or `supabase` |
| `SUPABASE_URL` / `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | — | Supabase (server uses service role) |
| `JWT_SECRET` | dev value | signs mock-mode sessions |
| `AI_PROVIDER` | `mock` | `gemini` \| `openai` \| `anthropic` \| `mock` |
| `AI_API_KEY` | — | provider key |
| `AI_MODEL` | per provider | optional model override |
| `TRANSCRIPTION_PROVIDER` | `mock` | `openai` \| `mock` |
| `TRANSCRIPTION_API_KEY` | — | STT key |
| `STORAGE_PROVIDER` | `mock` | `supabase` \| `mock` |
| `STORAGE_BUCKET` | `generated-clips` | default bucket |
| `FFMPEG_PATH` | `ffmpeg` | ffmpeg binary (on PATH or absolute) |
| `TEMP_DIR` | `./tmp` | render scratch space |
| `FREE_PROJECTS_PER_MONTH` / `FREE_MAX_SOURCE_MINUTES` | `3` / `30` | free-plan quota |
| `CORS_ORIGINS` | `http://localhost:5173` | allowed frontends |

Frontend `.env` (optional): `VITE_API_URL` for production builds.

---

## 4. Supabase database schema

Tables: `profiles`, `projects`, `transcripts`, `moments`, `clips`, `usage`, `jobs`.
Full DDL + Row Level Security in `supabase/migrations/0001_init.sql`. RLS guarantees
users only access their own projects/transcripts/moments/clips (ownership is checked
through `projects.user_id = auth.uid()`). The mock repository enforces the same
ownership in code.

---

## 5. Required SQL migrations

Run `supabase/migrations/0001_init.sql` in the Supabase SQL editor (or Supabase CLI).
It creates all tables, indexes, RLS policies, an `updated_at` trigger, and the three
storage buckets (`source-videos`, `generated-clips`, `thumbnails`) with
prefix-scoped access policies.

---

## 6. How to run locally

```bash
npm run dev          # backend + frontend together (hot reload)
# or separately:
npm --prefix backend run dev
npm --prefix frontend run dev
```

The root `package.json` uses `concurrently`; the Vite dev server proxies `/api` and
`/storage` to `http://localhost:4000`, so the frontend needs no extra config.

---

## 7. How to configure the AI provider

Set `AI_PROVIDER` and `AI_API_KEY` in `backend/.env`:

```env
AI_PROVIDER=openai        # or gemini | anthropic
AI_API_KEY=sk-...
# AI_MODEL=gpt-4o-mini    # optional
```

The provider is loaded lazily in `services/ai/index.ts`, so missing SDKs never break
mock mode. The moment-analysis prompt lives in `services/ai/aiProvider.ts`
(`MOMENT_SYSTEM_PROMPT`) and the returned JSON is validated with Zod
(`MomentAnalysisSchema`) before use.

---

## 8. How to configure transcription

Set `TRANSCRIPTION_PROVIDER` and a key:

```env
TRANSCRIPTION_PROVIDER=openai
TRANSCRIPTION_API_KEY=sk-...   # or reuse AI_API_KEY
```

`services/transcription/openaiTranscription.ts` uses Whisper with
`verbose_json` to return **segment- and word-level timestamps**. Swap in Deepgram or
any other provider by implementing the `TranscriptionProvider` interface.

---

## 9. How video processing works

The pipeline (`services/pipeline.ts`) runs as a background job (fire-and-forget from
the API, never blocking requests) and updates the project status + per-step jobs the
client polls:

```
Project (CREATED)
  → FETCHING        receive source (download or upload)
  → TRANSCRIBING    STT provider → transcript (+ word timings)
  → ANALYZING       LLM scores moments (0–100)
  → SELECTING_MOMENTS  store candidates, pre-select top N
  → (user reviews & picks)  → GENERATE
  → GENERATING_CLIPS   create clip rows
  → GENERATING_SUBTITLES
  → RENDERING        ffmpeg: trim → smart-crop → subtitles → watermark → encode
  → COMPLETED
```

**ffmpeg** (`services/video/ffmpegRenderer.ts`) produces `1080x1920` H.264/AAC MP4.
Smart-crop scales to cover and center-crops; when face detection is unavailable it
gracefully falls back to a center crop. The editor’s trim/caption/style/aspect-ratio
changes call `POST /api/clips/:id/render`, which re-runs the renderer.

---

## 10. Known limitations

- **No real video in mock mode.** Without `ffmpeg` + a real source, the renderer
  returns an honest gradient **placeholder** and the clip is flagged `mock: true`
  (UI shows a "Mock preview" badge). It is never presented as a real render.
- **Word-level highlighting** is fully animated in the editor preview; burning true
  per-word karaoke styling into the MP4 via ASS is scaffolded (segment-level SRT is
  burned) and is a near-term enhancement.
- **Face tracking** is stubbed to center-crop; wiring a detector (e.g. MediaPipe /
  OpenCV) is an isolated change in the renderer.
- **Supabase Auth** is proxied through the mock JWT in this build; swapping to
  native Supabase Auth is a config change plus using the Supabase client on the
  frontend.
- **Batch generation**, watermark, and quotas are implemented but the billing UI is a
  placeholder.

---

## 11. Mock mode

`env.MOCK_MODE` is `true` when no real AI/transcription/data credentials are set. In
mock mode the complete UI flow works end-to-end:

- sample transcript + 10 curated moments are used,
- clips are generated as placeholder posters (no ffmpeg needed),
- storage is local `./storage`, auth is a local JWT.

The UI surfaces a clear **"Running in mock mode"** notice on the dashboard so the
distinction is never hidden. Set real provider keys and `DATA_PROVIDER=supabase` to
switch to production.

---

## 12. Production deployment

1. Provision a Supabase project; run `supabase/migrations/0001_init.sql`.
2. Set `DATA_PROVIDER=supabase`, `STORAGE_PROVIDER=supabase`, and the Supabase +
   provider keys in `backend/.env`.
3. Deploy the backend (Node 20+) behind a reverse proxy with `CORS_ORIGINS` set to
   your frontend domain. Use the service-role key **only** server-side.
4. Build the frontend (`npm --prefix frontend run build`) and serve `dist/` from a
   static host / CDN, setting `VITE_API_URL`.
5. Install `ffmpeg` on the rendering host and set `FFMPEG_PATH`.
6. Move auth to Supabase Auth (recommended) or keep the JWT layer — both are behind
   the same interface.

---

## API reference (summary)

```
POST   /api/auth/signup | /login | /forgot | /me (GET) | /me (PATCH) | /logout | /oauth
POST   /api/projects                  create (URL)        POST /api/projects/upload (file)
GET    /api/projects                  list
GET    /api/projects/:id              single
GET    /api/projects/:id/status       pipeline steps + progress
GET    /api/projects/:id/moments      candidate moments
POST   /api/projects/:id/moments/select
POST   /api/projects/:id/generate     start rendering
POST   /api/projects/:id/retry
GET    /api/projects/:id/clips
GET    /api/clips/:id                 single
POST   /api/clips/:id/render          re-render with edits
POST   /api/clips/:id/retry
POST   /api/clips/:id/hooks           AI hook/title/hashtags
GET    /api/usage
GET    /api/health
```

All requests are validated with Zod; errors return friendly messages (never raw
stack traces).


## Deploy to Vercel (frontend)

The frontend is a static Vite SPA. Deploy it to Vercel; host the API separately.

1. In Vercel, **Import Git Repository** and select your repo.
2. Set **Root Directory** to `frontend`. (Build config is also in `frontend/vercel.json`.)
3. Build settings:
   - Framework Preset: **Vite**
   - Build Command: `vite build`
   - Output Directory: `dist`
4. Add Environment Variable:
   - `VITE_API_URL` = public URL of your backend (e.g. `https://clipforge-backend.onrender.com`).
     If empty, the app calls `/api` on the Vercel domain, which has no backend — set it.
5. Deploy.

### Hosting the API
The backend is a long-running Express service and cannot run on Vercel's serverless
runtime as-is. Deploy it to Render, Railway, Fly.io, or any Node host:
- Set `PORT` (host-provided), plus `DATA_PROVIDER`, `AI_PROVIDER`, `TRANSCRIPTION_PROVIDER`,
  `STORAGE_PROVIDER` and the matching API keys (see `backend/.env.example`).
- For production use `DATA_PROVIDER=supabase` + `STORAGE_PROVIDER=supabase` and apply
  `supabase/migrations/0001_init.sql` so data persists.
- Point the frontend's `VITE_API_URL` at the deployed backend URL.
- A ready-to-use Render blueprint is at `render.yaml` (repo root): it deploys the backend as a web service in mock mode. Set the Vercel frontend's `VITE_API_URL` to that Render URL (e.g. `https://clipforge-backend.onrender.com`).

The whole app also runs end-to-end in `MOCK_MODE` with no keys if every provider is `mock`.
