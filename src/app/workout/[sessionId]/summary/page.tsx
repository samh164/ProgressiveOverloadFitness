import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PerformanceBadge } from "@/components/workout/performance-badge";
import type { PerformanceState } from "@/lib/domain/types";
import type { PrRecordType } from "@/lib/domain/types";

export const dynamic = "force-dynamic";

const PR_LABELS: Record<PrRecordType, string> = {
  weight: "Weight PR",
  rep_at_load: "Rep PR",
  estimated_1rm: "Estimated 1RM PR",
  session_volume: "Volume PR",
  total_reps: "Total Reps PR",
  relative_strength: "Relative Strength PR",
};

function formatDuration(startedAt: string, endedAt: string | null): string {
  if (!endedAt) return "—";
  const ms = new Date(endedAt).getTime() - new Date(startedAt).getTime();
  const minutes = Math.round(ms / 60000);
  return `${minutes} min`;
}

export default async function WorkoutSummaryPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: session } = await supabase
    .from("workout_sessions")
    .select("id, name, status, started_at, ended_at, notes")
    .eq("id", sessionId)
    .single();
  if (!session) notFound();

  const { data: sessionExercises } = await supabase
    .from("session_exercises")
    .select("id, exercise_id, sort_order, notes")
    .eq("session_id", sessionId)
    .order("sort_order");

  const sessionExerciseIds = (sessionExercises ?? []).map((se) => se.id);
  const exerciseIds = [
    ...new Set((sessionExercises ?? []).map((se) => se.exercise_id)),
  ];

  const [
    { data: exercises },
    { data: sets },
    { data: metrics },
    { data: prs },
  ] = await Promise.all([
    exerciseIds.length > 0
      ? supabase.from("exercises").select("id, name").in("id", exerciseIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
    sessionExerciseIds.length > 0
      ? supabase
          .from("sets")
          .select(
            "session_exercise_id, sort_order, weight_kg, reps, is_completed",
          )
          .in("session_exercise_id", sessionExerciseIds)
          .order("sort_order")
      : Promise.resolve({ data: [] as never[] }),
    sessionExerciseIds.length > 0
      ? supabase
          .from("exercise_session_metrics")
          .select(
            "session_exercise_id, working_set_count, total_reps, max_load_kg, total_volume_kg, best_e1rm_kg, performance_state, previous_best_e1rm_kg, recent_90d_best_e1rm_kg",
          )
          .in("session_exercise_id", sessionExerciseIds)
      : Promise.resolve({ data: [] as never[] }),
    sessionExerciseIds.length > 0
      ? supabase
          .from("personal_records")
          .select("session_exercise_id, record_type, value")
          .in("session_exercise_id", sessionExerciseIds)
      : Promise.resolve({ data: [] as never[] }),
  ]);

  const exerciseById = new Map((exercises ?? []).map((e) => [e.id, e]));
  const metricsBySessionExerciseId = new Map(
    (metrics ?? []).map((m) => [m.session_exercise_id, m]),
  );

  const totalWorkingSets = (metrics ?? []).reduce(
    (sum, m) => sum + m.working_set_count,
    0,
  );
  const totalReps = (metrics ?? []).reduce(
    (sum, m) => sum + (m.total_reps ?? 0),
    0,
  );
  const prCount = (prs ?? []).length;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <header>
        <h1 className="text-xl font-semibold">{session.name}</h1>
        <p className="text-muted text-sm">
          {formatDuration(session.started_at, session.ended_at)} ·{" "}
          {totalWorkingSets} working sets · {totalReps} reps
          {prCount > 0 ? ` · ${prCount} PR${prCount === 1 ? "" : "s"}` : ""}
        </p>
        {session.notes ? (
          <p className="text-foreground mt-1 text-sm">{session.notes}</p>
        ) : null}
      </header>

      <div className="flex flex-col gap-3">
        {(sessionExercises ?? []).map((se) => {
          const exercise = exerciseById.get(se.exercise_id);
          const exerciseMetrics = metricsBySessionExerciseId.get(se.id);
          const exerciseSets = (sets ?? []).filter(
            (s) => s.session_exercise_id === se.id,
          );
          const exercisePrs = (prs ?? []).filter(
            (p) => p.session_exercise_id === se.id,
          );

          return (
            <section
              key={se.id}
              className="border-border bg-surface rounded-xl border p-3"
            >
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-semibold">
                  {exercise?.name ?? "Unknown exercise"}
                </h2>
                {exerciseMetrics ? (
                  <PerformanceBadge
                    state={
                      exerciseMetrics.performance_state as PerformanceState
                    }
                  />
                ) : null}
              </div>

              <ul className="mb-2 flex flex-col gap-0.5 text-sm">
                {exerciseSets.map((s) => (
                  <li
                    key={s.sort_order}
                    className={s.is_completed ? "" : "text-muted line-through"}
                  >
                    {s.weight_kg ?? "–"}kg × {s.reps ?? "–"}
                  </li>
                ))}
              </ul>

              {exercisePrs.length > 0 ? (
                <div className="mb-2 flex flex-wrap gap-1">
                  {exercisePrs.map((pr, i) => (
                    <span
                      key={i}
                      className="bg-accent text-accent-foreground rounded-full px-2 py-0.5 text-xs font-medium"
                    >
                      {PR_LABELS[pr.record_type as PrRecordType]}
                    </span>
                  ))}
                </div>
              ) : null}

              {exerciseMetrics ? (
                <p className="text-muted text-xs">
                  Previous best:{" "}
                  {exerciseMetrics.previous_best_e1rm_kg
                    ? `${Math.round(exerciseMetrics.previous_best_e1rm_kg)}kg e1RM`
                    : "no prior data"}
                  {exerciseMetrics.recent_90d_best_e1rm_kg
                    ? ` · 90D best: ${Math.round(exerciseMetrics.recent_90d_best_e1rm_kg)}kg e1RM`
                    : ""}
                </p>
              ) : null}

              {se.notes ? (
                <p className="text-foreground mt-1 text-xs">{se.notes}</p>
              ) : null}
            </section>
          );
        })}
      </div>

      <Link
        href="/"
        className="border-border mt-2 flex min-h-11 items-center justify-center rounded-lg border text-sm font-medium"
      >
        Back to dashboard
      </Link>
    </main>
  );
}
