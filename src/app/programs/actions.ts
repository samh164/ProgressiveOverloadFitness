"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function requireUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, userId: user.id };
}

export async function createProgram(formData: FormData) {
  const { supabase, userId } = await requireUserId();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Name is required");

  const { data, error } = await supabase
    .from("programs")
    .insert({ user_id: userId, name })
    .select("id")
    .single();

  if (error || !data)
    throw new Error(error?.message ?? "Failed to create program");
  redirect(`/programs/${data.id}`);
}

export async function renameProgram(programId: string, formData: FormData) {
  const { supabase } = await requireUserId();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;

  await supabase.from("programs").update({ name }).eq("id", programId);
  revalidatePath(`/programs/${programId}`);
}

export async function setProgramActive(programId: string, isActive: boolean) {
  const { supabase, userId } = await requireUserId();

  if (isActive) {
    // Only one active program at a time keeps "today's workout" unambiguous.
    await supabase
      .from("programs")
      .update({ is_active: false })
      .eq("user_id", userId);
  }
  await supabase
    .from("programs")
    .update({ is_active: isActive })
    .eq("id", programId);
  revalidatePath("/programs");
  revalidatePath(`/programs/${programId}`);
  revalidatePath("/");
}

export async function archiveProgram(programId: string) {
  const { supabase } = await requireUserId();
  await supabase
    .from("programs")
    .update({ archived: true })
    .eq("id", programId);
  revalidatePath("/programs");
  redirect("/programs");
}

export async function addTemplateToProgram(
  programId: string,
  templateId: string,
) {
  const { supabase } = await requireUserId();

  const { count } = await supabase
    .from("program_workouts")
    .select("id", { count: "exact", head: true })
    .eq("program_id", programId);

  const { error } = await supabase.from("program_workouts").insert({
    program_id: programId,
    workout_template_id: templateId,
    sort_order: count ?? 0,
  });

  if (error) throw new Error(error.message);
  revalidatePath(`/programs/${programId}`);
}

export async function removeProgramWorkout(
  programId: string,
  programWorkoutId: string,
) {
  const { supabase } = await requireUserId();
  const { error } = await supabase
    .from("program_workouts")
    .delete()
    .eq("id", programWorkoutId);
  if (error) throw new Error(error.message);
  revalidatePath(`/programs/${programId}`);
}

export async function moveProgramWorkout(
  programId: string,
  programWorkoutId: string,
  direction: "up" | "down",
) {
  const { supabase } = await requireUserId();

  const { data: items } = await supabase
    .from("program_workouts")
    .select("id, sort_order")
    .eq("program_id", programId)
    .order("sort_order");
  if (!items) return;

  const index = items.findIndex((i) => i.id === programWorkoutId);
  const swapIndex = direction === "up" ? index - 1 : index + 1;
  if (index === -1 || swapIndex < 0 || swapIndex >= items.length) return;

  const current = items[index];
  const swapWith = items[swapIndex];

  await Promise.all([
    supabase
      .from("program_workouts")
      .update({ sort_order: swapWith.sort_order })
      .eq("id", current.id),
    supabase
      .from("program_workouts")
      .update({ sort_order: current.sort_order })
      .eq("id", swapWith.id),
  ]);

  revalidatePath(`/programs/${programId}`);
}
