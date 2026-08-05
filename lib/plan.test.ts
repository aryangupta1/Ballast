import { describe, expect, it } from "vitest";
import { computeCapacity } from "@/lib/capacity";
import { dayOfWeek } from "@/lib/date";
import { isHeldDay } from "@/lib/derive";
import { planDay } from "@/lib/plan";
import type { Commitment, Lane, LogEntry, Load } from "@/lib/types";

/* --------------------------------- fixture -------------------------------- */

const TUESDAY = "2026-08-04";
const SUNDAY = "2026-08-02";
const MONDAY = "2026-08-03";

const ALL = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

const lanes: Lane[] = [
  {
    key: "body",
    label: "Body",
    identity: "Someone who trains",
    floor: "Put on shoes, walk 10 minutes",
    weeklyQuota: 4,
    activeDays: ALL,
    darkAlarmDays: 5,
  },
  {
    key: "mind",
    label: "Mind",
    identity: "Someone who studies",
    floor: "Open the book, read 5 minutes",
    weeklyQuota: 5,
    activeDays: ALL,
    darkAlarmDays: 5,
  },
  {
    key: "work",
    label: "Work",
    identity: "Someone who ships",
    floor: "Write the one outcome for today",
    weeklyQuota: 5,
    activeDays: WEEKDAYS,
    darkAlarmDays: 5,
  },
];

function commitment(p: Partial<Commitment> & Pick<Commitment, "id" | "lane">): Commitment {
  return {
    action: "Do the thing",
    minimumVersion: "Do the smallest version",
    load: 1 as Load,
    durationMin: 30,
    anchor: { type: "routine", routineLabel: "something I already do" },
    prepSteps: [],
    frictionScore: 1,
    laws: { obvious: 2, attractive: 2, easy: 2, satisfying: 2 },
    cadence: { type: "quota", perWeek: 3 },
    isFloor: false,
    order: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...p,
  } as Commitment;
}

/**
 * The §10 board. Quotas are chosen to reproduce the pace pressures §10 turns on
 * (gym 0.6 ahead of study and deep work at 0.4) — the raw "3 of 5" it quotes is not
 * reachable by Tuesday when the week starts on Sunday, since only two days precede it.
 */
const commitments: Commitment[] = [
  commitment({
    id: "work-floor",
    lane: "work",
    action: "Write the one outcome for today, before email",
    minimumVersion: "Write one line",
    load: 1,
    isFloor: true,
    cadence: { type: "days", days: WEEKDAYS },
    order: 0,
  }),
  commitment({
    id: "deep-work",
    lane: "work",
    action: "Deep work block",
    minimumVersion: "Open the doc, write one paragraph",
    load: 3,
    anchor: { type: "time", time: "09:30" },
    cadence: { type: "quota", perWeek: 3 },
    order: 1,
  }),
  commitment({
    id: "body-floor",
    lane: "body",
    action: "Put on shoes, walk 10 minutes",
    minimumVersion: "Shoes on, to the corner and back",
    load: 1,
    isFloor: true,
    cadence: { type: "days", days: ALL },
    order: 0,
  }),
  commitment({
    id: "gym",
    lane: "body",
    action: "Gym session",
    minimumVersion: "Shoes on, 10-minute walk",
    load: 3,
    anchor: { type: "routine", routineLabel: "I close the laptop at 18:00", time: "18:15" },
    cadence: { type: "quota", perWeek: 4 },
    order: 1,
  }),
  commitment({
    id: "mind-floor",
    lane: "mind",
    action: "Open the book, read 5 minutes",
    minimumVersion: "Open the book, read one page",
    load: 1,
    isFloor: true,
    cadence: { type: "days", days: ALL },
    order: 0,
  }),
  commitment({
    id: "study",
    lane: "mind",
    action: "Study block, 50 minutes",
    minimumVersion: "Five minutes on the marked page",
    load: 2,
    anchor: { type: "routine", routineLabel: "dinner", time: "20:00" },
    cadence: { type: "quota", perWeek: 3 },
    order: 1,
  }),
];

function log(commitmentId: string, lane: LogEntry["lane"], date: string): LogEntry {
  return {
    id: `${commitmentId}-${date}`,
    commitmentId,
    lane,
    date,
    status: "full",
    loadSpent: 3,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

// gym 1 of 4 → pressure 0.6 · deep work and study 1 of 3 → pressure 0.4
const history: LogEntry[] = [
  log("gym", "body", MONDAY),
  log("deep-work", "work", SUNDAY),
  log("study", "mind", MONDAY),
];

/* ---------------------------------- tests --------------------------------- */

describe("the §10 Tuesday", () => {
  it("is a Tuesday with five days left in the week", () => {
    expect(dayOfWeek(TUESDAY)).toBe(2);
  });

  const capacity = computeCapacity(10, { sleep: "rough", body: "sore", dayAhead: "normal" });
  const plan = planDay({
    date: TUESDAY,
    lanes,
    commitments,
    logs: history,
    capacity,
    ordering: "cognitive-first",
  });

  it("recomputes capacity to 5", () => {
    expect(capacity).toBe(5);
  });

  it("is a low-capacity day, not triage — 5 is the boundary", () => {
    expect(plan.label).toBe("low");
  });

  it("puts the floors in first, for 3 points", () => {
    expect(plan.floorPoints).toBe(3);
    // every lane still has its floor kept — body's is carried by the cut gym session
    expect(plan.byLane.mind.some((i) => i.isFloor)).toBe(true);
    expect(plan.byLane.work.some((i) => i.isFloor)).toBe(true);
    expect(plan.byLane.body.some((i) => i.isFloor || i.coversFloor)).toBe(true);
  });

  it("cuts the gym to its minimum version, and says why", () => {
    const gym = plan.items.find((i) => i.commitmentId === "gym");
    expect(gym).toBeDefined();
    expect(gym!.minimum).toBe(true);
    expect(gym!.load).toBe(1);
    expect(gym!.title).toBe("Shoes on, 10-minute walk");
    expect(gym!.reason).toBe("Cut to its minimum — 2 points left in the day.");
  });

  it("lets the cut gym stand in for the body floor rather than listing the walk twice", () => {
    const gym = plan.items.find((i) => i.commitmentId === "gym")!;
    expect(gym.coversFloor).toBe(true);
    expect(plan.byLane.body.map((i) => i.commitmentId)).toEqual(["gym"]);
  });

  it("puts the deep work block in Not today, with a way back in", () => {
    const deep = plan.notToday.find((i) => i.commitmentId === "deep-work");
    expect(deep).toBeDefined();
    expect(deep!.overageIfPulled).toBe(3); // 5 planned + 3 = 8 against 5
  });

  it("fills the point the cut gave back with the study block", () => {
    expect(plan.items.map((i) => i.commitmentId)).toContain("study");
    expect(plan.plannedPoints).toBe(5);
  });

  it("holds the day when the three floors are hit", () => {
    const kept: LogEntry[] = ["body-floor", "mind-floor", "work-floor"].map((id, i) => ({
      id: `k${i}`,
      commitmentId: id,
      lane: commitments.find((c) => c.id === id)!.lane,
      date: TUESDAY,
      status: "minimum",
      loadSpent: 1,
      createdAt: "2026-01-01T00:00:00.000Z",
    }));
    expect(isHeldDay(lanes, kept, TUESDAY)).toBe(true);
  });
});

describe("planner rules", () => {
  it("plans floors only, and labels the day triage, at capacity 4", () => {
    const plan = planDay({ date: TUESDAY, lanes, commitments, logs: history, capacity: 4 });
    expect(plan.label).toBe("triage");
    expect(plan.items.every((i) => i.isFloor)).toBe(true);
    expect(plan.plannedPoints).toBe(3);
    expect(plan.notToday.map((i) => i.commitmentId).sort()).toEqual([
      "deep-work",
      "gym",
      "study",
    ]);
  });

  it("keeps floors in even when the user calls triage on a full-capacity day", () => {
    const plan = planDay({
      date: TUESDAY,
      lanes,
      commitments,
      logs: history,
      capacity: 12,
      triage: true,
    });
    expect(plan.items.every((i) => i.isFloor)).toBe(true);
  });

  it("fits everything when the day is open", () => {
    const plan = planDay({ date: TUESDAY, lanes, commitments, logs: history, capacity: 12 });
    expect(plan.notToday).toHaveLength(0);
    expect(plan.plannedPoints).toBe(11);
  });

  it("cuts the later of two heavy sessions inside five hours, whatever the priority order", () => {
    // gym leads on pace but sits at 11:00, ninety minutes after the 09:30 deep work block
    const clashing = commitments.map((c) =>
      c.id === "gym" ? { ...c, anchor: { ...c.anchor, time: "11:00" } } : c
    );
    const plan = planDay({
      date: TUESDAY,
      lanes,
      commitments: clashing,
      logs: history,
      capacity: 14,
    });
    const gym = plan.items.find((i) => i.commitmentId === "gym")!;
    const deep = plan.items.find((i) => i.commitmentId === "deep-work")!;
    expect(gym.minimum).toBe(true);
    expect(gym.reason).toBe("Second heavy session inside five hours — cut to its minimum.");
    expect(deep.minimum).toBe(false);
  });

  it("cuts the second heavy session when the later one is planned first", () => {
    // gym at 07:00, deep work at 09:30 — the deep work block is the second of the day
    const clashing = commitments.map((c) =>
      c.id === "gym" ? { ...c, anchor: { ...c.anchor, time: "07:00" } } : c
    );
    const plan = planDay({
      date: TUESDAY,
      lanes,
      commitments: clashing,
      logs: history,
      capacity: 14,
    });
    expect(plan.items.find((i) => i.commitmentId === "gym")!.minimum).toBe(false);
    expect(plan.items.find((i) => i.commitmentId === "deep-work")!.minimum).toBe(true);
  });

  it("orders quota items by pace pressure, highest first", () => {
    const plan = planDay({ date: TUESDAY, lanes, commitments, logs: history, capacity: 6 });
    // 3 floor points + gym (the leader) cut to 1; deep work and study miss out
    expect(plan.items.find((i) => i.commitmentId === "gym")).toBeDefined();
    expect(plan.notToday.map((i) => i.commitmentId)).toContain("deep-work");
  });

  it("does not re-plan a quota that is already met", () => {
    const met: LogEntry[] = [
      ...history,
      { ...log("gym", "body", SUNDAY), id: "g2" },
      { ...log("gym", "body", "2026-08-01"), id: "g3" }, // last week — should not count
    ];
    const plan = planDay({ date: TUESDAY, lanes, commitments, logs: met, capacity: 12 });
    const gym = plan.notToday.find((i) => i.commitmentId === "gym");
    expect(gym).toBeUndefined(); // 2 of 4 this week, still due
  });

  it("keeps a pulled-back item in even when it goes over capacity", () => {
    const plan = planDay({
      date: TUESDAY,
      lanes,
      commitments,
      logs: history,
      capacity: 5,
      pullIns: ["deep-work"],
    });
    expect(plan.items.map((i) => i.commitmentId)).toContain("deep-work");
    expect(plan.plannedPoints).toBeGreaterThan(plan.capacity);
  });

  it("respects a lane that is not active today", () => {
    const sunday = planDay({ date: SUNDAY, lanes, commitments, logs: [], capacity: 10 });
    expect(sunday.byLane.work).toHaveLength(0);
    expect(sunday.byLane.body.length).toBeGreaterThan(0);
  });

  it("keeps the points of something already completed today", () => {
    const done: LogEntry[] = [
      ...history,
      {
        id: "done-1",
        commitmentId: "deep-work",
        lane: "work",
        date: TUESDAY,
        status: "full",
        loadSpent: 3,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ];
    const plan = planDay({ date: TUESDAY, lanes, commitments, logs: done, capacity: 5 });
    expect(plan.items.find((i) => i.commitmentId === "deep-work")?.load).toBe(3);
    expect(plan.plannedPoints).toBeGreaterThanOrEqual(6);
  });
});
