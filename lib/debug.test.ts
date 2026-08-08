import { describe, expect, it } from "vitest";
import { closeOutPastDays } from "@/lib/close-out";
import { decayLaws, findConflicting } from "@/lib/debug";
import { emptyDB } from "@/lib/seed";
import type { Commitment, DB, Law } from "@/lib/types";

const laws = (o: number, a: number, e: number, s: number) =>
  ({ obvious: o, attractive: a, easy: e, satisfying: s }) as Record<Law, 0 | 1 | 2 | 3>;

describe("decayLaws", () => {
  it("drops the weakest axis, because that is what failed", () => {
    expect(decayLaws(laws(3, 3, 1, 3)).easy).toBe(0);
  });

  it("leaves the other axes alone", () => {
    const next = decayLaws(laws(3, 2, 1, 3));
    expect(next.obvious).toBe(3);
    expect(next.attractive).toBe(2);
    expect(next.satisfying).toBe(3);
  });

  it("never goes below zero", () => {
    expect(decayLaws(laws(0, 0, 0, 0))).toEqual(laws(0, 0, 0, 0));
  });

  it("breaks a tie towards easy, the axis most worth fixing", () => {
    expect(decayLaws(laws(2, 2, 2, 2)).easy).toBe(1);
  });
});

function commitment(p: Partial<Commitment> = {}): Commitment {
  return {
    id: "c1",
    lane: "mind",
    action: "Study",
    minimumVersion: "Five minutes",
    load: 2,
    durationMin: 50,
    anchor: { type: "routine", routineLabel: "dinner" },
    prepSteps: [],
    frictionScore: 2,
    laws: laws(3, 3, 2, 3),
    cadence: { type: "days", days: [0, 1, 2, 3, 4, 5, 6] },
    isFloor: true,
    order: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...p,
  };
}

describe("close-out recomputes the score", () => {
  function seed(): DB {
    return {
      ...emptyDB(),
      commitments: [commitment()],
      logs: [
        {
          id: "old",
          commitmentId: "c1",
          lane: "mind",
          date: "2026-08-01",
          status: "full",
          loadSpent: 2,
          createdAt: "",
        },
      ],
      closedThrough: "2026-08-01",
    };
  }

  it("pulls the weakest axis down when a day closes unlogged", () => {
    const after = closeOutPastDays(seed(), "2026-08-03");
    expect(after.logs.some((l) => l.status === "missed")).toBe(true);
    expect(after.commitments[0].laws.easy).toBe(1);
  });

  it("only steps once per run, however many days were missed", () => {
    const after = closeOutPastDays(seed(), "2026-08-10");
    const missed = after.logs.filter((l) => l.status === "missed").length;
    expect(missed).toBeGreaterThan(1);
    expect(after.commitments[0].laws.easy).toBe(1); // one step, not one per day
  });

  it("leaves the score alone when nothing was missed", () => {
    const db = seed();
    const after = closeOutPastDays(db, "2026-08-02");
    expect(after.commitments[0].laws).toEqual(laws(3, 3, 2, 3));
  });
});

describe("findConflicting", () => {
  it("prefers a commitment in another lane at a nearby time", () => {
    const db: DB = {
      ...emptyDB(),
      commitments: [
        commitment({ id: "study", lane: "mind", isFloor: false, anchor: { type: "time", time: "19:00" } }),
        commitment({ id: "gym", lane: "body", isFloor: false, load: 3, anchor: { type: "time", time: "19:30" } }),
        commitment({ id: "deep", lane: "work", isFloor: false, load: 3, anchor: { type: "time", time: "09:00" } }),
      ],
    };
    expect(findConflicting(db.commitments[0], db)?.id).toBe("gym");
  });

  it("falls back to the heaviest other lane when nothing is timed", () => {
    const db: DB = {
      ...emptyDB(),
      commitments: [
        commitment({ id: "study", lane: "mind", isFloor: false }),
        commitment({ id: "gym", lane: "body", isFloor: false, load: 3 }),
      ],
    };
    expect(findConflicting(db.commitments[0], db)?.id).toBe("gym");
  });
});
