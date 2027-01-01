# 06. Content Authoring & Validation Guide

All curriculum content in Kleva lives as version-controlled JSON under `content/` and is strictly validated at build and test time by `@kleva/content-schema` and `@kleva/pipeline`.

## 1. Current Verified Content Inventory

| Directory / File | Schema | Current Verified Coverage |
| --- | --- | --- |
| `content/syllabus/*.json` | `SubjectSyllabusSchema` | **25** official JAMB UTME subjects (`ENG`, `MTH`, `PHY`, `CHM`, `BIO`, `AGR`, `ECO`, `COM`, `ACC`, `GOV`, `LIT`, `CRS`, `IRS`, `GEO`, `HIS`, `CSC`, `PHE`, `HEC`, `ART`, `MUS`, `FRE`, `ARB`, `HAU`, `IGB`, `YOR`) |
| `content/bank/*.json` | `ItemSchema` / `ContentPackSchema` | **25** subject banks containing **217** validated UTME items (`>= 40` items each in `ENG` and `MTH`, expanding across all 25 subjects) |
| `content/courses/ibass.json` | `CourseCatalogSchema` | **25** Nigerian degree tracks with compulsory subjects, elective slots, O'Level rules, and cut-off benchmarks |
| `content/courses/institutions.json` | `InstitutionCatalogSchema` | **29** Nigerian Federal, State, and Private universities with geopolitical zones, catchment states, ELDS applicability, course availability, and school-specific IBASS overrides |
| `content/lessons/core.json` | `LessonCatalogSchema` | **11** deeply authored multi-chapter lessons with interactive lab bindings and StepBuilder exercises |

## 2. Subtopic ID Convention

Every syllabus subtopic, bank item, and lesson shares a strict three-part uppercase identifier enforced by `SubtopicIdSchema`:

```text
<SUBJECT_CODE>.<TOPIC_CODE>.<SUBTOPIC_CODE>
Examples:
  MTH.NUM.INDICES
  ENG.STRUCT.CONCORD
  CHM.STOICH.MOLES
  BIO.CELL.DIFFUSION_OSMOSIS
```

- Every item's `subtopic_id` must exist in its matching `content/syllabus/<subject>.json`.
- Every `jamb_weight` across a subject's syllabus is normalized in `(0, 1]` and reflects official JAMB examination weighting.

## 3. Adding or Updating Question Bank Items

Each item in `content/bank/<subject>.json` must conform to `ItemSchema` (`packages/content-schema/src/item.ts`):

- **Unique `id`** and valid **`subtopic_id`**.
- **Four distinct options (`A`, `B`, `C`, `D`)** with a single verified `answer`.
- **Full structured `explanation`:**
  - `key_idea`: Core concept in plain Nigerian English.
  - `steps`: Ordered solution steps (using KaTeX `$...$` inline math where needed).
  - `why_not`: Diagnostic reasons explaining why wrong distractors fail.
  - `tip` / optional `speed_trick`: Practical 40-second UTME exam shortcut.
- **Pool tagging (`pool`):** `"practice"`, `"diagnostic"`, or `"mock"`. Items tagged `"mock"` are reserved for timed CBT simulations so students do not memorize mock questions during daily drills.
- **Punctuation rule:** Never include em dashes (`\u2014`) anywhere in stems, options, explanations, or JSON strings.

## 4. Adding Multi-Chapter Lessons (`content/lessons/core.json`)

When authoring a new deep lesson:
1. Match `subtopic_id` and `subject` to an existing syllabus entry.
2. Write 2 to 5 chapters that build from concrete arithmetic or everyday Nigerian examples before presenting formal equations or definitions.
3. Escape backslashes cleanly in JSON strings (for example `"$\\sqrt[3]{27} = 3$"`).
4. Attach an existing interactive `lab_widget.type` (`power_ladder`, `sentence_xray`, `stress_stepper`, `mole_bridge`, `cell_tonicity`, `timeline_compare`) or add a `step_builder` with per-option wrong-choice feedback (`feedback_by_option`).
5. Provide 2 untimed `ready_check` items with progressive `hint` strings, a clear `speed_trick`, and 3 student-friendly `ai_prompt_suggestions` (wrapping any formulas in `$...$`).

## 5. Running Automated Content Validation

Always validate content changes before committing:

```powershell
# Build schemas and run all schema, syllabus, lesson, and question bank checks
pnpm.cmd build
pnpm.cmd test

# Run the standalone bank quality validator CLI
pnpm.cmd --filter @kleva/pipeline validate-bank
```

The test suite automatically verifies:
- All 25 syllabi and 25 question banks against `@kleva/content-schema`.
- Referential integrity between `items[].subtopic_id` and syllabus subtopics (`tools/pipeline/tests/pipeline.test.ts`).
- `ibass.json`, `institutions.json`, and `core.json` against `CourseCatalogSchema`, `InstitutionCatalogSchema`, and `LessonCatalogSchema`.
