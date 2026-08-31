import { describe, expect, it } from "vitest";
import { kgToLb, lbToKg } from "@/lib/domain/units";

describe("weight unit conversion", () => {
  it("converts pounds to kilograms", () => {
    expect(lbToKg(220.462)).toBeCloseTo(100, 2);
  });

  it("converts kilograms to pounds", () => {
    expect(kgToLb(100)).toBeCloseTo(220.462, 2);
  });

  it("round-trips without meaningful drift", () => {
    expect(kgToLb(lbToKg(185))).toBeCloseTo(185, 6);
  });
});
