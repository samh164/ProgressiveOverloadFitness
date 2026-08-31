import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  addExerciseToSession,
  discardWorkout,
  finishWorkout,
  updateSessionNotes,
} from "@/app/workout/actions";
import { ExerciseSearchPicker } from "@/components/exercise/exercise-search-picker";
import {
  ExerciseCard,
  type ExerciseCardData,
} from "@/components/workout/exercise-card";
import { WorkoutTimer } from "@/components/workout/workout-timer";
import { fetchQuickPreviousContext } from "@/lib/data/exercise-history";

export const dynamic = "force-dynamic";

export default async function ActiveWorkoutPage({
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
    .select("id, name, status, started_at, notes")
    .eq("id", sessionId)
    .single();

  if (!session) notFound();

  if (session.status !== "active") {
    redirect("/");
  }

  const { data: sessionExercises } = await supabase
    .from("session_exercises")
    .select(
      "id, exercise_id, sort_order, superset_group_id, notes, target_sets_snapshot, target_rep_min_snapshot, target_rep_max_snapshot",
    )
    .eq("session_id", sessionId)
    .order("sort_order");

  const exerciseIds = [
    ...new Set((sessionExercises ?? []).map((se) => se.exercise_id)),
  ];
  const sessionExerciseIds = (sessionExercises ?? []).map((se) => se.id);

  const [{ data: exercises }, { data: sets }] = await Promise.all([
    exerciseIds.length > 0
      ? supabase
          .from("exercises")
          .select("id, name, primary_muscle, equipment")
          .in("id", exerciseIds)
      : Promise.resolve({ data: [] as never[] }),
    sessionExerciseIds.length > 0
      ? supabase
          .from("sets")
          .select(
            "id, session_exercise_id, sort_order, weight_kg, reps, is_completed",
          )
          .in("session_exercise_id", sessionExerciseIds)
          .order("sort_order")
      : Promise.resolve({ data: [] as never[] }),
  ]);

  const exerciseById = new Map((exercises ?? []).map((e) => [e.id, e]));

  const supersetLabels = new Map<string, string>();
  const groupLetters = new Map<string, string>();
  const groupCounts = new Map<string, number>();
  let nextLetterCode = 65; // 'A'
  for (const se of sessionExercises ?? []) {
    if (!se.superset_group_id) continue;
    let letter = groupLetters.get(se.superset_group_id);
    if (!letter) {
      letter = String.fromCharCode(nextLetterCode++);
      groupLetters.set(se.superset_group_id, letter);
    }
    const count = (groupCounts.get(se.superset_group_id) ?? 0) + 1;
    groupCounts.set(se.superset_group_id, count);
    supersetLabels.set(se.id, `${letter}${count}`);
  }

  const previousContextByExerciseId = new Map(
    await Promise.all(
      exerciseIds.map(
        async (exerciseId) =>
          [
            exerciseId,
            await fetchQuickPreviousContext(
              supabase,
              user.id,
              exerciseId,
              sessionId,
            ),
          ] as const,
      ),
    ),
  );

  const cards: ExerciseCardData[] = (sessionExercises ?? []).map((se) => {
    const exercise = exerciseById.get(se.exercise_id);
    const previousContext = previousContextByExerciseId.get(se.exercise_id);

    const previousLabel =
      previousContext && previousContext.previousComparableSets.length > 0
        ? `Previous: ${previousContext.previousComparableSets
            .map((s) => `${s.weightKg}×${s.reps}`)
            .join(", ")}`
        : null;

    const templateRangeLabel =
      se.target_sets_snapshot || se.target_rep_min_snapshot
        ? [
            se.target_sets_snapshot ? `${se.target_sets_snapshot} sets` : null,
            se.target_rep_min_snapshot
              ? `${se.target_rep_min_snapshot}–${se.target_rep_max_snapshot ?? se.target_rep_min_snapshot} reps`
              : null,
          ]
            .filter(Boolean)
            .join(" × ")
        : null;

    return {
      sessionExerciseId: se.id,
      exerciseName: exercise?.name ?? "Unknown exercise",
      primaryMuscle: exercise?.primary_muscle ?? null,
      equipment: exercise?.equipment ?? null,
      supersetLabel: supersetLabels.get(se.id) ?? null,
      exerciseNotes: se.notes,
      previousLabel,
      templateRangeLabel,
      targetLabel: previousContext?.nextTargetReasonText ?? null,
      sets: (sets ?? [])
        .filter((s) => s.session_exercise_id === se.id)
        .map((s) => ({
          id: s.id,
          sortOrder: s.sort_order,
          weightKg: s.weight_kg,
          reps: s.reps,
          isCompleted: s.is_completed,
        })),
    };
  });

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{session.name}</h1>
          <WorkoutTimer startedAt={session.started_at} />
        </div>
        <form action={finishWorkout.bind(null, sessionId)}>
          <button
            type="submit"
            className="bg-accent text-accent-foreground min-h-11 rounded-lg px-4 text-sm font-semibold"
          >
            Finish
          </button>
        </form>
      </header>

      <form action={updateSessionNotes.bind(null, sessionId)}>
        <textarea
          name="notes"
          defaultValue={session.notes ?? ""}
          onBlur={(e) => e.currentTarget.form?.requestSubmit()}
          placeholder="Session notes (optional)"
          rows={1}
          className="border-border bg-background focus-visible:ring-accent min-h-11 w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:ring-2"
        />
      </form>

      <div className="flex flex-col gap-3">
        {cards.map((card) => (
          <ExerciseCard
            key={card.sessionExerciseId}
            sessionId={sessionId}
            exercise={card}
          />
        ))}
      </div>

      <ExerciseSearchPicker
        onAdd={addExerciseToSession.bind(null, sessionId)}
      />

      <form action={discardWorkout.bind(null, sessionId)} className="mt-2">
        <button type="submit" className="text-muted w-full text-center text-sm">
          Discard this workout
        </button>
      </form>
    </main>
  );
}
