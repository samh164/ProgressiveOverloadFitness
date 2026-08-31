import { describe, expect, it } from "vitest";
import {
  inferLoadMultiplier,
  inferTrackingMode,
  mapFreeExerciseDbRecord,
  type FreeExerciseDbRecord,
} from "@/lib/import/free-exercise-db";

function record(
  overrides: Partial<FreeExerciseDbRecord>,
): FreeExerciseDbRecord {
  return {
    id: "Test_Exercise",
    name: "Test Exercise",
    force: null,
    level: "beginner",
    mechanic: null,
    equipment: null,
    primaryMuscles: ["chest"],
    secondaryMuscles: [],
    instructions: [],
    category: "strength",
    images: [],
    ...overrides,
  };
}

describe("inferTrackingMode", () => {
  it("detects assisted movements by name", () => {
    expect(
      inferTrackingMode({
        name: "Assisted Pull-up",
        equipment: "machine",
        category: "strength",
      }),
    ).toBe("assisted_reps");
  });

  it("treats stretching category as duration", () => {
    expect(
      inferTrackingMode({
        name: "Hamstring Stretch",
        equipment: null,
        category: "stretching",
      }),
    ).toBe("duration");
  });

  it("treats held positions as duration by name", () => {
    expect(
      inferTrackingMode({
        name: "Plank",
        equipment: null,
        category: "strength",
      }),
    ).toBe("duration");
  });

  it("treats bodyweight-only equipment as bodyweight_reps", () => {
    expect(
      inferTrackingMode({
        name: "Push-Up",
        equipment: "body only",
        category: "strength",
      }),
    ).toBe("bodyweight_reps");
  });

  it("treats missing equipment as bodyweight_reps", () => {
    expect(
      inferTrackingMode({
        name: "Pull-Up",
        equipment: null,
        category: "strength",
      }),
    ).toBe("bodyweight_reps");
  });

  it("defaults to weight_reps for equipped movements", () => {
    expect(
      inferTrackingMode({
        name: "Barbell Bench Press",
        equipment: "barbell",
        category: "strength",
      }),
    ).toBe("weight_reps");
  });
});

describe("inferLoadMultiplier", () => {
  it("doubles bilateral dumbbell movements", () => {
    expect(
      inferLoadMultiplier({
        name: "Dumbbell Bench Press",
        equipment: "dumbbell",
      }),
    ).toBe(2);
  });

  it("keeps unilateral dumbbell movements at 1x", () => {
    expect(
      inferLoadMultiplier({
        name: "Single-Arm Dumbbell Row",
        equipment: "dumbbell",
      }),
    ).toBe(1);
  });

  it("keeps non-dumbbell equipment at 1x", () => {
    expect(
      inferLoadMultiplier({
        name: "Barbell Bench Press",
        equipment: "barbell",
      }),
    ).toBe(1);
  });
});

describe("mapFreeExerciseDbRecord", () => {
  it("maps a full record into the canonical shape", () => {
    const row = mapFreeExerciseDbRecord(
      record({
        id: "3_4_Sit-Up",
        name: "3/4 Sit-Up",
        equipment: "body only",
        primaryMuscles: ["abdominals"],
        secondaryMuscles: ["hip flexors"],
        images: ["3_4_Sit-Up/0.jpg", "3_4_Sit-Up/1.jpg"],
      }),
    );

    expect(row.source).toBe("free-exercise-db");
    expect(row.source_key).toBe("3_4_Sit-Up");
    expect(row.owner_user_id).toBeNull();
    expect(row.is_custom).toBe(false);
    expect(row.slug).toBe("3-4-sit-up");
    expect(row.primary_muscle).toBe("abdominals");
    expect(row.secondary_muscles).toEqual(["hip flexors"]);
    expect(row.tracking_mode).toBe("bodyweight_reps");
    expect(row.load_multiplier).toBe(1);
    expect(row.image_urls).toEqual([
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/3_4_Sit-Up/0.jpg",
      "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/3_4_Sit-Up/1.jpg",
    ]);
  });

  it("folds extra primary muscles into secondary muscles without duplicates", () => {
    const row = mapFreeExerciseDbRecord(
      record({
        primaryMuscles: ["chest", "triceps"],
        secondaryMuscles: ["triceps", "shoulders"],
      }),
    );

    expect(row.primary_muscle).toBe("chest");
    expect(row.secondary_muscles.sort()).toEqual(["shoulders", "triceps"]);
  });

  it("maps a null primaryMuscles entry to a null primary_muscle", () => {
    const row = mapFreeExerciseDbRecord(record({ primaryMuscles: [] }));
    expect(row.primary_muscle).toBeNull();
  });
});
