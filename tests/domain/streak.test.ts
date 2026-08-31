import { describe, expect, it } from "vitest";
import { calculateCurrentStreak } from "@/lib/domain/streak";

const d = (s: string) => new Date(`${s}T12:00:00Z`);

describe("calculateCurrentStreak", () => {
  it("counts consecutive days ending today", () => {
    const streak = calculateCurrentStreak(
      [d("2026-06-13"), d("2026-06-14"), d("2026-06-15")],
      d("2026-06-15"),
    );
    expect(streak).toBe(3);
  });

  it("does not break the streak if today has no session yet", () => {
    const streak = calculateCurrentStreak(
      [d("2026-06-13"), d("2026-06-14")],
      d("2026-06-15"),
    );
    expect(streak).toBe(2);
  });

  it("returns 0 once there is a gap before yesterday", () => {
    const streak = calculateCurrentStreak([d("2026-06-10")], d("2026-06-15"));
    expect(streak).toBe(0);
  });

  it("returns 0 for no training dates", () => {
    expect(calculateCurrentStreak([], d("2026-06-15"))).toBe(0);
  });

  it("ignores duplicate same-day entries", () => {
    const streak = calculateCurrentStreak(
      [d("2026-06-15"), d("2026-06-15")],
      d("2026-06-15"),
    );
    expect(streak).toBe(1);
  });
});
