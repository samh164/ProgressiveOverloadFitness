import { describe, expect, it } from "vitest";
import {
  bestEstimatedOneRepMax,
  calculateRelativeStrength,
  calculateSetVolume,
  estimateOneRepMax,
  filterComparableSets,
  filterWorkVolumeSets,
  isBodyweightFresh,
  summarizeExerciseSession,
} from "@/lib/domain/metrics";
import type { WorkingSetInput } from "@/lib/domain/types";

describe("estimateOneRepMax", () => {
  it("uses the Epley formula", () => {
    const result = estimateOneRepMax(80, 8);
    expect(result.valueKg).toBeCloseTo(80 * (1 + 8 / 30));
    expect(result.confidence).toBe("normal");
  });

  it("is normal confidence up to 12 reps", () => {
    expect(estimateOneRepMax(50, 12).confidence).toBe("normal");
  });

  it("is low confidence between 13 and 15 reps", () => {
    expect(estimateOneRepMax(50, 15).confidence).toBe("low");
  });

  it("is unavailable beyond 15 reps", () => {
    expect(estimateOneRepMax(50, 25).confidence).toBe("unavailable");
  });

  it("is unavailable for zero reps", () => {
    expect(estimateOneRepMax(50, 0).confidence).toBe("unavailable");
  });
});

describe("calculateSetVolume", () => {
  it("multiplies load by reps by the load multiplier", () => {
    expect(calculateSetVolume(20, 10, 1)).toBe(200);
  });

  it("doubles volume for bilateral dumbbell movements (load_multiplier = 2)", () => {
    // 20kg per dumbbell, both hands: true volume is 40kg per rep.
    expect(calculateSetVolume(20, 10, 2)).toBe(400);
  });

  it("does not silently double a unilateral dumbbell exercise (load_multiplier = 1)", () => {
    expect(calculateSetVolume(20, 10, 1)).toBe(200);
  });
});

describe("filterComparableSets / filterWorkVolumeSets (warm-up exclusion)", () => {
  const sets: WorkingSetInput[] = [
    { setType: "warmup", weightKg: 40, reps: 10, isCompleted: true },
    { setType: "working", weightKg: 80, reps: 8, isCompleted: true },
    { setType: "drop", weightKg: 60, reps: 6, isCompleted: true },
    { setType: "working", weightKg: 80, reps: 7, isCompleted: false },
  ];

  it("excludes warm-up sets from comparable sets", () => {
    const comparable = filterComparableSets(sets);
    expect(comparable.every((s) => s.setType !== "warmup")).toBe(true);
  });

  it("excludes drop sets from direct comparison but keeps them in work volume", () => {
    const comparable = filterComparableSets(sets);
    const workVolume = filterWorkVolumeSets(sets);
    expect(comparable.some((s) => s.setType === "drop")).toBe(false);
    expect(workVolume.some((s) => s.setType === "drop")).toBe(true);
  });

  it("excludes incomplete sets from both", () => {
    expect(filterComparableSets(sets).some((s) => !s.isCompleted)).toBe(false);
    expect(filterWorkVolumeSets(sets).some((s) => !s.isCompleted)).toBe(false);
  });
});

describe("summarizeExerciseSession", () => {
  it("excludes warm-up sets from the summary", () => {
    const sets: WorkingSetInput[] = [
      { setType: "warmup", weightKg: 40, reps: 10, isCompleted: true },
      { setType: "working", weightKg: 80, reps: 8, isCompleted: true },
      { setType: "working", weightKg: 80, reps: 7, isCompleted: true },
    ];

    const summary = summarizeExerciseSession(sets, 1);
    expect(summary.workingSetCount).toBe(2);
    expect(summary.totalReps).toBe(15);
    expect(summary.maxLoadKg).toBe(80);
  });
});

describe("calculateRelativeStrength", () => {
  it("divides best e1RM by bodyweight", () => {
    expect(calculateRelativeStrength(100, 80)).toBeCloseTo(1.25);
  });

  it("returns null for non-positive bodyweight", () => {
    expect(calculateRelativeStrength(100, 0)).toBeNull();
  });
});

describe("isBodyweightFresh", () => {
  const session = new Date("2026-06-15T00:00:00Z");

  it("accepts an entry logged the same day", () => {
    expect(isBodyweightFresh(session, session)).toBe(true);
  });

  it("accepts an entry within the 3-day default window", () => {
    const measured = new Date("2026-06-13T00:00:00Z");
    expect(isBodyweightFresh(measured, session)).toBe(true);
  });

  it("rejects an entry older than the freshness window", () => {
    const measured = new Date("2026-06-01T00:00:00Z");
    expect(isBodyweightFresh(measured, session)).toBe(false);
  });

  it("rejects a future-dated entry relative to the session", () => {
    const measured = new Date("2026-06-20T00:00:00Z");
    expect(isBodyweightFresh(measured, session)).toBe(false);
  });
});

describe("bestEstimatedOneRepMax", () => {
  it("picks the highest-value estimate among available performances", () => {
    const best = bestEstimatedOneRepMax([
      { weightKg: 80, reps: 8 },
      { weightKg: 100, reps: 3 },
    ]);
    expect(best?.valueKg).toBeCloseTo(100 * (1 + 3 / 30));
  });

  it("returns null when no performances are given", () => {
    expect(bestEstimatedOneRepMax([])).toBeNull();
  });
});
