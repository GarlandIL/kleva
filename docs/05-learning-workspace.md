# 05. Dedicated Learning Workspace (`/learn/:subtopicId`)

Kleva separates **concept building** from **timed exam drilling**. Whenever a student taps `Learn`, `Learn concept`, `Open lesson`, or a topic marked `"I haven't learned this yet"`, Kleva opens `/learn/:subtopicId` (`apps/student/src/screens/LearningWorkspaceScreen.tsx`).

## 1. Pedagogical & Editorial Design Principles

1. **Concrete intuition before algebraic formulas:** Every lesson starts with small numbers, everyday Nigerian scenarios, or concrete sentences before naming formal laws.
2. **Editorial study canvas (no generic SaaS cards):** Renders directly on warm paper (`#FAF9F5`) with a `max-w-[65ch]` reading column, `1px` hairline dividers (`#DDD9CE`), slim `2px` left accent bars (`#064E3B` emerald for intuition, `#D97706` amber for speed shortcuts), and zero sparkle buttons, stacked pastel alert boxes, or hidden cramped tabs.
3. **Two-pane desktop, bottom-drawer mobile:**
   - Desktop (`lg` and up): Left `lg:col-span-8` reading canvas + sticky right `lg:col-span-4` rail (`lg:sticky lg:top-20`, enabled by `overflow-x-clip` on the page wrapper) containing the **Lesson Outline**, **Ask Kleva Tutor**, and offline **My Memory Note**.
   - Mobile (`< lg`): Full-width reading column + sticky bottom bar (`Ask Kleva Tutor` drawer toggle + `Practise` CTA, both `>= 44px` tall).
4. **KaTeX math rendering everywhere:** Headings, prose, concrete examples, Lesson Outline items, tutor prompt chips, rule labels, hints, and tutor replies all pass through `MathText.tsx`.

## 2. Lesson Document Structure (`LessonDocumentSchema`)

Defined in `packages/content-schema/src/lesson.ts` and validated across `content/lessons/core.json`:

| Field | Purpose |
| --- | --- |
| `subtopic_id`, `subject`, `title`, `subtitle` | Ties the lesson to an exact syllabus subtopic |
| `chapters[]` | 2 to 5 progressive chapters (`id`, `heading`, `body`), each optionally embedding a `concrete_example`, `lab_widget`, or `step_builder` |
| `rules_recap[]` | Compact summary table (`label`, `formula_or_rule`) earned at the end of the lesson |
| `ready_check[]` | 2 untimed multiple-choice checks with progressive `hint` toggles and clear `explanation` feedback |
| `speed_trick` | Exam-day 40-second shortcut unlocked after conceptual understanding |
| `ai_prompt_suggestions[]` | 3 topic-specific doubt prompts students can tap directly in Ask Kleva Tutor |

Currently `content/lessons/core.json` ships **11 deeply authored multi-chapter lessons** covering high-weight UTME bottlenecks (`MTH.NUM.INDICES`, `MTH.ALG.QUADRATIC`, `ENG.STRUCT.CONCORD`, `ENG.ORAL.STRESS`, `ENG.NOVEL.LEKKI`, `PHY.MECH.MOTION`, `CHM.STOICH.MOLES`, `BIO.CELL.DIFFUSION_OSMOSIS`, `ECO.MICRO.ELASTICITY`, `GOV.NIG.CONSTITUTIONS`, and `LIT.GEN.FIGURES`). Any other subtopic across all 25 UTME subjects is automatically synthesized into a valid `LessonDocument` offline by `getLessonDocument` in `apps/student/src/lib/lessons.ts`, with optional online expansion via `generate-lesson`.

## 3. Subject-Native Interactive Labs (`apps/student/src/components/labs/`)

| Component | Lab Type Key | Subjects & What Students Manipulate |
| --- | --- | --- |
| `PowerLadderLab.tsx` | `power_ladder` | Mathematics: Step bases (`2`, `3`, `5`, `10`) down from `+4` past `0` to `-3` to see why $a^0 = 1$ and $a^{-n} = 1/a^n$ (never negative), plus a 3-step Root-First Fraction Lab ($27^{2/3}$, $27^{-2/3}$, $16^{-3/4}$) |
| `SentenceXRayLab.tsx` | `sentence_xray` / `stress_stepper` | Use of English: Cross out distracting prepositional phrases to reveal the true subject-verb pair (`concord`), or tap syllables to test primary word stress (`stress`) |
| `MoleBridgeLab.tsx` | `mole_bridge` | Chemistry: Adjust volume ($\text{cm}^3$) and molarity ($\text{mol/dm}^3$) sliders to watch live $\text{cm}^3 \to \text{dm}^3 \to \text{mol NaOH} \to 1:2\text{ H}_2\text{SO}_4$ stoichiometry conversions |
| `CellTonicityLab.tsx` | `cell_tonicity` | Biology: Switch between Hypotonic, Isotonic, and Hypertonic solutions and compare Animal Red Blood Cell (`Lysis` / `Crenation`) vs Plant Cell (`Turgid` / `Plasmolysis`) |
| `TimelineCompareLab.tsx` | `timeline_compare` | Government & Literature: Interactive Nigerian constitutional timeline (`1922 Clifford` through `1954 Lyttelton`) and *The Lekki Headmaster* character/conflict explorer |
| `StepBuilderExercise.tsx` | `step_builder` | Cross-subject inline equation/reasoning fill-in-the-blanks with option-specific diagnostic feedback (`feedback_by_option`) explaining why each common JAMB trap fails |

## 4. Contextual Kleva Tutor & Offline Memory Notes

- **Online mode:** When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured and the browser is online, `askKlevaTutor` posts the active chapter heading, lesson rules, recent conversation turns, and student question to `supabase/functions/tutor-chat`.
- **Offline fallback (`source: "local_fallback"`):** When offline or without cloud keys, `askKlevaTutor` runs a deterministic heading-weighted keyword matcher (`3x` weight on chapter headings, `1x` on chapter prose and concrete examples, plus normalized algebraic tokens such as `a^0`, `2^0`, and negative exponents) to return the exact chapter explanation answering the student's question.
- **Offline Memory Notes:** Saved per subtopic in `localStorage` under `kleva_study_note_<subtopicId>` and mirrored cleanly between the desktop sidebar and mobile drawer.
