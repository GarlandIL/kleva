# 03. App Flow & Screens Specification

Kleva separates **course and university guidance**, **diagnostic measurement**, **untimed concept learning**, and **timed UTME exam drilling** into dedicated, single-purpose screens.

## 1. End-to-End Student Journey

```mermaid
flowchart TD
    Entry["/ (Root Redirect)"] -->|Setup incomplete| Setup["/setup (Onboarding)"]
    Entry -->|Setup complete| Today["/today (Today's Mission)"]

    subgraph Onboarding["/setup (3 Focused Paths)"]
        Intent["Welcome Screen (Choose Starting Path)"]
        Intent --> PathA["Path A: I have a course (3 steps)"]
        Intent --> PathB["Path B: Recommend courses & schools (5 steps)"]
        Intent --> PathC["Path C: Already registered 4 subjects (2 steps)"]
        PathA --> Plan["Confirm 4 Subjects, Target Score & Exam Horizon"]
        PathB --> Plan
        PathC --> Plan
    end

    Plan -->|Primary CTA| Diag["/diagnostic (Adaptive Subject Checkup)"]
    Plan -->|Skip for now| Today

    Diag -->|Complete subject| Progress["/progress (Weakness & Quota Report)"]
    Diag -->|Marked 'I haven't learned this yet'| Learn["/learn/:subtopicId (Learning Workspace)"]

    Today -->|Open focus lesson| Learn
    Today -->|Start Today's Mission| Practice["/practice?mode=mission"]
    Today -->|Timed CBT Mock| Mock["/mock (8-Key CBT Simulator)"]

    Progress -->|Learn concept / Learn| Learn
    Progress -->|Practise / Drill| Practice

    Learn -->|Move to Timed JAMB Practice| Practice
    Practice -->|Open lesson| Learn
```

## 2. Route Inventory (`apps/student/src/App.tsx`)

| Route | Component | Navigation Chrome | Purpose |
| --- | --- | --- | --- |
| `/` | Redirect | None | Routes to `/today` if setup is complete, otherwise `/setup` |
| `/setup` | `OnboardingScreen` | Focused setup header (`Back`, `KlevaLogo`, per-path `Step X of Y` progress bar) | Course/university advisor, subject combination verification, target score, and exam horizon |
| `/today` | `TodayScreen` | `AppShell` (top desktop nav / bottom mobile nav) | Vertical 4-stage Daily Mission (`Warm-up`, `Main Focus`, `Memory Review`, `Stretch`), direct lesson link for top weakness, streak, and mock shortcut |
| `/diagnostic` | `DiagnosticScreen` | `AppShell` (hidden nav during active checkup) | Adaptive per-subject checkup with `"I haven't learned this yet"` honest escape hatch and direct links to learn unmarked topics |
| `/learn/:subtopicId` | `LearningWorkspaceScreen` | Dedicated editorial header (`Study` back link + `Practise questions`) | Distraction-free multi-chapter concept workspace, subject-native interactive labs, `StepBuilderExercise`, Ready Check, Kleva Tutor, and offline Memory Notes |
| `/practice` | `PracticeScreen` | `AppShell` (hidden nav during active drill) | Study Hub (`Priority Topics` with `Learn` and `Drill` links + `UTME Speed Tricks Cheat Sheet`) and focused timed question drilling (`?mode=mission`, `?subtopic=...`, `?session=free`) |
| `/mock` | `MockScreen` | `AppShell` (hidden nav during live CBT) | Sprint and Full 4-subject timed CBT exam simulator with 8-key JAMB keyboard controls, built-in 4-function calculator, question navigator grid, and post-exam autopsy |
| `/progress` | `ProgressScreen` | `AppShell` | Predicted UTME score range (`/400`), prescribed daily study time (with tight-schedule reality check), university quota fit matrix, Top 3 Fastest Score Wins, Exam Pacing Radar, O'Level screening calculator, and full per-topic mastery breakdown |
| `*` | `NotFoundScreen` | Standalone warm-paper card | Branded 404 recovery screen with direct links back to Today or Setup |

## 3. Onboarding Flows (`/setup`)

Every onboarding screen obeys a strict **one decision per screen** rule, with smooth directional slide transitions (`animate-kleva-forward` / `animate-kleva-back`), scroll-to-top on transition, and zero 24-button walls.

### Welcome Screen (`intent`)
- Captures optional first name and lets the student pick one of three paths.
- Hides step pills and progress bars until a path is chosen.

### Path A: "I already have a course in mind" (3 Steps)
1. **Step 1 of 3 (`course`):** Searchable course catalog with faculty filter chips and indexed university counts.
2. **Step 2 of 3 (`universities`):** State of Origin selector (for Catchment & ELDS quotas), institution search, Federal/State/Private and zone filters, warnings when a searched school does not offer the course (plus alternative courses at that school), and selection of up to 3 schools.
3. **Step 3 of 3 (`plan`):** Verified 4 UTME subjects (respecting institution overrides), elective slot pickers, target UTME score stepper (`-5` / `+5`), and approximate weeks to exam (`~4`, `~8`, `12+ weeks`).

### Path B: "Recommend courses and universities for me" (5 Steps)
1. **Step 1 of 5 (`discover_career`):** Choose 1 or 2 career areas from 7 grounded clusters.
2. **Step 2 of 5 (`discover_subjects`):** Choose up to 3 strongest subjects besides Use of English using the tabbed `SubjectStreamPicker` (`Sciences`, `Commercial`, `Arts & Humanities`, `Languages` + search + pinned selected bar). Conditionally asks O'Level Maths comfort only if Mathematics is not selected.
3. **Step 3 of 5 (`discover_school_fit`):** Single cohesive university-fit card covering State of Origin, Tuition Budget Comfort, Academic Calendar Priority, and Location Preference.
4. **Step 4 of 5 (`discover_results`):** Ranked recommendations (`Best Match`, `Ambitious Target`, `Smart Alternative`) grounded in verified IBASS and quota rules, optionally enriched by `advise-student`.
5. **Step 5 of 5 (`plan`):** Confirm 4 subjects, primary institution rule, target score, and exam horizon.

### Path C: "Already registered my 4 JAMB subjects" (2 Steps)
1. **Step 1 of 2 (`subjects`):** Uses `SubjectStreamPicker` (`Use of English included` + 3 electives) with live eligible course tags underneath.
2. **Step 2 of 2 (`plan`):** Confirm target score and exam horizon.

## 4. Resilience, Accessibility & Mobile Standards

- **Error handling:** Global `ErrorBoundary` catches runtime crashes and offers clean reload/recovery options without white-screening.
- **Loading transitions:** Lazy route chunks display the animated `KlevaLoader` built from the custom ascending-K brand mark.
- **Mobile ergonomics (`375px` baseline):** Every interactive control meets `>= 44px` touch height (`min-h-11`), cards/grids apply `min-w-0` to prevent horizontal overflow, and keyboard shortcuts (`A`-`D`, `1`-`4`, `Enter`, plus CBT mock navigation keys) support both desktop and mobile learners.
