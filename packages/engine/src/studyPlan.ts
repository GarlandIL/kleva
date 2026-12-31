export interface StudyPlanInput {
  currentScoreMid: number;
  targetScore: number;
  weakSubtopicCount: number;
  developingSubtopicCount: number;
  unseenSubtopicCount: number;
  avgSecondsPerQuestion: number;
  weeksToExam: number;
  constrainedMinutesPerDay?: number | null;
}

export interface StudyStageSplit {
  warmUp: number;
  mainFocus: number;
  memoryReview: number;
  stretch: number;
}

export interface StudyPlanPrescription {
  minMinutesPerDay: number;
  maxMinutesPerDay: number;
  recommendedMinutes: number;
  stageSplit: StudyStageSplit;
  rationale: string;
  constraintRealityCheck: string | null;
}

function roundTo5(n: number): number {
  return Math.round(n / 5) * 5;
}

export function computePrescribedStudyRange(
  input: StudyPlanInput,
): StudyPlanPrescription {
  const scoreGap = Math.max(0, input.targetScore - input.currentScoreMid);
  const effectiveWeeks = Math.max(2, Math.min(24, input.weeksToExam || 8));

  const topicMinutesDemand =
    input.weakSubtopicCount * 90 +
    input.developingSubtopicCount * 45 +
    input.unseenSubtopicCount * 55;

  const gapDemandMinutes = scoreGap * 36;
  const totalWeeksDays = effectiveWeeks * 6; // assumes 6 focused study days/week
  const baseDaily = (topicMinutesDemand + gapDemandMinutes) / totalWeeksDays;

  const speedPenalty =
    input.avgSecondsPerQuestion > 40
      ? Math.min(18, (input.avgSecondsPerQuestion - 40) * 0.55)
      : 0;

  const rawRecommended = Math.max(20, Math.min(110, baseDaily + speedPenalty + 12));
  const recommendedMinutes = roundTo5(rawRecommended);
  const minMinutesPerDay = Math.max(20, recommendedMinutes - 10);
  const maxMinutesPerDay = Math.min(120, recommendedMinutes + 5);

  // Split recommended minutes cleanly across the 4 vertical mission stages
  const warmUp = Math.max(5, roundTo5(recommendedMinutes * 0.16));
  const mainFocus = Math.max(10, roundTo5(recommendedMinutes * 0.45));
  const memoryReview = Math.max(5, roundTo5(recommendedMinutes * 0.22));
  const stretch = Math.max(5, recommendedMinutes - warmUp - mainFocus - memoryReview);

  const backlogCount = input.weakSubtopicCount + input.developingSubtopicCount;
  const speedClause =
    input.avgSecondsPerQuestion > 40
      ? ` Speed is currently ${Math.round(input.avgSecondsPerQuestion)}s/question (target: 40s), so timed drills are included.`
      : "";

  const rationale =
    scoreGap === 0
      ? `You are already near your ${input.targetScore} target across ${backlogCount} priority topics. ${minMinutesPerDay} to ${maxMinutesPerDay} mins daily keeps retention and timing sharp.`
      : `Closing a ${scoreGap}-mark gap across ${backlogCount} weak or developing topics in ${effectiveWeeks} weeks calls for ${minMinutesPerDay} to ${maxMinutesPerDay} mins daily.${speedClause}`;

  let constraintRealityCheck: string | null = null;
  if (
    input.constrainedMinutesPerDay &&
    input.constrainedMinutesPerDay < minMinutesPerDay
  ) {
    const ratio = minMinutesPerDay / Math.max(10, input.constrainedMinutesPerDay);
    const neededWeeks = Math.ceil(effectiveWeeks * ratio);
    const extraMinutesWeekly =
      (minMinutesPerDay - input.constrainedMinutesPerDay) * 6;
    constraintRealityCheck = `At ${input.constrainedMinutesPerDay} mins/day, closing this ${scoreGap}-mark gap typically takes about ${neededWeeks} weeks unless you add ~${extraMinutesWeekly} mins over the weekend or pair a Safety university option.`;
  }

  return {
    minMinutesPerDay,
    maxMinutesPerDay,
    recommendedMinutes,
    stageSplit: { warmUp, mainFocus, memoryReview, stretch },
    rationale,
    constraintRealityCheck,
  };
}
