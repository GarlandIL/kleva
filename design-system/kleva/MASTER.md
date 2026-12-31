# Kleva Design System Master

> Source of truth for Kleva student UI (`apps/student`). Synthesized from `ui-ux-pro-max`, `frontend-design`, and `web-design-guidelines`.

## 1. Visual Philosophy: Exam-Hall Precision meets Quiet Study Sheet
- **Flat structural hierarchy:** `1px` hairline dividers (`#DDD9CE`) and clear typographic scale organize content. Never wrap passive content in identical rounded shadow cards.
- **One focal point per screen:** Let the primary artifact dominate (Weakness Matrix, Predicted Score Range, or Question Sheet) while chrome stays quiet.
- **Anti-template discipline:** Zero tracked-out ALL-CAPS eyebrow labels above every heading, zero middle-dot meta strings, zero decorative gradients, and **zero em dashes**.
- **Offline & low-data first:** Self-hosted Latin font subsets (`@fontsource/outfit`, `@fontsource/ibm-plex-sans`) and local KaTeX assets. Zero external CDN font blocking.

## 2. Color Tokens
| Token | Value | Usage |
|---|---|---|
| `--bg-canvas` | `#F6F5F0` | Primary viewport paper surface |
| `--bg-surface` | `#FFFFFF` | Active study sheets, answer rows, CBT workspace |
| `--bg-subtle` | `#ECEAE3` | Recessed tracks, secondary containers |
| `--ink-primary` | `#111827` | Headings, stems, high-contrast copy |
| `--ink-secondary` | `#4B5563` | Supporting explanations, metadata (>= 4.5:1 on canvas/surface) |
| `--border-hairline` | `#DDD9CE` | Hairline structural rules and resting interactive borders |
| `--brand-primary` | `#064E3B` | Deep Academic Emerald: primary CTAs, active selections, brand spine |
| `--brand-accent` | `#D97706` | Insight Amber: gaps, target score markers, "aha" highlights |
| `--state-mastered` | `#047857` | Mastered band (>= 80% and >= 14d stability) |
| `--state-developing` | `#B45309` | Developing band (40% to 59%) |
| `--state-weak` | `#B91C1C` | Weak band (< 40%) and error states |

## 3. Typography
- **Display & Headings:** `Outfit` (600, 700, 800), `text-wrap: balance`.
- **Body & Questions:** `IBM Plex Sans` (400, 500, 600) for clear `1/l/I` and `0/O` distinction in STEM problems. Line length <= 72ch, `line-height: 1.55`.
- **Numbers & Timers:** `font-variant-numeric: tabular-nums` everywhere scores, countdowns, and percentages appear.
- **Maths:** `KaTeX` rendered inline or block from local assets.

## 4. Interaction & Accessibility Gate
- Minimum touch target `44px x 44px` (`min-h-11` / `min-h-12` on interactive rows).
- `touch-action: manipulation` on all interactive controls; `focus-visible` emerald ring on keyboard focus.
- Never convey mastery or correctness by color alone; always pair with label + icon.
- Respect `prefers-reduced-motion: reduce`; animate only `transform` and `opacity`, never `transition: all`.
