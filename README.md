# Kleva

> *Kleva knows what you don't know, and fixes it.*

Offline-first adaptive JAMB UTME and WAEC preparation platform for Nigerian students (Android + Web). Kleva guides candidates from verified IBASS course and university quota matching to adaptive diagnostics, an interactive Learning Workspace (`/learn/:subtopicId`), timed speed drills, and 8-key CBT mock exams across all 25 official JAMB subjects.

## Documentation

All product, architecture, UX, algorithm, content, and operations documentation lives in [`docs/`](./docs/README.md):

- [01. Product & Business Overview](./docs/01-product-and-business.md)
- [02. Solution & Technical Architecture](./docs/02-architecture.md)
- [03. App Flow & Screens Specification](./docs/03-app-flow-and-screens.md)
- [04. Adaptive Learning Engine (`@kleva/engine`)](./docs/04-adaptive-engine.md)
- [05. Dedicated Learning Workspace (`/learn/:subtopicId`)](./docs/05-learning-workspace.md)
- [06. Content Authoring & Validation Guide](./docs/06-content-authoring.md)
- [07. Deployment & Operations Guide](./docs/07-deployment-and-ops.md)
- [Design System Master Spec](./design-system/kleva/MASTER.md)
- [Contributor & AI Agent Standards](./AGENTS.md)

## Workspace Structure

- `apps/student`: Student PWA (`React 19`, `Vite 6`, `Tailwind CSS v4`, `Zustand`, `Dexie`, `KaTeX`, `vite-plugin-pwa`)
- `packages/content-schema`: Shared Zod schemas and strict TypeScript types for syllabi, items, packs, IBASS courses, Nigerian institutions, lessons, and events
- `packages/engine`: Pure deterministic TypeScript adaptive engine (diagnostic, mastery, forgetting curve, UTME score predictor, IBASS/Catchment/ELDS advisor, prescribed study planner, pool shuffler)
- `tools/pipeline`: Question bank validator CLI (`validate-bank`) and item generation helpers
- `tools/simulator`: Monte Carlo synthetic student simulator verifying diagnostic recovery and adaptive learning lift
- `content/`: Official 25 UTME syllabi (`syllabus/`), 25 question banks (`bank/`), IBASS courses & institutions (`courses/`), and multi-chapter lessons (`lessons/core.json`)
- `supabase/`: Postgres migrations with RLS (`migrations/`) and Deno Edge Functions (`advise-student`, `generate-lesson`, `tutor-chat`)
- `docs/`: Living engineering, product, UX, content, and operations documentation

## Local Development

```powershell
pnpm install
pnpm dev
```

Before pushing changes, run the full verification suite:

```powershell
pnpm build
pnpm typecheck
pnpm lint
pnpm test
```

> **Windows PowerShell note:** If `pnpm` is blocked by execution policy, run
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`
> or invoke `pnpm.cmd` (`pnpm.cmd build`, `pnpm.cmd typecheck`, `pnpm.cmd lint`, `pnpm.cmd test`).
