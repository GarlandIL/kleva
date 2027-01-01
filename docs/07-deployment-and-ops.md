# 07. Deployment & Operations Guide

## 1. Local Development Requirements

- **Node.js:** `>= 20.0.0`
- **Package manager:** `pnpm@10.33.0` (on Windows PowerShell with restricted execution policy, invoke `pnpm.cmd`)

```powershell
# Install workspace dependencies
pnpm.cmd install

# Start local student PWA dev server
pnpm.cmd dev

# Run full verification suite (required before committing)
pnpm.cmd build
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd test

# Preview production PWA bundle locally on port 4173
pnpm.cmd --filter @kleva/student preview --port 4173 --strictPort
```

## 2. Environment Variables

Kleva runs completely offline without any environment variables set (using verified local IBASS matrices, bundled lessons, and offline tutor matching). Configure these variables to enable live Supabase cloud sync and Gemini-powered AI enhancements:

### Client PWA (`apps/student/.env` or hosting provider env settings)

| Variable | Required? | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Optional | Supabase project URL for Edge Function calls (`advise-student`, `generate-lesson`, `tutor-chat`) |
| `VITE_SUPABASE_ANON_KEY` | Optional | Public Supabase anon key sent as `apikey` header to Edge Functions |

### Supabase Edge Functions (Secrets)

| Secret | Required for AI? | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for live LLM replies) | Google Gemini API key (`gemini-2.5-flash`) used server-side inside `advise-student`, `generate-lesson`, and `tutor-chat`. Never expose this key in client-side `VITE_*` variables. |

## 3. Supabase Database & Edge Functions (`supabase/`)

### Database Migrations
Apply SQL migrations in order via the Supabase CLI:
1. `supabase/migrations/20261229000000_init_schema.sql`: Core syllabus tables (`subjects`, `topics`, `subtopics`, `passages`, `items`), editorial review workflow (`reviewers`, `reviews`), student data (`profiles`, `responses`), indexes, and Row-Level Security policies.
2. `supabase/migrations/20261231000000_expand_subjects.sql`: Expands `public.subjects` check constraints and seeds all 25 official JAMB UTME subjects.

```powershell
supabase db push
```

### Deploying Edge Functions

```powershell
supabase secrets set GEMINI_API_KEY=<your-key>
supabase functions deploy advise-student
supabase functions deploy generate-lesson
supabase functions deploy tutor-chat
```

## 4. Production Web / PWA Hosting

- **Build command:** `pnpm --filter @kleva/student build` (or workspace `pnpm build`)
- **Output directory:** `apps/student/dist`
- **SPA Routing:** Configure host rewrite rules so all client routes (`/setup`, `/today`, `/diagnostic`, `/learn/:subtopicId`, `/practice`, `/mock`, `/progress`) serve `index.html`.
- **Service Worker Updates (`apps/student/vite.config.ts`):** `vite-plugin-pwa` builds `dist/sw.js` with `registerType: "autoUpdate"`, `cleanupOutdatedCaches: true`, `clientsClaim: true`, and `skipWaiting: true`. When verifying a fresh deploy in a browser that previously cached an older service worker, reload once to confirm the latest bundle is active.

## 5. Android Readiness Notes

The student app (`apps/student`) is structured for clean packaging as either an installable Android PWA (via Chrome "Add to Home Screen") or a native Android wrapper (Capacitor) because:
- All fonts (`@fontsource/outfit`, `@fontsource/ibm-plex-sans`), KaTeX stylesheets/fonts, icons, and question banks are bundled locally into `dist/`.
- Student state persists in IndexedDB (`Dexie`) and `localStorage` with zero hard dependency on external CDNs.
- Every primary screen is tested at `375x812` mobile viewport with `>= 44px` tap targets and zero horizontal overflow.

## 6. Release Checklist

Before merging or pushing a release to `origin/main`:
1. Confirm `pnpm.cmd build`, `pnpm.cmd typecheck`, `pnpm.cmd lint`, and `pnpm.cmd test` all pass with exit code `0`.
2. Confirm zero em dashes (`\u2014`) exist in source, content, or documentation files.
3. Update the relevant file(s) in `docs/` if routes, schemas, onboarding flows, labs, or engine formulas changed.
4. Visually verify changed screens at desktop (`1280x800`) and mobile (`375x812`) with zero console errors and zero horizontal overflow.
