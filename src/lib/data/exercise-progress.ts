// Data layer for the exercise list/detail progress screens (CLAUDE.md
// section 35). Server-only.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { PerformanceState } from "@/lib/domain/types";

type TypedClient = SupabaseClient<Database>;

export interface LoggedExerciseSummary {
  exerciseId: string;
  exerciseName: string;
  latestBestE1rmKg: number | null;
  latestState: PerformanceState;
  lastPerformedAt: string;
}

/** Every exercise the user has logged, most recently performed first. */
export async function fetchLoggedExercises(
  supabase: TypedClient,
  userId: string,
): Promise<LoggedExerciseSummary[]> {
  const { data: metrics } = await supabase
    .from("exercise_session_metrics")
    .select("exercise_id, best_e1rm_kg, performance_state, calculated_at")
    .eq("user_id", userId)
    .order("calculated_at", { ascending: false });

  if (!metrics || metrics.length === 0) return [];

  const latestByExercise = new Map<string, (typeof metrics)[number]>();
  for (const row of metrics) {
    if (!latestByExercise.has(row.exercise_id)) {
      latestByExercise.set(row.exercise_id, row);
    }
  }

  const exerciseIds = [...latestByExercise.keys()];
  const { data: exercises } = await supabase
    .from("exercises")
    .select("id, name")
    .in("id", exerciseIds);
  const nameById = new Map((exercises ?? []).map((e) => [e.id, e.name]));

  return [...latestByExercise.entries()]
    .map(([exerciseId, row]) => ({
      exerciseId,
      exerciseName: nameById.get(exerciseId) ?? "Unknown exercise",
      latestBestE1rmKg: row.best_e1rm_kg,
      latestState: row.performance_state as PerformanceState,
      lastPerformedAt: row.calculated_at,
    }))
    .sort(
      (a, b) =>
        new Date(b.lastPerformedAt).getTime() -
        new Date(a.lastPerformedAt).getTime(),
    );
}

export interface ExerciseHistoryEntry {
  sessionId: string;
  sessionExerciseId: string;
  date: string;
  sets: {
    weightKg: number | null;
    reps: number | null;
    isCompleted: boolean;
  }[];
  bestE1rmKg: number | null;
  maxLoadKg: number | null;
  totalVolumeKg: number | null;
  performanceState: PerformanceState;
  prTypes: string[];
}

export interface ExerciseDetail {
  exerciseName: string;
  history: ExerciseHistoryEntry[]; // oldest first
  allTimeBestE1rmKg: number | null;
  recent90dBestE1rmKg: number | null;
}

/** Full chronological history for one exercise (CLAUDE.md section 35). */
export async function fetchExerciseDetail(
  supabase: TypedClient,
  userId: string,
  exerciseId: string,
): Promise<ExerciseDetail | null> {
  const { data: exercise } = await supabase
    .from("exercises")
    .select("name")
    .eq("id", exerciseId)
    .single();
  if (!exercise) return null;

  const { data: metrics } = await supabase
    .from("exercise_session_metrics")
    .select(
      "session_exercise_id, best_e1rm_kg, max_load_kg, total_volume_kg, performance_state, calculated_at",
    )
    .eq("user_id", userId)
    .eq("exercise_id", exerciseId)
    .order("calculated_at", { ascending: true });

  if (!metrics || metrics.length === 0) {
    return {
      exerciseName: exercise.name,
      history: [],
      allTimeBestE1rmKg: null,
      recent90dBestE1rmKg: null,
    };
  }

  const sessionExerciseIds = metrics.map((m) => m.session_exercise_id);

  const [{ data: sessionExercises }, { data: sets }, { data: prs }] =
    await Promise.all([
      supabase
        .from("session_exercises")
        .select("id, session_id")
        .in("id", sessionExerciseIds),
      supabase
        .from("sets")
        .select("session_exercise_id, weight_kg, reps, is_completed")
        .in("session_exercise_id", sessionExerciseIds),
      supabase
        .from("personal_records")
        .select("session_exercise_id, record_type")
        .eq("user_id", userId)
        .eq("exercise_id", exerciseId),
    ]);

  const sessionIdBySessionExerciseId = new Map(
    (sessionExercises ?? []).map((se) => [se.id, se.session_id]),
  );
  const sessionIds = [...new Set(sessionIdBySessionExerciseId.values())];

  const { data: sessions } = await supabase
    .from("workout_sessions")
    .select("id, started_at")
    .in("id", sessionIds);
  const dateBySessionId = new Map(
    (sessions ?? []).map((s) => [s.id, s.started_at]),
  );

  const history: ExerciseHistoryEntry[] = metrics.map((m) => {
    const sessionId =
      sessionIdBySessionExerciseId.get(m.session_exercise_id) ?? "";
    return {
      sessionId,
      sessionExerciseId: m.session_exercise_id,
      date: dateBySessionId.get(sessionId) ?? m.calculated_at,
      sets: (sets ?? [])
        .filter((s) => s.session_exercise_id === m.session_exercise_id)
        .map((s) => ({
          weightKg: s.weight_kg,
          reps: s.reps,
          isCompleted: s.is_completed,
        })),
      bestE1rmKg: m.best_e1rm_kg,
      maxLoadKg: m.max_load_kg,
      totalVolumeKg: m.total_volume_kg,
      performanceState: m.performance_state as PerformanceState,
      prTypes: (prs ?? [])
        .filter((p) => p.session_exercise_id === m.session_exercise_id)
        .map((p) => p.record_type),
    };
  });

  const e1rms = history
    .map((h) => h.bestE1rmKg)
    .filter((v): v is number => v !== null);
  const allTimeBestE1rmKg = e1rms.length > 0 ? Math.max(...e1rms) : null;

  const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const recent = history.filter(
    (h) => new Date(h.date).getTime() >= ninetyDaysAgo && h.bestE1rmKg !== null,
  );
  const recent90dBestE1rmKg =
    recent.length > 0
      ? Math.max(...recent.map((h) => h.bestE1rmKg as number))
      : null;

  return {
    exerciseName: exercise.name,
    history,
    allTimeBestE1rmKg,
    recent90dBestE1rmKg,
  };
}
