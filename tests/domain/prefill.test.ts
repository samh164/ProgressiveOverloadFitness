import { describe, expect, it } from "vitest";
import { pickPrefillSet } from "@/lib/domain/prefill";

describe("pickPrefillSet", () => {
  const previous = [
    { weightKg: 80, reps: 10 },
    { weightKg: 80, reps: 9 },
    { weightKg: 80, reps: 8 },
  ];

  it("matches by set index", () => {
    expect(pickPrefillSet(previous, 0)).toEqual({ weightKg: 80, reps: 10 });
    expect(pickPrefillSet(previous, 2)).toEqual({ weightKg: 80, reps: 8 });
  });

  it("reuses the last known set for indices beyond what was done last time", () => {
    expect(pickPrefillSet(previous, 5)).toEqual({ weightKg: 80, reps: 8 });
  });

  it("returns null when there is no previous history", () => {
    expect(pickPrefillSet([], 0)).toBeNull();
  });
});
