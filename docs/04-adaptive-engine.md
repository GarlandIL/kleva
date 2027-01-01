# 04. Adaptive Learning Engine (`@kleva/engine`)

`@kleva/engine` is a pure, deterministic, zero-runtime-dependency TypeScript package tested by both unit suites (`packages/engine/tests/`, 23 tests) and a Monte Carlo synthetic student simulator (`tools/simulator/`).

## 1. Engine Configuration (`packages/engine/src/config.ts`)

| Parameter | Default | Role |
| --- | --- | --- |
| `guessingFloorC` | `0.2` | 4-option multiple-choice guessing floor in IRT probability calculation |
| `k0` | `0.8` | Base learning-rate step for theta updates |
| `alpha` | `0.15` | Diminishing step decay as item count grows |
| `diagnosticK` | `1.2` | Faster initial step size during adaptive diagnostics |
| `mockKMultiplier` | `0.5` | Damped update weight during timed mock exams |
| `priorTheta` | `0` | Neutral starting latent ability before first evidence |
| `initialStabilityDays` | `2` | Initial spaced-repetition memory half-life |
| `stabilityGrowth` | `2.2` | Stability multiplier on successful recall |
| `stabilityDecay` | `0.5` | Stability contraction after an incorrect answer |
| `maxStabilityDays` | `120` | Upper cap on retention interval |
| `reviewThresholdR` | `0.85` | Retrievability threshold below which a topic becomes due for Memory Review |
| `targetPracticeP` | `0.7` | Target probability of success when picking practice item difficulty |
| `masteryGateM` / `masteryGateN` | `70` / `6` | Minimum score and attempt count before gating out of active remediation |
| `masteredM` / `masteredS` | `80` / `14` | Threshold (`>= 80%` mastery and `>= 14` days stability) for `mastered` band |
| `recencyExclusionDays` | `14` | Window to avoid repeating recently seen question IDs |
| `prereqPropagationFactor` | `0.3` | Fraction of mastery signal propagated to prerequisite subtopics |

## 2. Core Modules

### A. Mastery, Forgetting Curve & Prerequisites (`mastery.ts`)
- Tracks per-subtopic latent ability ($\theta$), attempt count ($n$), stability in days ($S$), and last-practiced timestamp.
- Computes probability of answering an item of difficulty $b$ correctly via a 3PL-style curve with guessing floor $c = 0.2$:
  $$P(\text{correct} \mid \theta, b) = c + \frac{1 - c}{1 + e^{-(\theta - b)}}$$
- Applies exponential retrievability decay over elapsed days $t$:
  $$R(t) = e^{-t / S}$$
- Converts $(\theta, R)$ into a `0` to `100` mastery score and classifies each subtopic into `not_started`, `weak`, `developing`, `proficient`, or `mastered`.
- Propagates partial evidence (`0.3x`) along prerequisite links defined in each syllabus JSON and flags `needs_check` when a student fails a dependent topic whose prerequisite is weak.

### B. Adaptive Diagnostic (`diagnostic.ts`)
- `createDiagnosticSession`, `selectNextDiagnosticItem`, and `recordDiagnosticAnswer` select high-information items across syllabus subtopics using higher update gain (`diagnosticK = 1.2`).
- Supports honest `"I haven't learned this yet"` (`idk: true`) submissions, which register a knowledge gap cleanly without inflating guessing noise.
- Verified by `tools/simulator` to recover true student ability with correlation `r >= 0.80` within 30 items and outperform random practice on weak topics.

### C. UTME Score Predictor & Pacing (`score.ts`)
- `predictUtmeScore` projects each of the student's 4 UTME subjects onto a `0` to `100` scale weighted by `jamb_weight`, producing a realistic `low / mid / high` range out of `400`.
- Computes exam pacing statistics (`avg_seconds_per_question` and `slowest_topics`) benchmarked against the official 180-question / 120-minute UTME pace (`40s` per question).

### D. Daily Mission Builder & Pool Shuffler (`mission.ts`, `pool.ts`)
- `buildTodayMission` assembles a 4-stage study queue (`Warm-up`, `Main Focus`, `Memory Review`, `Stretch`) prioritized by `impact_score = jamb_weight * mastery_gap`.
- `selectShuffledPoolItems` deterministically shuffles unseen bank items first and avoids repeating recently answered items (`recencyExclusionDays`) while isolating `mock` pool items from everyday practice.

### E. IBASS, Catchment & ELDS Quota Advisor (`courses.ts`, `advisor.ts`)
- `resolveInstitutionCourseRule` computes the effective course combination (respecting institution-specific overrides and O'Level notes) and assigns each university a realistic quota bracket based on the student's `stateOfOrigin`:
  - **Merit (45%):** National merit cut-off benchmark.
  - **Catchment Eligible (35%):** Reduced cut-off when the student's state is in the university's catchment list.
  - **ELDS Quota (20%):** Educationally Less Developed States concession when eligible.
  - **Open Merit:** Private universities without federal quota brackets.
- `getUniversitiesForCourse` separates institutions offering the target course from searched institutions that do not offer it (returning related alternative courses at that school).
- `recommendPathsFromProfile` ranks degree and school matches (`Best Match`, `Ambitious Target`, `Smart Alternative`) across career areas, subject strengths, O'Level Maths comfort, tuition budget, calendar stability, location preference, and quota eligibility.

### F. Prescribed Daily Study Range (`studyPlan.ts`)
- `computePrescribedStudyRange` calculates `minMinutesPerDay`, `maxMinutesPerDay`, and the 4-stage time split (`warmUp`, `mainFocus`, `memoryReview`, `stretch`) from:
  - Score gap (`targetScore - currentScoreMid`, `36 mins` per mark),
  - Topic backlog (`90 mins` per weak topic, `45 mins` per developing topic, `55 mins` per unseen topic),
  - Weeks to UTME (`6` study days per week, clamped between `2` and `24` weeks), and
  - Speed penalty when average time exceeds `40s` per question.
- Includes a `constraintRealityCheck` warning if a student enters a tight schedule (`Only 20m/day`, `30m/day`, `45m/day`) below their prescribed minimum.
