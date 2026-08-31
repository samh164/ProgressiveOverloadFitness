"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { completeWorkoutAnalysis } from "@/lib/data/complete-workout";
import { fetchQuickPreviousContext } from "@/lib/data/exercise-history";
import { pickPrefillSet } from "@/lib/domain/prefill";

async function requireUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, userId: user.id };
}

/** Creates a new empty workout session and takes the user straight into it. */
export async function startEmptyWorkout() {
  const { supabase, userId } = await requireUserId();

  const { data: profile } = await supabase
    .from("profiles")
    .select("training_phase")
    .eq("id", userId)
    .single();

  const { data: session, error } = await supabase
    .from("workout_sessions")
    .insert({
      user_id: userId,
      name: "Empty Workout",
      training_phase_snapshot: profile?.training_phase ?? "maintain",
    })
    .select("id")
    .single();

  if (error || !session) {
    throw new Error(error?.message ?? "Failed to start workout");
  }

  redirect(`/workout/${session.id}`);
}

export async function addExerciseToSession(
  sessionId: string,
  exerciseId: string,
) {
  const { supabase } = await requireUserId();

  const { count } = await supabase
    .from("session_exercises")
    .select("id", { count: "exact", head: true })
    .eq("session_id", sessionId);

  const { error } = await supabase.from("session_exercises").insert({
    session_id: sessionId,
    exercise_id: exerciseId,
    sort_order: count ?? 0,
  });

  if (error) throw new Error(error.message);
  revalidatePath(`/workout/${sessionId}`);
}

/** Adds a set, prefilled from the previous session's comparable set at the same position. */
export async function addSet(sessionId: string, sessionExerciseId: string) {
  const { supabase, userId } = await requireUserId();

  const [{ count }, { data: sessionExercise }] = await Promise.all([
    supabase
      .from("sets")
      .select("id", { count: "exact", head: true })
      .eq("session_exercise_id", sessionExerciseId),
    supabase
      .from("session_exercises")
      .select("exercise_id")
      .eq("id", sessionExerciseId)
      .single(),
  ]);

  const newIndex = count ?? 0;
  let weightKg: number | null = null;
  let reps: number | null = null;

  if (sessionExercise) {
    const { previousComparableSets } = await fetchQuickPreviousContext(
      supabase,
      userId,
      sessionExercise.exercise_id,
      sessionId,
    );
    const prefill = pickPrefillSet(previousComparableSets, newIndex);
    if (prefill) {
      weightKg = prefill.weightKg;
      reps = prefill.reps;
    }
  }

  const { error } = await supabase.from("sets").insert({
    session_exercise_id: sessionExerciseId,
    sort_order: newIndex,
    weight_kg: weightKg,
    reps: reps,
  });

  if (error) throw new Error(error.message);
  revalidatePath(`/workout/${sessionId}`);
}

export async function updateSet(
  sessionId: string,
  setId: string,
  values: { weightKg: number | null; reps: number | null },
) {
  const { supabase } = await requireUserId();

  const { error } = await supabase
    .from("sets")
    .update({ weight_kg: values.weightKg, reps: values.reps })
    .eq("id", setId);

  if (error) throw new Error(error.message);
  revalidatePath(`/workout/${sessionId}`);
}

export async function toggleSetComplete(
  sessionId: string,
  setId: string,
  isCompleted: boolean,
) {
  const { supabase } = await requireUserId();

  const { error } = await supabase
    .from("sets")
    .update({
      is_completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
    })
    .eq("id", setId);

  if (error) throw new Error(error.message);
  revalidatePath(`/workout/${sessionId}`);
}

export async function removeSet(sessionId: string, setId: string) {
  const { supabase } = await requireUserId();
  const { error } = await supabase.from("sets").delete().eq("id", setId);
  if (error) throw new Error(error.message);
  revalidatePath(`/workout/${sessionId}`);
}

export async function updateSessionNotes(
  sessionId: string,
  formData: FormData,
) {
  const { supabase } = await requireUserId();
  const notes = String(formData.get("notes") ?? "").trim();

  const { error } = await supabase
    .from("workout_sessions")
    .update({ notes: notes || null })
    .eq("id", sessionId);

  if (error) throw new Error(error.message);
  revalidatePath(`/workout/${sessionId}`);
}

export async function updateSessionExerciseNotes(
  sessionId: string,
  sessionExerciseId: string,
  formData: FormData,
) {
  const { supabase } = await requireUserId();
  const notes = String(formData.get("notes") ?? "").trim();

  const { error } = await supabase
    .from("session_exercises")
    .update({ notes: notes || null })
    .eq("id", sessionExerciseId);

  if (error) throw new Error(error.message);
  revalidatePath(`/workout/${sessionId}`);
}

export async function removeSessionExercise(
  sessionId: string,
  sessionExerciseId: string,
) {
  const { supabase } = await requireUserId();
  const { error } = await supabase
    .from("session_exercises")
    .delete()
    .eq("id", sessionExerciseId);
  if (error) throw new Error(error.message);
  revalidatePath(`/workout/${sessionId}`);
}

/**
 * Marks the session complete, runs the deterministic completion analysis
 * (per-exercise metrics, PRs, performance state, next targets — CLAUDE.md
 * section 19), then takes the user to the results.
 */
export async function finishWorkout(sessionId: string) {
  const { supabase, userId } = await requireUserId();

  const { error } = await supabase
    .from("workout_sessions")
    .update({ status: "completed", ended_at: new Date().toISOString() })
    .eq("id", sessionId);

  if (error) throw new Error(error.message);

  await completeWorkoutAnalysis(supabase, userId, sessionId);

  redirect(`/workout/${sessionId}/summary`);
}

export async function discardWorkout(sessionId: string) {
  const { supabase } = await requireUserId();

  const { error } = await supabase
    .from("workout_sessions")
    .update({ status: "discarded", ended_at: new Date().toISOString() })
    .eq("id", sessionId);

  if (error) throw new Error(error.message);
  redirect("/");
}
