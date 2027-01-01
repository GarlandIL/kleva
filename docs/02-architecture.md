# 02. Solution & Technical Architecture

Kleva is a TypeScript pnpm monorepo built around an **offline-first Progressive Web App (PWA)** backed by deterministic local engines and optional Supabase Postgres + Deno Edge Functions for cross-device sync and live AI coaching.

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Client["Student Browser / Android PWA (apps/student)"]
        UI["React 19 + React Router 7 + Tailwind CSS v4"]
        Store["Zustand Store (useKlevaStore.ts)"]
        Engine["@kleva/engine (Deterministic TypeScript)"]
        Schema["@kleva/content-schema (Zod Validation)"]
        DB["Dexie / IndexedDB (kleva-local)"]
        SW["Workbox Service Worker (vite-plugin-pwa)"]
        Bundled["Bundled JSON Packs (25 Syllabi, 217 Items, 25 Courses, 29 Institutions, 11 Core Lessons)"]
    end

    subgraph Cloud["Optional Cloud Layer (supabase/)"]
        PG["Supabase Postgres + RLS (profiles, responses, items, reviews)"]
        EF1["Edge Function: advise-student"]
        EF2["Edge Function: generate-lesson"]
        EF3["Edge Function: tutor-chat"]
        LLM["Gemini 2.5 Flash API"]
    end

    UI --> Store
    Store --> Engine
    Store --> DB
    Bundled --> Schema
    Schema --> Store
    UI --> EF1
    UI --> EF2
    UI --> EF3
    EF1 --> LLM
    EF2 --> LLM
    EF3 --> LLM
    DB -. "Future background sync" .-> PG
    SW -. "Precaches static shell & assets" .-> UI
```

## 2. Monorepo Package Map

| Path | Package Name | Responsibility |
| --- | --- | --- |
| `apps/student` | `@kleva/student` | React 19 + Vite 6 + Tailwind v4 PWA student application, KaTeX math rendering, interactive labs, Dexie persistence |
| `packages/content-schema` | `@kleva/content-schema` | Shared Zod schemas and strict TypeScript types (`SubjectSyllabusSchema`, `ItemSchema`, `ContentPackSchema`, `CourseCatalogSchema`, `InstitutionCatalogSchema`, `LessonDocumentSchema`, `ResponseEventSchema`) |
| `packages/engine` | `@kleva/engine` | Zero-dependency deterministic adaptive engine (diagnostic, mastery, forgetting curve, UTME score predictor, mission builder, pool shuffler, IBASS/quota advisor, daily study planner) |
| `tools/pipeline` | `@kleva/pipeline` | Content bank validation CLI (`validateCli.ts`) and item generation helpers enforcing syllabus alignment and distractor quality |
| `tools/simulator` | `@kleva/simulator` | Monte Carlo synthetic student simulator verifying diagnostic accuracy (`r >= 0.80` within 30 items) and adaptive vs random learning lift |
| `content/` | Static JSON assets | Official 25 UTME syllabi (`syllabus/`), 25 question banks (`bank/`), IBASS courses & Nigerian institutions (`courses/`), and multi-chapter lessons (`lessons/core.json`) |
| `supabase/` | Backend infra | Postgres migrations with Row-Level Security (`migrations/`) and 3 Deno Edge Functions (`functions/`) |

## 3. Offline-First Local Storage (`apps/student/src/lib/db.ts`)

Kleva stores student state locally using **Dexie (IndexedDB)** database `kleva-local` so every screen works immediately on low-end Android phones even in airplane mode:

| IndexedDB Table | Primary Key & Indexes | Stored Data |
| --- | --- | --- |
| `profile` | `id` (`"current"`) | Student name, target course ID, up to 3 target institution IDs, state of origin, 4 UTME subjects, target score, prescribed daily minutes, optional constrained minutes, exam date, O'Level grades |
| `responses` | `id`, `item_id`, `subtopic_id`, `created_at`, `synced` | Append-only event log of every diagnostic, mission, practice, and mock answer (`choice`, `correct`, `idk`, `time_ms`, `context`, `session_id`, `device_id`) |
| `packs` | `subject`, `version` | Local cache of hydrated subject content packs |

Additional lightweight local caches in `localStorage`:
- `kleva_study_note_<subtopicId>`: Personal student memory notes saved per subtopic inside the Learning Workspace.
- Cached AI-expanded `LessonDocument` entries validated through `LessonDocumentSchema`.

## 4. State & Route Architecture (`apps/student/src/`)

- **Central store (`store/useKlevaStore.ts`):** Hydrates `localDb` on boot, binds bundled packs (`data/catalog.ts`), replays `responses` through `@kleva/engine` to compute live mastery, score predictions, pacing metrics, weaknesses, university fits, prescribed study ranges, and Today's Mission.
- **Code splitting (`App.tsx`):** Every top-level screen is lazy-loaded via `React.lazy` inside a shared `ErrorBoundary` and `Suspense` fallback using the custom animated `KlevaLoader`.
- **PWA precaching (`vite.config.ts`):** Uses `vite-plugin-pwa` with `registerType: "autoUpdate"`, `cleanupOutdatedCaches: true`, `clientsClaim: true`, and `skipWaiting: true` so updated deployments take over cleanly while keeping fonts (`@fontsource/outfit`, `@fontsource/ibm-plex-sans`), KaTeX assets, and bundles available offline.

## 5. Graceful Online AI Enhancement (`supabase/functions/`)

All three AI features are strictly progressive enhancements over verified local rules:

| Edge Function | Client Caller | Offline / No-Key Fallback |
| --- | --- | --- |
| `advise-student` | `apps/student/src/lib/aiAdvisor.ts` | Verified local IBASS + Catchment/ELDS matrix explanations |
| `generate-lesson` | `apps/student/src/lib/lessons.ts` | Authored lessons in `content/lessons/core.json` + deterministic synthesizer from syllabus and bank items |
| `tutor-chat` | `apps/student/src/lib/lessons.ts` | Heading-weighted local chapter and rule matcher against the active `LessonDocument` |

Every Edge Function strips em dashes (`\u2014`) from model output and returns safe JSON fallback envelopes (`source: "local_fallback"`) if `GEMINI_API_KEY` is unset or an upstream timeout occurs.
