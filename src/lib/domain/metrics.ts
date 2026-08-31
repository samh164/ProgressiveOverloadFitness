// Per-set and per-session performance metrics (CLAUDE.md sections 12, 24, 29).
// Pure functions only: no Supabase, no React (section 8).

import type {
  WorkingSetInput,
  WorkingSetPerformance,
} from "@/lib/domain/types";

export type E1rmConfidence = "normal" | "low" | "unavailable";

export interface EstimatedOneRepMax {
  valueKg: number;
  confidence: E1rmConfidence;
}

const E1RM_NORMAL_MAX_REPS = 12;
const E1RM_LOW_CONFIDENCE_MAX_REPS = 15;

/**
 * Epley-formula estimated 1RM (CLAUDE.md section 24). Confidence degrades
 * past 12 reps and is marked unavailable past 15 — a 25-rep set should never
 * be treated as equivalent evidence to a low-rep strength test.
 */
export function estimateOneRepMax(
  weightKg: number,
  reps: number,
): EstimatedOneRepMax {
  if (weightKg < 0 || reps <= 0) {
    return { valueKg: 0, confidence: "unavailable" };
  }

  const valueKg = weightKg * (1 + reps / 30);

  if (reps <= E1RM_NORMAL_MAX_REPS) return { valueKg, confidence: "normal" };
  if (reps <= E1RM_LOW_CONFIDENCE_MAX_REPS)
    return { valueKg, confidence: "low" };
  return { valueKg, confidence: "unavailable" };
}

/** `volume = normalized load × reps × load_multiplier` (CLAUDE.md section 24). */
export function calculateSetVolume(
  weightKg: number,
  reps: number,
  loadMultiplier: number,
): number {
  return weightKg * reps * loadMultiplier;
}

/**
 * Sets counted toward direct performance comparisons: completed, not
 * warm-up, not drop sets. Drop sets contribute to total work but "should not
 * automatically be compared one-to-one with a straight working set"
 * (CLAUDE.md section 12).
 */
export function filterComparableSets<T extends WorkingSetInput>(
  sets: T[],
): T[] {
  return sets.filter(
    (s) =>
      s.isCompleted &&
      s.setType !== "warmup" &&
      s.setType !== "drop" &&
      s.weightKg !== null &&
      s.reps !== null,
  );
}

/**
 * Sets counted toward total session work (reps/volume): completed and not
 * warm-up. Includes drop sets, unlike `filterComparableSets`.
 */
export function filterWorkVolumeSets<T extends WorkingSetInput>(
  sets: T[],
): T[] {
  return sets.filter(
    (s) =>
      s.isCompleted &&
      s.setType !== "warmup" &&
      s.weightKg !== null &&
      s.reps !== null,
  );
}

export function toPerformances(
  sets: WorkingSetInput[],
): WorkingSetPerformance[] {
  return sets
    .filter(
      (s): s is WorkingSetInput & { weightKg: number; reps: number } =>
        s.weightKg !== null && s.reps !== null,
    )
    .map((s) => ({ weightKg: s.weightKg, reps: s.reps }));
}

/** Best e1RM among a set of performances, ignoring unavailable-confidence estimates. */
export function bestEstimatedOneRepMax(
  performances: WorkingSetPerformance[],
): EstimatedOneRepMax | null {
  const estimates = performances
    .map((p) => estimateOneRepMax(p.weightKg, p.reps))
    .filter((e) => e.confidence !== "unavailable");

  if (estimates.length === 0) return null;
  return estimates.reduce((best, e) => (e.valueKg > best.valueKg ? e : best));
}

export interface ExerciseSessionSummary {
  workingSetCount: number;
  totalReps: number;
  maxLoadKg: number | null;
  totalVolumeKg: number;
  bestE1rm: EstimatedOneRepMax | null;
  averageLoadKg: number | null;
  averageReps: number | null;
}

/** Aggregate per-exercise-session metrics (CLAUDE.md section 24). */
export function summarizeExerciseSession(
  sets: WorkingSetInput[],
  loadMultiplier: number,
): ExerciseSessionSummary {
  const volumeSets = filterWorkVolumeSets(sets);
  const performances = toPerformances(volumeSets);
  const comparablePerformances = toPerformances(filterComparableSets(sets));

  const totalVolumeKg = performances.reduce(
    (sum, p) => sum + calculateSetVolume(p.weightKg, p.reps, loadMultiplier),
    0,
  );
  const totalReps = performances.reduce((sum, p) => sum + p.reps, 0);
  const loads = performances.map((p) => p.weightKg);

  return {
    workingSetCount: volumeSets.length,
    totalReps,
    maxLoadKg: loads.length > 0 ? Math.max(...loads) : null,
    totalVolumeKg,
    bestE1rm: bestEstimatedOneRepMax(comparablePerformances),
    averageLoadKg:
      loads.length > 0 ? loads.reduce((a, b) => a + b, 0) / loads.length : null,
    averageReps:
      performances.length > 0 ? totalReps / performances.length : null,
  };
}

/** `relative_strength = best_e1RM / bodyweight` (CLAUDE.md section 25). */
export function calculateRelativeStrength(
  bestE1rmKg: number,
  bodyweightKg: number,
): number | null {
  if (bodyweightKg <= 0) return null;
  return bestE1rmKg / bodyweightKg;
}

const DEFAULT_BODYWEIGHT_FRESHNESS_DAYS = 3;

/**
 * Whether a bodyweight entry is recent enough to use for relative-strength
 * context. "If no recent bodyweight exists, do not fabricate relative
 * strength" (CLAUDE.md section 29).
 */
export function isBodyweightFresh(
  measuredAt: Date,
  asOf: Date,
  maxAgeDays: number = DEFAULT_BODYWEIGHT_FRESHNESS_DAYS,
): boolean {
  const ageMs = asOf.getTime() - measuredAt.getTime();
  const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;
  return ageMs >= 0 && ageMs <= maxAgeMs;
}
