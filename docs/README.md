# Kleva Documentation

This folder holds the living product, architecture, UX, engine, content, and operations documentation for **Kleva**. Every document reflects the actual implemented codebase in this repository.

## Reading Order

| Document | Audience | What It Covers |
| --- | --- | --- |
| [01-product-and-business.md](./01-product-and-business.md) | Founders, product, contributors | Nigerian JAMB/WAEC problem statement, product principles, free-first rollout strategy, success metrics |
| [02-architecture.md](./02-architecture.md) | Engineers | Monorepo packages, offline-first PWA (`Dexie` + `Zustand` + `Workbox`), Supabase schema, and Deno Edge Functions |
| [03-app-flow-and-screens.md](./03-app-flow-and-screens.md) | Product, UI/UX, frontend | End-to-end student flows, all routes, 3 onboarding tracks, error boundaries, and mobile craft rules |
| [04-adaptive-engine.md](./04-adaptive-engine.md) | Engineers, learning science | Deterministic `@kleva/engine` algorithms: diagnostic, mastery, forgetting curve, UTME predictor, quota advisor, and prescribed study time |
| [05-learning-workspace.md](./05-learning-workspace.md) | Frontend, content, pedagogy | Editorial `/learn/:subtopicId` workspace, `LessonDocumentSchema`, subject-native labs, `StepBuilderExercise`, Kleva Tutor, and offline notes |
| [06-content-authoring.md](./06-content-authoring.md) | Content authors, SMEs | Authoring and validating the 25 UTME syllabi, question banks, IBASS courses, institutions, and multi-chapter lessons |
| [07-deployment-and-ops.md](./07-deployment-and-ops.md) | DevOps, release owners | Environment variables, Supabase migrations, Edge Functions (`advise-student`, `generate-lesson`, `tutor-chat`), PWA builds, and Android readiness |

## Related Files Outside `docs/`

- [README.md](../README.md): Repository quick-start and workspace scripts.
- [AGENTS.md](../AGENTS.md): Mandatory contributor and AI-agent quality standards (including documentation maintenance rules).
- [design-system/kleva/MASTER.md](../design-system/kleva/MASTER.md): Brand colors, typography, custom `KlevaLogo` rules, and UI anti-pattern guidelines.
