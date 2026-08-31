// Data layer: turns raw Supabase rows into the shapes the domain layer
// expects (CLAUDE.md section 8 — keep Supabase calls out of the domain
// layer and out of presentation components). Server-only.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { HistoricalPerformancePoint } from "@/lib/domain/comparison";
import { NO_PRIOR_BESTS, type PriorBests } from "@/lib/domain/prs";
import type { WorkingSetPerformance } from "@/lib/domain/types";

type TypedClient = SupabaseClient<Database>;

/** All of the user's other completed sessions containing this exercise, oldest first. */
async function getPriorSessionExerciseIds(
  supabase: TypedClient,
  userId: string,
  exerciseId: string,
  excludeSessionId: string,
): Promise<{ sessionExerciseId: string; startedAt: string }[]> {
  const { data: sessions } = await supabase
    .from("workout_sessions")
    .select("id, started_at")
    .eq("user_id", userId)
    .eq("status", "completed")
    .neq("id", excludeSessionId);

  const sessionIds = (sessions ?? []).map((s) => s.id);
  if (sessionIds.length === 0) return [];

  const startedAtBySessionId = new Map(
    (sessions ?? []).map((s) => [s.id, s.started_at]),
  );

  const { data: sessionExercises } = await supabase
    .from("session_exercises")
    .select("id, session_id")
    .eq("exercise_id", exerciseId)
    .in("session_id", sessionIds);

  return (sessionExercises ?? [])
    .map((se) => ({
      sessionExerciseId: se.id,
      startedAt: startedAtBySessionId.get(se.session_id) ?? "",
    }))
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}

export interface PriorExerciseContext {
  /** Historical (session date, best e1RM) points, most recent last. */
  history: HistoricalPerformancePoint[];
  /** The immediately preceding completed session's comparable sets, if any. */
  previousComparableSets: WorkingSetPerformance[];
  previousE1rmKg: number | null;
  priorBests: PriorBests;
}

/** Gathers everything the domain layer needs to evaluate today's performance. */
export async function fetchPriorExerciseContext(
  supabase: TypedClient,
  userId: string,
  exerciseId: string,
  excludeSessionId: string,
): Promise<PriorExerciseContext> {
  const priorSessionExercises = await getPriorSessionExerciseIds(
    supabase,
    userId,
    exerciseId,
    excludeSessionId,
  );

  const sessionExerciseIds = priorSessionExercises.map(
    (p) => p.sessionExerciseId,
  );

  const { data: metrics } =
    sessionExerciseIds.length > 0
      ? await supabase
          .from("exercise_session_metrics")
          .select("session_exercise_id, best_e1rm_kg")
          .in("session_exercise_id", sessionExerciseIds)
      : {
          data: [] as {
            session_exercise_id: string;
            best_e1rm_kg: number | null;
          }[],
        };

  const e1rmBySessionExerciseId = new Map(
    (metrics ?? []).map((m) => [m.session_exercise_id, m.best_e1rm_kg]),
  );

  const history: HistoricalPerformancePoint[] = priorSessionExercises.map(
    (p) => ({
      date: new Date(p.startedAt),
      bestE1rmKg: e1rmBySessionExerciseId.get(p.sessionExerciseId) ?? null,
    }),
  );

  const mostRecent = priorSessionExercises[priorSessionExercises.length - 1];
  const previousE1rmKg = mostRecent
    ? (e1rmBySessionExerciseId.get(mostRecent.sessionExerciseId) ?? null)
    : null;

  let previousComparableSets: WorkingSetPerformance[] = [];
  if (mostRecent) {
    const { data: previousSets } = await supabase
      .from("sets")
      .select("weight_kg, reps, set_type, is_completed")
      .eq("session_exercise_id", mostRecent.sessionExerciseId)
      .order("sort_order");

    previousComparableSets = (previousSets ?? [])
      .filter(
        (s) =>
          s.is_completed &&
          s.set_type !== "warmup" &&
          s.set_type !== "drop" &&
          s.weight_kg !== null &&
          s.reps !== null,
      )
      .map((s) => ({
        weightKg: s.weight_kg as number,
        reps: s.reps as number,
      }));
  }

  const { data: priorRecords } = await supabase
    .from("personal_records")
    .select("record_type, value, secondary_value")
    .eq("user_id", userId)
    .eq("exercise_id", exerciseId);

  const priorBests: PriorBests = { ...NO_PRIOR_BESTS, bestRepsAtWeight: {} };
  for (const record of priorRecords ?? []) {
    switch (record.record_type) {
      case "weight":
        priorBests.maxWeightKg = Math.max(
          priorBests.maxWeightKg ?? 0,
          record.value,
        );
        break;
      case "rep_at_load":
        if (record.secondary_value !== null) {
          const weight = record.secondary_value;
          priorBests.bestRepsAtWeight[weight] = Math.max(
            priorBests.bestRepsAtWeight[weight] ?? 0,
            record.value,
          );
        }
        break;
      case "estimated_1rm":
        priorBests.bestE1rmKg = Math.max(
          priorBests.bestE1rmKg ?? 0,
          record.value,
        );
        break;
      case "session_volume":
        priorBests.bestSessionVolumeKg = Math.max(
          priorBests.bestSessionVolumeKg ?? 0,
          record.value,
        );
        break;
      case "total_reps":
        priorBests.bestTotalReps = Math.max(
          priorBests.bestTotalReps ?? 0,
          record.value,
        );
        break;
      case "relative_strength":
        priorBests.bestRelativeStrength = Math.max(
          priorBests.bestRelativeStrength ?? 0,
          record.value,
        );
        break;
    }
  }

  return { history, previousComparableSets, previousE1rmKg, priorBests };
}

export interface QuickPreviousContext {
  previousComparableSets: WorkingSetPerformance[];
  previousE1rmKg: number | null;
  nextTargetReasonText: string | null;
}

/**
 * Lightweight previous-performance + suggested-target lookup for display
 * while actively logging a set (CLAUDE.md sections 15, 31 — "previous
 * performance visible without navigating away").
 */
export async function fetchQuickPreviousContext(
  supabase: TypedClient,
  userId: string,
  exerciseId: string,
  excludeSessionId: string,
): Promise<QuickPreviousContext> {
  const [{ previousComparableSets, previousE1rmKg }, { data: target }] =
    await Promise.all([
      fetchPriorExerciseContext(supabase, userId, exerciseId, excludeSessionId),
      supabase
        .from("progression_targets")
        .select("reason_text")
        .eq("user_id", userId)
        .eq("exercise_id", exerciseId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  return {
    previousComparableSets,
    previousE1rmKg,
    nextTargetReasonText: target?.reason_text ?? null,
  };
}

/** Most recent bodyweight entry, if any. */
export async function fetchLatestBodyweight(
  supabase: TypedClient,
  userId: string,
): Promise<{ weightKg: number; measuredAt: Date } | null> {
  const { data } = await supabase
    .from("bodyweight_entries")
    .select("weight_kg, measured_at")
    .eq("user_id", userId)
    .order("measured_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) return null;
  return { weightKg: data.weight_kg, measuredAt: new Date(data.measured_at) };
}
