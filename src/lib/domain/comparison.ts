// Previous/recent/all-time comparison, performance-state classification, and
// trend analysis (CLAUDE.md sections 26-28, 32).

import type {
  PerformanceState,
  WorkingSetPerformance,
} from "@/lib/domain/types";

const IMPROVEMENT_E1RM_THRESHOLD = 0.015; // section 27: ~1.5%
const DECLINE_THRESHOLD = 0.03; // section 27: >3% below
// Between the improvement and decline thresholds (roughly ±2-3%, section
// 27's "stable" neutral band) classifyPerformanceState falls through to
// "stable" without a separate named constant for that range.

export interface SetComparisonResult {
  improved: boolean;
  declined: boolean;
  notes: string[];
}

/**
 * Compares two unequal sets of working sets by best comparable set and reps
 * at matched loads rather than blind aggregate volume (CLAUDE.md section 32).
 */
export function compareWorkingSets(
  today: WorkingSetPerformance[],
  previous: WorkingSetPerformance[],
): SetComparisonResult {
  if (today.length === 0 || previous.length === 0) {
    return { improved: false, declined: false, notes: [] };
  }

  const bestOf = (sets: WorkingSetPerformance[]) =>
    sets.reduce((best, s) => (s.weightKg > best.weightKg ? s : best));

  const bestToday = bestOf(today);
  const bestPrevious = bestOf(previous);
  const notes: string[] = [];

  if (bestToday.weightKg > bestPrevious.weightKg && bestToday.reps >= 1) {
    notes.push(
      `Heavier top set: ${bestToday.weightKg}kg vs ${bestPrevious.weightKg}kg previously.`,
    );
    return { improved: true, declined: false, notes };
  }

  if (
    bestToday.weightKg === bestPrevious.weightKg &&
    bestToday.reps > bestPrevious.reps
  ) {
    notes.push(
      `More reps at the same top load (${bestToday.reps} vs ${bestPrevious.reps}).`,
    );
    return { improved: true, declined: false, notes };
  }

  if (
    bestToday.weightKg === bestPrevious.weightKg &&
    bestToday.reps < bestPrevious.reps
  ) {
    notes.push(
      `Fewer reps at the same top load (${bestToday.reps} vs ${bestPrevious.reps}).`,
    );
    return { improved: false, declined: true, notes };
  }

  if (bestToday.weightKg < bestPrevious.weightKg) {
    const matchedPrevious = previous.find(
      (s) => s.weightKg === bestToday.weightKg,
    );
    if (!matchedPrevious || bestToday.reps < matchedPrevious.reps) {
      notes.push(
        `Lighter top set: ${bestToday.weightKg}kg vs ${bestPrevious.weightKg}kg previously.`,
      );
      return { improved: false, declined: true, notes };
    }
  }

  return { improved: false, declined: false, notes };
}

export interface PerformanceComparisonInput {
  hasPreviousSession: boolean;
  achievedPr: boolean;
  e1rmTodayKg: number | null;
  e1rmPreviousKg: number | null;
  /** 90-day best e1RM, excluding today (CLAUDE.md section 26). */
  e1rmRecentPeakKg: number | null;
  directImprovement: boolean;
  directDecline: boolean;
}

/** Classifies deterministic exercise performance state (CLAUDE.md section 27). */
export function classifyPerformanceState(
  input: PerformanceComparisonInput,
): PerformanceState {
  if (!input.hasPreviousSession) return "new";
  if (input.achievedPr) return "pr";

  const pctChange =
    input.e1rmTodayKg !== null &&
    input.e1rmPreviousKg !== null &&
    input.e1rmPreviousKg > 0
      ? (input.e1rmTodayKg - input.e1rmPreviousKg) / input.e1rmPreviousKg
      : null;

  const improved =
    input.directImprovement ||
    (pctChange !== null && pctChange >= IMPROVEMENT_E1RM_THRESHOLD);

  if (improved) {
    const belowRecentPeak =
      input.e1rmRecentPeakKg !== null &&
      input.e1rmTodayKg !== null &&
      input.e1rmTodayKg < input.e1rmRecentPeakKg;
    return belowRecentPeak ? "recovering" : "improved";
  }

  const declined =
    input.directDecline ||
    (pctChange !== null && pctChange <= -DECLINE_THRESHOLD);

  if (declined) return "declined";

  if (pctChange === null && !input.directImprovement && !input.directDecline) {
    return "insufficient_data";
  }

  return "stable";
}

/**
 * Escalates single-session declines into a "declining trend" only with
 * sustained evidence (CLAUDE.md section 27): 2 consecutive declines, or 2 of
 * the last 3 comparable sessions declined.
 */
export function isDecliningTrend(
  recentStatesOldestFirst: PerformanceState[],
): boolean {
  const lastThree = recentStatesOldestFirst.slice(-3);
  const lastTwo = recentStatesOldestFirst.slice(-2);

  const consecutiveDecline =
    lastTwo.length === 2 && lastTwo.every((s) => s === "declined");
  const declinedInLastThree = lastThree.filter((s) => s === "declined").length;

  return consecutiveDecline || declinedInLastThree >= 2;
}

export interface TrendSessionPoint {
  date: Date;
  bestE1rmKg: number | null;
  hadPrEvent: boolean;
}

export type TrendLabel =
  "improving" | "stable" | "recovering" | "declining" | "insufficient_data";

const MIN_SESSIONS_FOR_TREND = 3;

function average(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * 30/90-day trend label from completed comparable sessions (CLAUDE.md
 * section 28). Requires at least 3 usable sessions.
 */
export function analyzeTrend(sessions: TrendSessionPoint[]): TrendLabel {
  const usable = sessions.filter(
    (s): s is TrendSessionPoint & { bestE1rmKg: number } =>
      s.bestE1rmKg !== null,
  );
  if (usable.length < MIN_SESSIONS_FOR_TREND) return "insufficient_data";

  const sorted = [...usable].sort(
    (a, b) => a.date.getTime() - b.date.getTime(),
  );
  const mid = Math.max(1, Math.floor(sorted.length / 2));
  const earlyAvg = average(sorted.slice(0, mid).map((s) => s.bestE1rmKg));
  const lateAvg = average(sorted.slice(mid).map((s) => s.bestE1rmKg));

  const pctChange = earlyAvg > 0 ? (lateAvg - earlyAvg) / earlyAvg : 0;
  const prCount = sorted.filter((s) => s.hadPrEvent).length;
  const peak = Math.max(...sorted.map((s) => s.bestE1rmKg));
  const latest = sorted[sorted.length - 1].bestE1rmKg;

  if (pctChange >= IMPROVEMENT_E1RM_THRESHOLD || prCount >= 2) {
    return latest < peak ? "recovering" : "improving";
  }
  if (pctChange <= -DECLINE_THRESHOLD) return "declining";
  return "stable";
}

export interface HistoricalPerformancePoint {
  date: Date;
  bestE1rmKg: number | null;
}

const DEFAULT_RECENT_WINDOW_DAYS = 90; // CLAUDE.md section 4: default recent window

/** Best relevant performance within a rolling recent window (CLAUDE.md section 26). */
export function getRecentPeak(
  history: HistoricalPerformancePoint[],
  asOf: Date,
  windowDays: number = DEFAULT_RECENT_WINDOW_DAYS,
): number | null {
  const cutoff = new Date(asOf.getTime() - windowDays * 24 * 60 * 60 * 1000);
  const inWindow = history.filter(
    (p) => p.bestE1rmKg !== null && p.date >= cutoff && p.date <= asOf,
  );
  if (inWindow.length === 0) return null;
  return Math.max(...inWindow.map((p) => p.bestE1rmKg as number));
}

/** All-time best relevant performance (CLAUDE.md section 26). */
export function getAllTimeBest(
  history: HistoricalPerformancePoint[],
): number | null {
  const valid = history.filter((p) => p.bestE1rmKg !== null);
  if (valid.length === 0) return null;
  return Math.max(...valid.map((p) => p.bestE1rmKg as number));
}
