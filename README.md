# Kleva

> *Kleva knows what you don't know, and fixes it.*

Adaptive JAMB UTME preparation platform for Nigerian students (Android + Web).

## Workspace Structure

- `apps/student`: Student PWA (React, Vite, Tailwind, Dexie, KaTeX)
- `packages/content-schema`: Shared Zod schemas and TypeScript types for syllabus, items, packs, and events
- `packages/engine`: Pure TypeScript adaptive mastery, diagnostic, and score prediction engine
- `content/syllabus`: Official JAMB syllabus taxonomy files (JSON)
- `supabase/`: Postgres schema, RLS policies, and triggers

## Local Development

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm lint
pnpm dev
```

> **Windows PowerShell note:** If `pnpm` is blocked by execution policy, run:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`
> or invoke `pnpm.cmd`.
