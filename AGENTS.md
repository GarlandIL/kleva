# Kleva Project Standards

Every contributor and AI agent working in this repository must follow these standards.

## 1. Punctuation & Writing Style
- **Never use em dashes (`—`).** Use commas, colons, semicolons, parentheses, or full stops instead. This applies to UI copy, HTML titles, READMEs, code comments, commit messages, and documentation.
- Write clear, direct Nigerian-English copy that respects students without sounding childish or robotic.

## 2. UI/UX & Brand Craft
- **No placeholder brand assets.** Use the custom `KlevaLogo` vector mark (`apps/student/src/components/KlevaLogo.tsx`) and matching `favicon.svg`; never substitute a plain letter inside a colored box.
- **No generic AI templates.** Every screen must have intentional visual hierarchy, restrained color discipline (deep emerald `#064E3B`, warm paper `#FAF9F5`, amber spark `#D97706`, crisp ink `#0F172A`), generous touch targets (at least 44px on mobile), and high readability on low-end Android phones.
- **Offline & low-data first.** Avoid heavy media, external runtime icon/font bloat that blocks rendering, or unnecessary network calls.

## 3. Engineering Quality
- Zero shortcuts: keep TypeScript strict (`noUncheckedIndexedAccess`), validate external/content data with `@kleva/content-schema`, and keep `@kleva/engine` deterministic and unit-tested.
- Before wrapping up any code change, run `pnpm.cmd build`, `pnpm.cmd typecheck`, `pnpm.cmd lint`, and `pnpm.cmd test` (or `pnpm` equivalents) and verify all pass.
- Manage version control cleanly against `origin` (`https://github.com/GarlandIL/kleva.git`).

## 4. Living Documentation
- Keep the in-repo documentation under `docs/` (`docs/README.md` and `docs/01-*` through `docs/07-*`) and root `README.md` synchronized with the actual codebase.
- Whenever you add or change routes, onboarding flows, schemas, interactive labs, adaptive engine formulas, content counts, or Supabase Edge Functions, update the corresponding `docs/` file in the same commit.
