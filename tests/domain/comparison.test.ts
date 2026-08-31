import { describe, expect, it } from "vitest";
import {
  analyzeTrend,
  classifyPerformanceState,
  compareWorkingSets,
  getAllTimeBest,
  getRecentPeak,
  isDecliningTrend,
  type HistoricalPerformancePoint,
  type PerformanceComparisonInput,
} from "@/lib/domain/comparison";
import { estimateOneRepMax } from "@/lib/domain/metrics";

const e1rm = (weightKg: number, reps: number) =>
  estimateOneRepMax(weightKg, reps).valueKg;

function baseInput(
  overrides: Partial<PerformanceComparisonInput>,
): PerformanceComparisonInput {
  return {
    hasPreviousSession: true,
    achievedPr: false,
    e1rmTodayKg: null,
    e1rmPreviousKg: null,
    e1rmRecentPeakKg: null,
    directImprovement: false,
    directDecline: false,
    ...overrides,
  };
}

describe("classifyPerformanceState", () => {
  it("returns 'new' when there is no previous session", () => {
    const state = classifyPerformanceState(
      baseInput({ hasPreviousSession: false }),
    );
    expect(state).toBe("new");
  });

  it("prioritizes 'pr' over everything else", () => {
    const state = classifyPerformanceState(
      baseInput({ achievedPr: true, directDecline: true }),
    );
    expect(state).toBe("pr");
  });

  it("classifies 'stable' when within the neutral band and no direct win/loss", () => {
    const state = classifyPerformanceState(
      baseInput({ e1rmTodayKg: 100, e1rmPreviousKg: 101 }),
    );
    expect(state).toBe("stable");
  });

  it("classifies 'declined' when e1RM drops more than 3%", () => {
    const state = classifyPerformanceState(
      baseInput({ e1rmTodayKg: 90, e1rmPreviousKg: 100 }),
    );
    expect(state).toBe("declined");
  });

  it("classifies 'declined' via a direct decline flag even without e1RM data", () => {
    const state = classifyPerformanceState(baseInput({ directDecline: true }));
    expect(state).toBe("declined");
  });

  it("classifies 'improved' when materially up and at/above the recent peak", () => {
    // CLAUDE.md Scenario A: improved via direct evidence, e1RM roughly flat.
    const state = classifyPerformanceState(
      baseInput({
        directImprovement: true,
        e1rmTodayKg: e1rm(80, 10),
        e1rmPreviousKg: e1rm(80, 9),
        e1rmRecentPeakKg: e1rm(80, 10),
      }),
    );
    expect(state).toBe("improved");
  });

  it("classifies 'recovering' when improved versus previous but still below the recent peak", () => {
    // CLAUDE.md section 27 example: previous e1RM 95, today 100, 90-day peak 108.
    const state = classifyPerformanceState(
      baseInput({
        e1rmTodayKg: 100,
        e1rmPreviousKg: 95,
        e1rmRecentPeakKg: 108,
      }),
    );
    expect(state).toBe("recovering");
  });

  it("classifies 'insufficient_data' when no e1RM and no direct signal exist", () => {
    const state = classifyPerformanceState(baseInput({}));
    expect(state).toBe("insufficient_data");
  });
});

describe("isDecliningTrend (decline-trend threshold)", () => {
  it("is false for a single declined session", () => {
    expect(isDecliningTrend(["stable", "improved", "declined"])).toBe(false);
  });

  it("is true for two consecutive declines", () => {
    expect(isDecliningTrend(["improved", "declined", "declined"])).toBe(true);
  });

  it("is true when 2 of the last 3 sessions declined, even if not consecutive", () => {
    expect(isDecliningTrend(["declined", "stable", "declined"])).toBe(true);
  });

  it("is false when only 1 of the last 3 sessions declined", () => {
    expect(isDecliningTrend(["declined", "stable", "improved"])).toBe(false);
  });
});

describe("analyzeTrend", () => {
  it("returns insufficient_data with fewer than 3 sessions", () => {
    const trend = analyzeTrend([
      { date: new Date("2026-01-01"), bestE1rmKg: 100, hadPrEvent: false },
      { date: new Date("2026-01-08"), bestE1rmKg: 102, hadPrEvent: false },
    ]);
    expect(trend).toBe("insufficient_data");
  });

  it("returns improving when late sessions are meaningfully higher", () => {
    const trend = analyzeTrend([
      { date: new Date("2026-01-01"), bestE1rmKg: 100, hadPrEvent: false },
      { date: new Date("2026-01-08"), bestE1rmKg: 102, hadPrEvent: false },
      { date: new Date("2026-01-15"), bestE1rmKg: 112, hadPrEvent: true },
    ]);
    expect(trend).toBe("improving");
  });

  it("returns declining when late sessions are meaningfully lower", () => {
    const trend = analyzeTrend([
      { date: new Date("2026-01-01"), bestE1rmKg: 110, hadPrEvent: false },
      { date: new Date("2026-01-08"), bestE1rmKg: 105, hadPrEvent: false },
      { date: new Date("2026-01-15"), bestE1rmKg: 95, hadPrEvent: false },
    ]);
    expect(trend).toBe("declining");
  });

  it("returns stable when performance barely moves", () => {
    const trend = analyzeTrend([
      { date: new Date("2026-01-01"), bestE1rmKg: 100, hadPrEvent: false },
      { date: new Date("2026-01-08"), bestE1rmKg: 100.5, hadPrEvent: false },
      { date: new Date("2026-01-15"), bestE1rmKg: 99.5, hadPrEvent: false },
    ]);
    expect(trend).toBe("stable");
  });
});

describe("getRecentPeak (90-day recent peak)", () => {
  const asOf = new Date("2026-06-01");
  const history: HistoricalPerformancePoint[] = [
    { date: new Date("2026-05-20"), bestE1rmKg: 90 }, // within 90 days
    { date: new Date("2026-01-01"), bestE1rmKg: 120 }, // outside 90 days
    { date: new Date("2026-04-01"), bestE1rmKg: 100 }, // within 90 days
  ];

  it("only considers points within the recent window", () => {
    expect(getRecentPeak(history, asOf)).toBe(100);
  });

  it("returns null when there is no data in the window", () => {
    expect(getRecentPeak([], asOf)).toBeNull();
  });
});

describe("getAllTimeBest (all-time peak)", () => {
  it("considers the full history regardless of date", () => {
    const history: HistoricalPerformancePoint[] = [
      { date: new Date("2025-01-01"), bestE1rmKg: 120 },
      { date: new Date("2026-05-20"), bestE1rmKg: 90 },
    ];
    expect(getAllTimeBest(history)).toBe(120);
  });

  it("returns null for empty history", () => {
    expect(getAllTimeBest([])).toBeNull();
  });
});

describe("compareWorkingSets (unequal-set comparison)", () => {
  it("recognizes a heavier top set as improvement despite fewer total sets", () => {
    // CLAUDE.md section 32 example.
    const result = compareWorkingSets(
      [
        { weightKg: 102.5, reps: 8 },
        { weightKg: 90, reps: 10 },
      ],
      [
        { weightKg: 100, reps: 8 },
        { weightKg: 90, reps: 10 },
        { weightKg: 90, reps: 9 },
      ],
    );
    expect(result.improved).toBe(true);
    expect(result.declined).toBe(false);
  });

  it("does not call reduced reps at a heavier load a regression (Scenario B)", () => {
    const result = compareWorkingSets(
      [
        { weightKg: 82.5, reps: 9 },
        { weightKg: 82.5, reps: 9 },
        { weightKg: 82.5, reps: 8 },
      ],
      [
        { weightKg: 80, reps: 12 },
        { weightKg: 80, reps: 12 },
        { weightKg: 80, reps: 12 },
      ],
    );
    expect(result.improved).toBe(true);
    expect(result.declined).toBe(false);
  });

  it("flags a lighter top set with no matching-load compensation as a decline (Scenario C)", () => {
    const result = compareWorkingSets(
      [{ weightKg: 80, reps: 8 }],
      [{ weightKg: 85, reps: 8 }],
    );
    expect(result.declined).toBe(true);
    expect(result.improved).toBe(false);
  });
});
