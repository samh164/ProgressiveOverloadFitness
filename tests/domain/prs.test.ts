import { describe, expect, it } from "vitest";
import {
  compareAssistedSets,
  detectPrs,
  NO_PRIOR_BESTS,
  type PriorBests,
} from "@/lib/domain/prs";

describe("detectPrs", () => {
  const prior: PriorBests = {
    maxWeightKg: 80,
    bestRepsAtWeight: { 80: 8 },
    bestE1rmKg: 80 * (1 + 8 / 30),
    bestSessionVolumeKg: 1000,
    bestTotalReps: 20,
    bestRelativeStrength: 1,
  };

  it("detects a weight PR when a heavier load is completed for at least one rep", () => {
    const prs = detectPrs({
      comparableSets: [{ weightKg: 85, reps: 5 }],
      sessionVolumeKg: 425,
      totalReps: 5,
      bodyweightKg: null,
      prior,
    });

    expect(prs.some((p) => p.type === "weight" && p.value === 85)).toBe(true);
  });

  it("detects a rep PR at an existing load (rep PR detection)", () => {
    const prs = detectPrs({
      comparableSets: [{ weightKg: 80, reps: 9 }],
      sessionVolumeKg: 720,
      totalReps: 9,
      bodyweightKg: null,
      prior,
    });

    expect(
      prs.some(
        (p) =>
          p.type === "rep_at_load" && p.value === 9 && p.secondaryValue === 80,
      ),
    ).toBe(true);
  });

  it("does not report a rep PR at a load with fewer reps than the prior best", () => {
    const prs = detectPrs({
      comparableSets: [{ weightKg: 80, reps: 6 }],
      sessionVolumeKg: 480,
      totalReps: 6,
      bodyweightKg: null,
      prior,
    });

    expect(prs.some((p) => p.type === "rep_at_load")).toBe(false);
  });

  it("detects an estimated 1RM PR", () => {
    const prs = detectPrs({
      comparableSets: [{ weightKg: 90, reps: 5 }],
      sessionVolumeKg: 450,
      totalReps: 5,
      bodyweightKg: null,
      prior,
    });

    expect(prs.some((p) => p.type === "estimated_1rm")).toBe(true);
  });

  it("detects a session volume PR", () => {
    const prs = detectPrs({
      comparableSets: [{ weightKg: 70, reps: 8 }],
      sessionVolumeKg: 1500,
      totalReps: 8,
      bodyweightKg: null,
      prior,
    });

    expect(
      prs.some((p) => p.type === "session_volume" && p.value === 1500),
    ).toBe(true);
  });

  it("detects a total rep PR", () => {
    const prs = detectPrs({
      comparableSets: [{ weightKg: 60, reps: 25 }],
      sessionVolumeKg: 1500,
      totalReps: 25,
      bodyweightKg: null,
      prior,
    });

    expect(prs.some((p) => p.type === "total_reps" && p.value === 25)).toBe(
      true,
    );
  });

  it("detects a relative strength PR when bodyweight is available", () => {
    const prs = detectPrs({
      comparableSets: [{ weightKg: 90, reps: 5 }],
      sessionVolumeKg: 450,
      totalReps: 5,
      bodyweightKg: 80,
      prior,
    });

    expect(prs.some((p) => p.type === "relative_strength")).toBe(true);
  });

  it("reports no PRs for a session that does not exceed any prior best", () => {
    // Reuses the exact 80kg bucket from `prior` so the rep-at-load check has
    // an existing record to compare against, rather than trivially "winning"
    // at a load with no history yet.
    const prs = detectPrs({
      comparableSets: [{ weightKg: 80, reps: 6 }],
      sessionVolumeKg: 480,
      totalReps: 6,
      bodyweightKg: null,
      prior,
    });

    expect(prs).toHaveLength(0);
  });

  it("treats every stat as a PR on a first-ever session (no prior bests)", () => {
    const prs = detectPrs({
      comparableSets: [{ weightKg: 60, reps: 10 }],
      sessionVolumeKg: 600,
      totalReps: 10,
      bodyweightKg: null,
      prior: NO_PRIOR_BESTS,
    });

    expect(prs.some((p) => p.type === "weight")).toBe(true);
    expect(prs.some((p) => p.type === "estimated_1rm")).toBe(true);
    expect(prs.some((p) => p.type === "session_volume")).toBe(true);
    expect(prs.some((p) => p.type === "total_reps")).toBe(true);
  });
});

describe("compareAssistedSets (assisted exercise comparison)", () => {
  it("treats less assistance for the same-or-more reps as an improvement", () => {
    const result = compareAssistedSets(
      [{ assistanceKg: 20, reps: 8 }],
      [{ assistanceKg: 30, reps: 8 }],
    );
    expect(result).toBe("improved");
  });

  it("treats the same assistance with more reps as an improvement", () => {
    const result = compareAssistedSets(
      [{ assistanceKg: 30, reps: 10 }],
      [{ assistanceKg: 30, reps: 8 }],
    );
    expect(result).toBe("improved");
  });

  it("treats more assistance as a decline", () => {
    const result = compareAssistedSets(
      [{ assistanceKg: 35, reps: 8 }],
      [{ assistanceKg: 30, reps: 8 }],
    );
    expect(result).toBe("declined");
  });

  it("treats the same assistance with fewer reps as a decline", () => {
    const result = compareAssistedSets(
      [{ assistanceKg: 30, reps: 6 }],
      [{ assistanceKg: 30, reps: 8 }],
    );
    expect(result).toBe("declined");
  });

  it("treats identical performance as stable", () => {
    const result = compareAssistedSets(
      [{ assistanceKg: 30, reps: 8 }],
      [{ assistanceKg: 30, reps: 8 }],
    );
    expect(result).toBe("stable");
  });
});
