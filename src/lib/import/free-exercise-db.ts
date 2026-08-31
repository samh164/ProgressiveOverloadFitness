import { z } from "zod";
import { slugify } from "@/lib/import/slugify";
import type { TrackingMode } from "@/lib/domain/types";

/**
 * Raw record shape from the yuhonas/free-exercise-db dataset
 * (CLAUDE.md section 9). `images` holds paths relative to the dataset's
 * `exercises/` directory.
 */
export const freeExerciseDbRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  force: z.string().nullable().optional(),
  level: z.string().nullable().optional(),
  mechanic: z.string().nullable().optional(),
  equipment: z.string().nullable().optional(),
  primaryMuscles: z.array(z.string()).default([]),
  secondaryMuscles: z.array(z.string()).default([]),
  instructions: z.array(z.string()).default([]),
  category: z.string().nullable().optional(),
  images: z.array(z.string()).default([]),
});
export type FreeExerciseDbRecord = z.infer<typeof freeExerciseDbRecordSchema>;

export const FREE_EXERCISE_DB_SOURCE = "free-exercise-db";
const FREE_EXERCISE_DB_IMAGE_BASE =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises";

/** Canonical row shape for inserting/upserting into the `exercises` table. */
export interface ExerciseImportRow {
  source: string;
  source_key: string;
  owner_user_id: null;
  name: string;
  slug: string;
  primary_muscle: string | null;
  secondary_muscles: string[];
  equipment: string | null;
  force: string | null;
  mechanic: string | null;
  category: string | null;
  level: string | null;
  tracking_mode: TrackingMode;
  instructions: string[];
  image_urls: string[];
  load_multiplier: number;
  is_custom: false;
  archived: false;
}

const BODYWEIGHT_EQUIPMENT = new Set(["body only", null, undefined, ""]);

/**
 * Infers a `TrackingMode` from a free-exercise-db record. The dataset has no
 * direct equivalent field, so this is a documented heuristic:
 * 1. Name mentions "assisted" -> assisted_reps.
 * 2. Stretching category, or the name reads as a held position -> duration.
 * 3. No equipment (or "body only") -> bodyweight_reps.
 * 4. Otherwise -> weight_reps.
 * Individual rows can be corrected after import; this only needs to be
 * right often enough to make the exercise library usable out of the box.
 */
export function inferTrackingMode(
  record: Pick<FreeExerciseDbRecord, "name" | "equipment" | "category">,
): TrackingMode {
  const name = record.name.toLowerCase();

  if (/\bassisted\b/.test(name)) {
    return "assisted_reps";
  }

  if (
    record.category?.toLowerCase() === "stretching" ||
    /\b(plank|hold|bridge|hang)\b/.test(name)
  ) {
    return "duration";
  }

  const equipment = record.equipment?.toLowerCase() ?? null;
  if (BODYWEIGHT_EQUIPMENT.has(equipment)) {
    return "bodyweight_reps";
  }

  return "weight_reps";
}

const UNILATERAL_PATTERN =
  /\b(single[- ]arm|single[- ]leg|one[- ]arm|one[- ]leg|unilateral|alternating)\b/;

/**
 * Dumbbell load is recorded per hand (CLAUDE.md section 11). Bilateral
 * dumbbell movements use both dumbbells and so contribute double the
 * recorded per-dumbbell load to volume; unilateral/alternating movements use
 * one dumbbell at a time.
 */
export function inferLoadMultiplier(
  record: Pick<FreeExerciseDbRecord, "name" | "equipment">,
): number {
  const isDumbbell = record.equipment?.toLowerCase() === "dumbbell";
  if (!isDumbbell) return 1;
  return UNILATERAL_PATTERN.test(record.name.toLowerCase()) ? 1 : 2;
}

function toImageUrls(images: string[]): string[] {
  return images.map((path) => `${FREE_EXERCISE_DB_IMAGE_BASE}/${path}`);
}

function dedupeMuscles(muscles: string[]): string[] {
  return Array.from(new Set(muscles.filter((m) => m.length > 0)));
}

/** Maps one validated free-exercise-db record into a canonical exercise row. */
export function mapFreeExerciseDbRecord(
  record: FreeExerciseDbRecord,
): ExerciseImportRow {
  const [primaryMuscle, ...extraPrimaryMuscles] = record.primaryMuscles;

  return {
    source: FREE_EXERCISE_DB_SOURCE,
    source_key: record.id,
    owner_user_id: null,
    name: record.name,
    slug: slugify(record.name),
    primary_muscle: primaryMuscle ?? null,
    secondary_muscles: dedupeMuscles([
      ...extraPrimaryMuscles,
      ...record.secondaryMuscles,
    ]),
    equipment: record.equipment || null,
    force: record.force || null,
    mechanic: record.mechanic || null,
    category: record.category || null,
    level: record.level || null,
    tracking_mode: inferTrackingMode(record),
    instructions: record.instructions,
    image_urls: toImageUrls(record.images),
    load_multiplier: inferLoadMultiplier(record),
    is_custom: false,
    archived: false,
  };
}

/** Validates and maps a raw JSON array from the dataset. Throws on the first invalid record. */
export function mapFreeExerciseDbDataset(raw: unknown): ExerciseImportRow[] {
  const records = z.array(freeExerciseDbRecordSchema).parse(raw);
  return records.map(mapFreeExerciseDbRecord);
}
