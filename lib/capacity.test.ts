import { describe, expect, it } from "vitest";
import {
  CAPACITY_MAX,
  CAPACITY_MIN,
  capacityExplain,
  computeCapacity,
  dayLabel,
} from "@/lib/capacity";

describe("computeCapacity", () => {
  it("returns the base when nothing is off", () => {
    expect(computeCapacity(10, { sleep: "ok", body: "normal", dayAhead: "normal" })).toBe(10);
  });

  it("applies the §10 Tuesday: rough sleep, sore, normal day", () => {
    expect(computeCapacity(10, { sleep: "rough", body: "sore", dayAhead: "normal" })).toBe(5);
  });

  it("adds up the good direction", () => {
    expect(computeCapacity(10, { sleep: "good", body: "fresh", dayAhead: "open" })).toBe(14);
  });

  it("clamps to 3…14", () => {
    expect(computeCapacity(3, { sleep: "rough", body: "sore", dayAhead: "crushed" })).toBe(
      CAPACITY_MIN
    );
    expect(computeCapacity(14, { sleep: "good", body: "fresh", dayAhead: "open" })).toBe(
      CAPACITY_MAX
    );
  });
});

describe("dayLabel", () => {
  it("treats 5 as the boundary — low capacity, not triage (§10)", () => {
    expect(dayLabel(5)).toBe("low");
    expect(dayLabel(4)).toBe("triage");
    expect(dayLabel(6)).toBe("standard");
  });

  it("honours a triage day the user called themselves", () => {
    expect(dayLabel(10, true)).toBe("triage");
  });
});

describe("capacityExplain", () => {
  it("states the arithmetic and the reason", () => {
    expect(capacityExplain(10, { sleep: "rough", body: "sore", dayAhead: "normal" })).toBe(
      "10 base → 5 today. Slept rough, sore."
    );
  });
});
