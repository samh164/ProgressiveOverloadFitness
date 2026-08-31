"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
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

const DEFAULT_TARGET_SETS = 3;
const DEFAULT_REP_MIN = 8;
const DEFAULT_REP_MAX = 12;

export async function createTemplate(formData: FormData) {
  const { supabase, userId } = await requireUserId();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Name is required");

  const { data, error } = await supabase
    .from("workout_templates")
    .insert({ user_id: userId, name })
    .select("id")
    .single();

  if (error || !data)
    throw new Error(error?.message ?? "Failed to create template");
  redirect(`/templates/${data.id}`);
}

export async function renameTemplate(templateId: string, formData: FormData) {
  const { supabase } = await requireUserId();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;

  await supabase
    .from("workout_templates")
    .update({ name })
    .eq("id", templateId);
  revalidatePath(`/templates/${templateId}`);
}

export async function archiveTemplate(templateId: string) {
  const { supabase } = await requireUserId();
  await supabase
    .from("workout_templates")
    .update({ archived: true })
    .eq("id", templateId);
  revalidatePath("/templates");
  redirect("/templates");
}

export async function addExerciseToTemplate(
  templateId: string,
  exerciseId: string,
) {
  const { supabase } = await requireUserId();

  const { count } = await supabase
    .from("workout_template_exercises")
    .select("id", { count: "exact", head: true })
    .eq("template_id", templateId);

  const { error } = await supabase.from("workout_template_exercises").insert({
    template_id: templateId,
    exercise_id: exerciseId,
    sort_order: count ?? 0,
    target_sets: DEFAULT_TARGET_SETS,
    target_rep_min: DEFAULT_REP_MIN,
    target_rep_max: DEFAULT_REP_MAX,
  });

  if (error) throw new Error(error.message);
  revalidatePath(`/templates/${templateId}`);
}

export async function updateTemplateExercise(
  templateId: string,
  templateExerciseId: string,
  values: {
    targetSets: number | null;
    repMin: number | null;
    repMax: number | null;
    restSeconds: number | null;
  },
) {
  const { supabase } = await requireUserId();

  const { error } = await supabase
    .from("workout_template_exercises")
    .update({
      target_sets: values.targetSets,
      target_rep_min: values.repMin,
      target_rep_max: values.repMax,
      rest_seconds: values.restSeconds,
    })
    .eq("id", templateExerciseId);

  if (error) throw new Error(error.message);
  revalidatePath(`/templates/${templateId}`);
}

export async function removeTemplateExercise(
  templateId: string,
  templateExerciseId: string,
) {
  const { supabase } = await requireUserId();
  const { error } = await supabase
    .from("workout_template_exercises")
    .delete()
    .eq("id", templateExerciseId);
  if (error) throw new Error(error.message);
  revalidatePath(`/templates/${templateId}`);
}

/** Swaps sort_order with the adjacent exercise (CLAUDE.md section 13, exercise ordering). */
export async function moveTemplateExercise(
  templateId: string,
  templateExerciseId: string,
  direction: "up" | "down",
) {
  const { supabase } = await requireUserId();

  const { data: items } = await supabase
    .from("workout_template_exercises")
    .select("id, sort_order")
    .eq("template_id", templateId)
    .order("sort_order");
  if (!items) return;

  const index = items.findIndex((i) => i.id === templateExerciseId);
  const swapIndex = direction === "up" ? index - 1 : index + 1;
  if (index === -1 || swapIndex < 0 || swapIndex >= items.length) return;

  const current = items[index];
  const swapWith = items[swapIndex];

  await Promise.all([
    supabase
      .from("workout_template_exercises")
      .update({ sort_order: swapWith.sort_order })
      .eq("id", current.id),
    supabase
      .from("workout_template_exercises")
      .update({ sort_order: current.sort_order })
      .eq("id", swapWith.id),
  ]);

  revalidatePath(`/templates/${templateId}`);
}

/**
 * Groups an exercise into a superset with the one immediately before it
 * (CLAUDE.md section 16), creating a new superset_group_id if the previous
 * exercise wasn't already in one.
 */
export async function groupWithPrevious(
  templateId: string,
  templateExerciseId: string,
) {
  const { supabase } = await requireUserId();

  const { data: items } = await supabase
    .from("workout_template_exercises")
    .select("id, sort_order, superset_group_id")
    .eq("template_id", templateId)
    .order("sort_order");
  if (!items) return;

  const index = items.findIndex((i) => i.id === templateExerciseId);
  if (index <= 0) return;

  const previous = items[index - 1];
  const current = items[index];
  const groupId = previous.superset_group_id ?? crypto.randomUUID();

  await Promise.all([
    previous.superset_group_id
      ? Promise.resolve()
      : supabase
          .from("workout_template_exercises")
          .update({ superset_group_id: groupId })
          .eq("id", previous.id),
    supabase
      .from("workout_template_exercises")
      .update({ superset_group_id: groupId })
      .eq("id", current.id),
  ]);

  revalidatePath(`/templates/${templateId}`);
}

export async function ungroupSuperset(
  templateId: string,
  templateExerciseId: string,
) {
  const { supabase } = await requireUserId();
  await supabase
    .from("workout_template_exercises")
    .update({ superset_group_id: null })
    .eq("id", templateExerciseId);
  revalidatePath(`/templates/${templateId}`);
}

/**
 * Creates a session from a template: snapshots each template exercise's
 * targets into the session exercise (CLAUDE.md section 13 — editing the
 * template later must never rewrite this session), and pre-creates one set
 * per targeted set so the user has less to tap through mid-workout.
 */
export async function startWorkoutFromTemplate(templateId: string) {
  const { supabase, userId } = await requireUserId();

  const [{ data: profile }, { data: template }, { data: templateExercises }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("training_phase")
        .eq("id", userId)
        .single(),
      supabase
        .from("workout_templates")
        .select("name, default_rest_seconds")
        .eq("id", templateId)
        .single(),
      supabase
        .from("workout_template_exercises")
        .select("*")
        .eq("template_id", templateId)
        .order("sort_order"),
    ]);

  if (!template) throw new Error("Template not found");

  const { data: session, error } = await supabase
    .from("workout_sessions")
    .insert({
      user_id: userId,
      source_template_id: templateId,
      name: template.name,
      training_phase_snapshot: profile?.training_phase ?? "maintain",
    })
    .select("id")
    .single();

  if (error || !session) {
    throw new Error(error?.message ?? "Failed to start workout");
  }

  for (const te of templateExercises ?? []) {
    const { data: sessionExercise } = await supabase
      .from("session_exercises")
      .insert({
        session_id: session.id,
        exercise_id: te.exercise_id,
        source_template_exercise_id: te.id,
        sort_order: te.sort_order,
        superset_group_id: te.superset_group_id,
        notes: te.notes,
        rest_seconds: te.rest_seconds ?? template.default_rest_seconds,
        target_sets_snapshot: te.target_sets,
        target_rep_min_snapshot: te.target_rep_min,
        target_rep_max_snapshot: te.target_rep_max,
        preferred_increment_kg_snapshot: te.preferred_increment_kg,
      })
      .select("id")
      .single();

    if (sessionExercise) {
      const { previousComparableSets } = await fetchQuickPreviousContext(
        supabase,
        userId,
        te.exercise_id,
        session.id,
      );

      const setCount = te.target_sets ?? 1;
      const setsToInsert = Array.from({ length: setCount }, (_, i) => {
        const prefill = pickPrefillSet(previousComparableSets, i);
        return {
          session_exercise_id: sessionExercise.id,
          sort_order: i,
          weight_kg: prefill?.weightKg ?? te.default_load_kg,
          reps: prefill?.reps ?? null,
        };
      });
      await supabase.from("sets").insert(setsToInsert);
    }
  }

  redirect(`/workout/${session.id}`);
}
