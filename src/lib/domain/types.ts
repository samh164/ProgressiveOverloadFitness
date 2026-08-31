// Shared domain vocabulary (CLAUDE.md sections 4, 10, 12, 27, 29).
// Kept independent of React and Supabase so domain logic stays pure/testable.

export const TRACKING_MODES = [
  "weight_reps",
  "bodyweight_reps",
  "assisted_reps",
  "reps_only",
  "duration",
] as const;
export type TrackingMode = (typeof TRACKING_MODES)[number];

export const SET_TYPES = [
  "warmup",
  "working",
  "backoff",
  "drop",
  "amrap",
  "failure",
] as const;
export type SetType = (typeof SET_TYPES)[number];

export const TRAINING_PHASES = ["gain", "maintain", "cut"] as const;
export type TrainingPhase = (typeof TRAINING_PHASES)[number];

export const PERFORMANCE_STATES = [
  "new",
  "pr",
  "improved",
  "recovering",
  "stable",
  "declined",
  "insufficient_data",
] as const;
export type PerformanceState = (typeof PERFORMANCE_STATES)[number];

export const PR_RECORD_TYPES = [
  "weight",
  "rep_at_load",
  "estimated_1rm",
  "session_volume",
  "total_reps",
  "relative_strength",
] as const;
export type PrRecordType = (typeof PR_RECORD_TYPES)[number];

/** A raw logged set, as needed by domain calculations. */
export interface WorkingSetInput {
  setType: SetType;
  weightKg: number | null;
  reps: number | null;
  isCompleted: boolean;
}

/** A single weight/reps performance, once filtered down to what's comparable. */
export interface WorkingSetPerformance {
  weightKg: number;
  reps: number;
}
