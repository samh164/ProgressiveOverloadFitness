// Orchestrates the deterministic completion analysis from CLAUDE.md section
// 19: per-exercise metrics, PR detection, performance-state classification,
// and a next-session target — then persists it. Server-only.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import {
  fetchLatestBodyweight,
  fetchPriorExerciseContext,
} from "@/lib/data/exercise-history";
import {
  classifyPerformanceState,
  compareWorkingSets,
  getAllTimeBest,
  getRecentPeak,
} from "@/lib/domain/comparison";
import {
  filterComparableSets,
  isBodyweightFresh,
  summarizeExerciseSession,
  toPerformances,
} from "@/lib/domain/metrics";
import { detectPrs } from "@/lib/domain/prs";
import { suggestNextTarget } from "@/lib/domain/progression";
import type { PerformanceState, WorkingSetInput } from "@/lib/domain/types";

type TypedClient = SupabaseClient<Database>;

/**
 * Runs and persists the full completion analysis for one finished session.
 * Never blocks/throws the finish flow on an individual exercise failing —
 * logs and continues, since a raw session/set record must never be lost
 * over a derived-metric bug (CLAUDE.md section 51).
 */
export async function completeWorkoutAnalysis(
  supabase: TypedClient,
  userId: string,
  sessionId: string,
): Promise<void> {
  const { data: session } = await supabase
    .from("workout_sessions")
    .select("started_at, training_phase_snapshot")
    .eq("id", sessionId)
    .single();
  if (!session) return;

  const asOf = new Date(session.started_at);

  const { data: sessionExercises } = await supabase
    .from("session_exercises")
    .select(
      "id, exercise_id, target_rep_min_snapshot, target_rep_max_snapshot, preferred_increment_kg_snapshot",
    )
    .eq("session_id", sessionId);
  if (!sessionExercises || sessionExercises.length === 0) return;

  const exerciseIds = [
    ...new Set(sessionExercises.map((se) => se.exercise_id)),
  ];
  const { data: exercises } = await supabase
    .from("exercises")
    .select("id, load_multiplier")
    .in("id", exerciseIds);
  const loadMultiplierByExerciseId = new Map(
    (exercises ?? []).map((e) => [e.id, e.load_multiplier]),
  );

  const latestBodyweight = await fetchLatestBodyweight(supabase, userId);
  const bodyweightKg =
    latestBodyweight && isBodyweightFresh(latestBodyweight.measuredAt, asOf)
      ? latestBodyweight.weightKg
      : null;

  for (const sessionExercise of sessionExercises) {
    const { data: rawSets } = await supabase
      .from("sets")
      .select("set_type, weight_kg, reps, is_completed")
      .eq("session_exercise_id", sessionExercise.id);

    const sets: WorkingSetInput[] = (rawSets ?? []).map((s) => ({
      setType: s.set_type as WorkingSetInput["setType"],
      weightKg: s.weight_kg,
      reps: s.reps,
      isCompleted: s.is_completed,
    }));

    const loadMultiplier =
      loadMultiplierByExerciseId.get(sessionExercise.exercise_id) ?? 1;
    const summary = summarizeExerciseSession(sets, loadMultiplier);
    const comparablePerformances = toPerformances(filterComparableSets(sets));

    if (comparablePerformances.length === 0) continue; // nothing to compare/analyze

    const context = await fetchPriorExerciseContext(
      supabase,
      userId,
      sessionExercise.exercise_id,
      sessionId,
    );

    const prs = detectPrs({
      comparableSets: comparablePerformances,
      sessionVolumeKg: summary.totalVolumeKg,
      totalReps: summary.totalReps,
      bodyweightKg,
      prior: context.priorBests,
    });

    const { improved, declined } = compareWorkingSets(
      comparablePerformances,
      context.previousComparableSets,
    );

    const relativeStrength =
      bodyweightKg !== null && summary.bestE1rm
        ? summary.bestE1rm.valueKg / bodyweightKg
        : null;

    const performanceState: PerformanceState = classifyPerformanceState({
      hasPreviousSession: context.history.length > 0,
      achievedPr: prs.length > 0,
      e1rmTodayKg: summary.bestE1rm?.valueKg ?? null,
      e1rmPreviousKg: context.previousE1rmKg,
      e1rmRecentPeakKg: getRecentPeak(context.history, asOf),
      directImprovement: improved,
      directDecline: declined,
    });

    const { data: metricsRow } = await supabase
      .from("exercise_session_metrics")
      .insert({
        session_exercise_id: sessionExercise.id,
        user_id: userId,
        exercise_id: sessionExercise.exercise_id,
        working_set_count: summary.workingSetCount,
        total_reps: summary.totalReps,
        max_load_kg: summary.maxLoadKg,
        total_volume_kg: summary.totalVolumeKg,
        best_e1rm_kg: summary.bestE1rm?.valueKg ?? null,
        relative_strength: relativeStrength,
        performance_state: performanceState,
        previous_best_e1rm_kg: context.previousE1rmKg,
        recent_90d_best_e1rm_kg: getRecentPeak(context.history, asOf),
        all_time_best_e1rm_kg: getAllTimeBest(context.history),
        analysis_version: 1,
      })
      .select("id")
      .single();

    if (prs.length > 0 && metricsRow) {
      await supabase.from("personal_records").insert(
        prs.map((pr) => ({
          user_id: userId,
          exercise_id: sessionExercise.exercise_id,
          session_exercise_id: sessionExercise.id,
          record_type: pr.type,
          value: pr.value,
          secondary_value: pr.secondaryValue ?? null,
          achieved_at: session.started_at,
        })),
      );
    }

    const repRange =
      sessionExercise.target_rep_min_snapshot !== null &&
      sessionExercise.target_rep_max_snapshot !== null
        ? {
            min: sessionExercise.target_rep_min_snapshot,
            max: sessionExercise.target_rep_max_snapshot,
          }
        : null;

    const suggestion = suggestNextTarget({
      workingSets: comparablePerformances,
      repRange,
      preferredIncrementKg: sessionExercise.preferred_increment_kg_snapshot,
      trainingPhase: session.training_phase_snapshot as
        "gain" | "maintain" | "cut",
    });

    await supabase.from("progression_targets").insert({
      user_id: userId,
      exercise_id: sessionExercise.exercise_id,
      source_session_exercise_id: sessionExercise.id,
      suggested_weight_kg: suggestion.suggestedWeightKg,
      suggested_rep_min: suggestion.suggestedRepMin,
      suggested_rep_max: suggestion.suggestedRepMax,
      suggested_total_rep_delta: suggestion.suggestedTotalRepDelta,
      reason_code: suggestion.reasonCode,
      reason_text: suggestion.reasonText,
    });
  }
}
