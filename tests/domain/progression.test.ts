import { describe, expect, it } from "vitest";
import { suggestNextTarget } from "@/lib/domain/progression";

describe("suggestNextTarget — double progression", () => {
  it("Rule A: keeps load stable and targets +1 total rep below the top of the range", () => {
    // CLAUDE.md Scenario A / section 22 Rule A.
    const suggestion = suggestNextTarget({
      workingSets: [
        { weightKg: 80, reps: 10 },
        { weightKg: 80, reps: 10 },
        { weightKg: 80, reps: 9 },
      ],
      repRange: { min: 8, max: 12 },
      preferredIncrementKg: 2.5,
    });

    expect(suggestion.reasonCode).toBe("build_reps_first");
    expect(suggestion.suggestedWeightKg).toBe(80);
    expect(suggestion.suggestedTotalRepDelta).toBe(1);
  });

  it("Rule B: recommends a load increase once every set reaches the top of the range", () => {
    const suggestion = suggestNextTarget({
      workingSets: [
        { weightKg: 80, reps: 12 },
        { weightKg: 80, reps: 12 },
        { weightKg: 80, reps: 12 },
      ],
      repRange: { min: 8, max: 12 },
      preferredIncrementKg: 2.5,
    });

    expect(suggestion.reasonCode).toBe("rep_range_top_reached");
    expect(suggestion.suggestedWeightKg).toBe(82.5);
    expect(suggestion.suggestedRepMin).toBe(8);
    expect(suggestion.suggestedRepMax).toBe(12);
  });

  it("uses the exercise's preferred increment rather than a fixed default", () => {
    const suggestion = suggestNextTarget({
      workingSets: [{ weightKg: 20, reps: 15 }],
      repRange: { min: 10, max: 15 },
      preferredIncrementKg: 1,
    });

    expect(suggestion.suggestedWeightKg).toBe(21);
  });
});

describe("suggestNextTarget — next-load suggestion without a rep range", () => {
  it("suggests +1 rep at the same load by default", () => {
    const suggestion = suggestNextTarget({
      workingSets: [{ weightKg: 60, reps: 10 }],
      repRange: null,
      preferredIncrementKg: null,
    });

    expect(suggestion.reasonCode).toBe("no_rep_range_add_rep");
    expect(suggestion.suggestedWeightKg).toBe(60);
    expect(suggestion.suggestedTotalRepDelta).toBe(1);
  });

  it("suggests a load increase after repeated strong performance", () => {
    const suggestion = suggestNextTarget({
      workingSets: [{ weightKg: 60, reps: 10 }],
      repRange: null,
      preferredIncrementKg: 2.5,
      repeatedStrongPerformance: true,
    });

    expect(suggestion.reasonCode).toBe("no_rep_range_load_increase");
    expect(suggestion.suggestedWeightKg).toBe(62.5);
  });
});

describe("suggestNextTarget — cut-mode continued progression", () => {
  it("still recommends a load increase during a cut once earned, not a maintenance hold", () => {
    // CLAUDE.md section 29: "Do not say: You are cutting, maintain 80 kg."
    const suggestion = suggestNextTarget({
      workingSets: [
        { weightKg: 80, reps: 12 },
        { weightKg: 80, reps: 12 },
        { weightKg: 80, reps: 12 },
      ],
      repRange: { min: 8, max: 12 },
      preferredIncrementKg: 2.5,
      trainingPhase: "cut",
    });

    expect(suggestion.reasonCode).toBe("rep_range_top_reached");
    expect(suggestion.suggestedWeightKg).toBe(82.5);
    expect(suggestion.reasonText.toLowerCase()).not.toContain("maintain");
  });

  it("still targets extra reps during a cut when the range has not been topped out", () => {
    const suggestion = suggestNextTarget({
      workingSets: [{ weightKg: 80, reps: 9 }],
      repRange: { min: 8, max: 12 },
      preferredIncrementKg: 2.5,
      trainingPhase: "cut",
    });

    expect(suggestion.reasonCode).toBe("build_reps_first");
    expect(suggestion.suggestedWeightKg).toBe(80);
  });
});
