// Personal-record detection (CLAUDE.md section 25). Pure functions: callers
// supply prior bests already fetched from history; warm-up sets must already
// be excluded by the caller (or use filterComparableSets from metrics.ts).

import { bestEstimatedOneRepMax } from "@/lib/domain/metrics";
import type { PrRecordType, WorkingSetPerformance } from "@/lib/domain/types";

export interface PriorBests {
  maxWeightKg: number | null;
  /** Best reps ever completed, keyed by exact weight (kg). */
  bestRepsAtWeight: Record<number, number>;
  bestE1rmKg: number | null;
  bestSessionVolumeKg: number | null;
  bestTotalReps: number | null;
  bestRelativeStrength: number | null;
}

export const NO_PRIOR_BESTS: PriorBests = {
  maxWeightKg: null,
  bestRepsAtWeight: {},
  bestE1rmKg: null,
  bestSessionVolumeKg: null,
  bestTotalReps: null,
  bestRelativeStrength: null,
};

export interface DetectedPr {
  type: PrRecordType;
  value: number;
  secondaryValue?: number;
}

export interface PrDetectionInput {
  /** Today's comparable sets for this exercise (warm-up/drop already excluded). */
  comparableSets: WorkingSetPerformance[];
  /** Today's total session volume for this exercise (includes drop sets). */
  sessionVolumeKg: number;
  /** Today's total reps for this exercise (includes drop sets). */
  totalReps: number;
  bodyweightKg: number | null;
  prior: PriorBests;
}

/**
 * Detects newly-achieved PRs from today's performance (CLAUDE.md section
 * 25). Multiple PR types can fire in the same session.
 */
export function detectPrs(input: PrDetectionInput): DetectedPr[] {
  const prs: DetectedPr[] = [];
  const { comparableSets, prior } = input;

  const maxWeightToday = comparableSets.reduce(
    (max, s) => (s.reps >= 1 && s.weightKg > max ? s.weightKg : max),
    0,
  );
  if (
    maxWeightToday > 0 &&
    (prior.maxWeightKg === null || maxWeightToday > prior.maxWeightKg)
  ) {
    prs.push({ type: "weight", value: maxWeightToday });
  }

  for (const set of comparableSets) {
    const priorBestReps = prior.bestRepsAtWeight[set.weightKg] ?? 0;
    if (set.reps > priorBestReps) {
      prs.push({
        type: "rep_at_load",
        value: set.reps,
        secondaryValue: set.weightKg,
      });
    }
  }

  const bestE1rmToday = bestEstimatedOneRepMax(comparableSets);
  if (
    bestE1rmToday !== null &&
    (prior.bestE1rmKg === null || bestE1rmToday.valueKg > prior.bestE1rmKg)
  ) {
    prs.push({ type: "estimated_1rm", value: bestE1rmToday.valueKg });
  }

  if (
    input.sessionVolumeKg > 0 &&
    (prior.bestSessionVolumeKg === null ||
      input.sessionVolumeKg > prior.bestSessionVolumeKg)
  ) {
    prs.push({ type: "session_volume", value: input.sessionVolumeKg });
  }

  if (
    input.totalReps > 0 &&
    (prior.bestTotalReps === null || input.totalReps > prior.bestTotalReps)
  ) {
    prs.push({ type: "total_reps", value: input.totalReps });
  }

  if (input.bodyweightKg !== null && bestE1rmToday !== null) {
    const relativeStrength = bestE1rmToday.valueKg / input.bodyweightKg;
    if (
      prior.bestRelativeStrength === null ||
      relativeStrength > prior.bestRelativeStrength
    ) {
      prs.push({ type: "relative_strength", value: relativeStrength });
    }
  }

  return prs;
}

export interface AssistedSetPerformance {
  assistanceKg: number;
  reps: number;
}

export type AssistedComparisonResult = "improved" | "declined" | "stable";

/**
 * Assisted movements require inverse interpretation: less assistance for
 * the same or more reps is an improvement (CLAUDE.md sections 10, 25).
 * Compares each side's best set (least assistance, tie-broken by more reps).
 */
export function compareAssistedSets(
  today: AssistedSetPerformance[],
  previous: AssistedSetPerformance[],
): AssistedComparisonResult {
  if (today.length === 0 || previous.length === 0) return "stable";

  const bestOf = (sets: AssistedSetPerformance[]) =>
    sets.reduce((best, s) =>
      s.assistanceKg < best.assistanceKg ||
      (s.assistanceKg === best.assistanceKg && s.reps > best.reps)
        ? s
        : best,
    );

  const bestToday = bestOf(today);
  const bestPrevious = bestOf(previous);

  if (
    bestToday.assistanceKg < bestPrevious.assistanceKg &&
    bestToday.reps >= bestPrevious.reps
  ) {
    return "improved";
  }
  if (
    bestToday.assistanceKg === bestPrevious.assistanceKg &&
    bestToday.reps > bestPrevious.reps
  ) {
    return "improved";
  }
  if (
    bestToday.assistanceKg > bestPrevious.assistanceKg ||
    (bestToday.assistanceKg === bestPrevious.assistanceKg &&
      bestToday.reps < bestPrevious.reps)
  ) {
    return "declined";
  }
  return "stable";
}
