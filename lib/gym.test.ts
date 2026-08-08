import { describe, expect, it } from "vitest";
import {
  allExercises,
  beatsBest,
  estimateOneRepMax,
  exerciseSessions,
  exerciseSummary,
} from "@/lib/gym";
import { emptyDB } from "@/lib/seed";
import type { DB, GymSet, LogEntry } from "@/lib/types";

function build(
  entries: { date: string; sets: [string, number, number][] }[]
): DB {
  const db = emptyDB();
  const logs: LogEntry[] = [];
  const gymSets: GymSet[] = [];
  entries.forEach((entry, i) => {
    const logId = `log-${i}`;
    logs.push({
      id: logId,
      commitmentId: "gym",
      lane: "body",
      date: entry.date,
      status: "full",
      loadSpent: 3,
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    entry.sets.forEach(([exercise, reps, weight], j) => {
      gymSets.push({
        id: `set-${i}-${j}`,
        logId,
        exercise,
        setIndex: j + 1,
        reps,
        weight,
        unit: "kg",
      });
    });
  });
  return { ...db, logs, gymSets };
}

describe("estimateOneRepMax", () => {
  it("returns the weight itself for a single", () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
  });

  it("discounts higher rep sets", () => {
    expect(estimateOneRepMax(100, 5)).toBeCloseTo(116.7, 1);
    expect(estimateOneRepMax(100, 10)).toBeCloseTo(133.3, 1);
  });

  it("is zero without a weight or reps", () => {
    expect(estimateOneRepMax(0, 5)).toBe(0);
    expect(estimateOneRepMax(100, 0)).toBe(0);
  });
});

describe("exercise history", () => {
  const db = build([
    { date: "2026-08-01", sets: [["Back squat", 5, 100], ["Back squat", 5, 100]] },
    { date: "2026-08-04", sets: [["Back squat", 5, 105], ["Bench press", 8, 60]] },
    { date: "2026-08-07", sets: [["Back squat", 3, 110]] },
  ]);

  it("groups sets into sessions, newest first", () => {
    const sessions = exerciseSessions(db, "Back squat");
    expect(sessions.map((s) => s.date)).toEqual([
      "2026-08-07",
      "2026-08-04",
      "2026-08-01",
    ]);
  });

  it("matches an exercise regardless of how it was capitalised", () => {
    expect(exerciseSessions(db, "back SQUAT")).toHaveLength(3);
  });

  it("picks the top set by estimated one-rep max, not raw weight", () => {
    const first = exerciseSessions(db, "Back squat").at(-1)!;
    expect(first.topSet.weight).toBe(100);
    expect(first.volume).toBe(1000); // 5×100 twice
  });

  it("tracks the best ever and the most recent", () => {
    const summary = exerciseSummary(db, "Back squat")!;
    expect(summary.sessions).toBe(3);
    expect(summary.lastDate).toBe("2026-08-07");
    // 5×105 estimates to 122.5, above 3×110 at 121
    expect(summary.best.date).toBe("2026-08-04");
    expect(summary.best.weight).toBe(105);
    expect(summary.latest.weight).toBe(110);
  });

  it("builds a trend oldest first", () => {
    const summary = exerciseSummary(db, "Back squat")!;
    expect(summary.trend).toHaveLength(3);
    expect(summary.trend[0]).toBeLessThan(summary.trend[1]);
  });

  it("returns nothing for an exercise never logged", () => {
    expect(exerciseSummary(db, "Deadlift")).toBeNull();
  });

  it("lists every exercise, most recently trained first", () => {
    const all = allExercises(db);
    expect(all.map((e) => e.exercise)).toEqual(["Back squat", "Bench press"]);
  });

  it("knows when a set would be a new best", () => {
    expect(beatsBest(db, "Back squat", 120, 3)).toBe(true);
    expect(beatsBest(db, "Back squat", 100, 3)).toBe(false);
    expect(beatsBest(db, "Deadlift", 60, 5)).toBe(true); // first time counts
  });

  it("ignores sets whose session log has gone", () => {
    const orphaned: DB = { ...db, logs: [] };
    expect(exerciseSessions(orphaned, "Back squat")).toHaveLength(0);
  });
});
