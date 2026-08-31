"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function requireUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, userId: user.id };
}

interface StarterExercise {
  query: string;
  sets: number;
  repMin: number;
  repMax: number;
}
interface StarterDay {
  name: string;
  exercises: StarterExercise[];
}

// A conventional Push/Pull/Legs split. Exercise names are matched against
// the seeded free-exercise-db library by substring, so wording is kept
// close to that dataset's naming; an unmatched line is skipped rather than
// failing the whole template (CLAUDE.md section 9's library isn't
// guaranteed to have every exact name).
const PUSH_PULL_LEGS: StarterDay[] = [
  {
    name: "Push A",
    exercises: [
      { query: "Barbell Bench Press", sets: 4, repMin: 6, repMax: 10 },
      { query: "Overhead Press", sets: 3, repMin: 6, repMax: 10 },
      { query: "Incline Dumbbell Press", sets: 3, repMin: 8, repMax: 12 },
      { query: "Triceps Pushdown", sets: 3, repMin: 10, repMax: 15 },
      { query: "Lateral Raise", sets: 3, repMin: 12, repMax: 15 },
    ],
  },
  {
    name: "Pull A",
    exercises: [
      { query: "Barbell Deadlift", sets: 3, repMin: 5, repMax: 8 },
      { query: "Lat Pulldown", sets: 3, repMin: 8, repMax: 12 },
      { query: "Seated Cable Row", sets: 3, repMin: 8, repMax: 12 },
      { query: "Face Pull", sets: 3, repMin: 12, repMax: 15 },
      { query: "Barbell Curl", sets: 3, repMin: 8, repMax: 12 },
    ],
  },
  {
    name: "Legs A",
    exercises: [
      { query: "Barbell Squat", sets: 4, repMin: 6, repMax: 10 },
      { query: "Leg Press", sets: 3, repMin: 8, repMax: 12 },
      { query: "Romanian Deadlift", sets: 3, repMin: 8, repMax: 12 },
      { query: "Leg Curl", sets: 3, repMin: 10, repMax: 15 },
      { query: "Standing Calf Raise", sets: 4, repMin: 10, repMax: 15 },
    ],
  },
];

/**
 * One-tap starter program: creates a Push/Pull/Legs program with three
 * templates, pre-filled with common exercises matched from the exercise
 * library. Fully editable afterward — this is a starting point, not a
 * fixed prescription (CLAUDE.md section 14: "guidance, not a prison").
 */
export async function createStarterPushPullLegs() {
  const { supabase, userId } = await requireUserId();

  const { data: program, error } = await supabase
    .from("programs")
    .insert({ user_id: userId, name: "Push / Pull / Legs" })
    .select("id")
    .single();

  if (error || !program) {
    throw new Error(error?.message ?? "Failed to create program");
  }

  for (let dayIndex = 0; dayIndex < PUSH_PULL_LEGS.length; dayIndex++) {
    const day = PUSH_PULL_LEGS[dayIndex];

    const { data: template } = await supabase
      .from("workout_templates")
      .insert({ user_id: userId, name: day.name })
      .select("id")
      .single();
    if (!template) continue;

    let sortOrder = 0;
    for (const ex of day.exercises) {
      const { data: matches } = await supabase
        .from("exercises")
        .select("id")
        .ilike("name", `%${ex.query}%`)
        .limit(1);
      const exerciseId = matches?.[0]?.id;
      if (!exerciseId) continue;

      await supabase.from("workout_template_exercises").insert({
        template_id: template.id,
        exercise_id: exerciseId,
        sort_order: sortOrder++,
        target_sets: ex.sets,
        target_rep_min: ex.repMin,
        target_rep_max: ex.repMax,
      });
    }

    await supabase.from("program_workouts").insert({
      program_id: program.id,
      workout_template_id: template.id,
      sort_order: dayIndex,
    });
  }

  redirect(`/programs/${program.id}`);
}
