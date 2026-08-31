"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { lbToKg } from "@/lib/domain/units";

async function requireUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, userId: user.id };
}

export async function logBodyweight(formData: FormData) {
  const { supabase, userId } = await requireUserId();

  const rawWeight = Number(formData.get("weight"));
  const unit = String(formData.get("unit") ?? "kg");
  const note = String(formData.get("note") ?? "").trim();
  const measuredAt = String(formData.get("measuredAt") ?? "");

  if (!Number.isFinite(rawWeight) || rawWeight <= 0) {
    throw new Error("Enter a valid weight");
  }

  const weightKg = unit === "lb" ? lbToKg(rawWeight) : rawWeight;

  const { error } = await supabase.from("bodyweight_entries").insert({
    user_id: userId,
    weight_kg: weightKg,
    notes: note || null,
    measured_at: measuredAt
      ? new Date(measuredAt).toISOString()
      : new Date().toISOString(),
  });

  if (error) throw new Error(error.message);
  revalidatePath("/bodyweight");
  revalidatePath("/");
}

export async function deleteBodyweightEntry(entryId: string) {
  const { supabase } = await requireUserId();
  const { error } = await supabase
    .from("bodyweight_entries")
    .delete()
    .eq("id", entryId);
  if (error) throw new Error(error.message);
  revalidatePath("/bodyweight");
  revalidatePath("/");
}
