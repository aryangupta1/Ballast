import { describe, expect, it } from "vitest";
import {
  heldDayRate,
  isHeldDay,
  laneVotes,
  missedYesterday,
  pointAllocation,
  recoveryRate,
} from "@/lib/derive";
import type { Lane, LogEntry } from "@/lib/types";

const ALL = [0, 1, 2, 3, 4, 5, 6];

const lanes: Lane[] = (["body", "mind", "work"] as const).map((key) => ({
  key,
  label: key,
  identity: key,
  floor: "floor",
  weeklyQuota: 4,
  activeDays: ALL,
  darkAlarmDays: 5,
}));

function entry(p: Partial<LogEntry> & Pick<LogEntry, "lane" | "date" | "status">): LogEntry {
  return {
    id: `${p.lane}-${p.date}-${p.status}`,
    commitmentId: `c-${p.lane}`,
    loadSpent: 2,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...p,
  } as LogEntry;
}

describe("held days", () => {
  it("holds when every active lane hit at least its floor", () => {
    const logs = [
      entry({ lane: "body", date: "2026-08-04", status: "minimum" }),
      entry({ lane: "mind", date: "2026-08-04", status: "minimum" }),
      entry({ lane: "work", date: "2026-08-04", status: "full" }),
    ];
    expect(isHeldDay(lanes, logs, "2026-08-04")).toBe(true);
  });

  it("does not hold when a lane went dark", () => {
    const logs = [
      entry({ lane: "body", date: "2026-08-04", status: "minimum" }),
      entry({ lane: "mind", date: "2026-08-04", status: "deferred" }),
      entry({ lane: "work", date: "2026-08-04", status: "full" }),
    ];
    expect(isHeldDay(lanes, logs, "2026-08-04")).toBe(false);
  });

  it("only counts days from the first log onward", () => {
    const logs = [
      entry({ lane: "body", date: "2026-08-04", status: "minimum" }),
      entry({ lane: "mind", date: "2026-08-04", status: "minimum" }),
      entry({ lane: "work", date: "2026-08-04", status: "minimum" }),
    ];
    const rate = heldDayRate(lanes, logs, "2026-08-04", 30);
    expect(rate.total).toBe(1);
    expect(rate.rate).toBe(1);
  });
});

describe("deferred damages nothing", () => {
  const logs = [
    entry({ lane: "work", date: "2026-08-04", status: "full", loadSpent: 3 }),
    entry({ lane: "body", date: "2026-08-04", status: "deferred", loadSpent: 3 }),
  ];

  it("is left out of point allocation", () => {
    const alloc = pointAllocation(logs, "2026-08-04", 30);
    expect(alloc.byLane.work).toBe(3);
    expect(alloc.byLane.body).toBe(0);
    expect(alloc.total).toBe(3);
  });

  it("casts no identity vote", () => {
    expect(laneVotes("body", logs, "2026-08-04").total).toBe(0);
    expect(laneVotes("work", logs, "2026-08-04").total).toBe(1);
  });

  it("does not count as a miss for the next day's floor pin", () => {
    expect(missedYesterday("body", logs, "2026-08-05")).toBe(false);
  });
});

describe("never miss twice", () => {
  it("pins the floor the day after a miss", () => {
    const logs = [entry({ lane: "mind", date: "2026-08-04", status: "missed", loadSpent: 0 })];
    expect(missedYesterday("mind", logs, "2026-08-05")).toBe(true);
  });

  it("does not pin when the lane was also kept that day", () => {
    const logs = [
      entry({ lane: "mind", date: "2026-08-04", status: "missed", loadSpent: 0 }),
      entry({
        id: "kept",
        lane: "mind",
        date: "2026-08-04",
        status: "minimum",
        commitmentId: "other",
      } as LogEntry),
    ];
    expect(missedYesterday("mind", logs, "2026-08-05")).toBe(false);
  });
});

describe("recovery", () => {
  it("counts coming back the next day", () => {
    const logs = [
      entry({ lane: "body", date: "2026-08-04", status: "missed", loadSpent: 0 }),
      entry({ lane: "body", date: "2026-08-05", status: "minimum" }),
      entry({ lane: "body", date: "2026-08-07", status: "missed", loadSpent: 0 }),
    ];
    const rate = recoveryRate("body", logs);
    expect(rate.total).toBe(2);
    expect(rate.held).toBe(1);
  });
});
