import { dayOfWeek, lastNDays, shiftKey, weekDates, weekStartKey } from "@/lib/date";
import { lanePace } from "@/lib/plan";
import type {
  Commitment,
  DB,
  Lane,
  LaneKey,
  LogEntry,
  SystemChange,
} from "@/lib/types";

/**
 * Everything here is derived, never stored. `deferred` is inert by construction:
 * no function in this file counts it, anywhere.
 */

const KEPT = new Set(["full", "minimum"]);

function keptOn(logs: LogEntry[], lane: LaneKey, date: string) {
  return logs.some((l) => l.lane === lane && l.date === date && KEPT.has(l.status));
}

export function activeLanes(lanes: Lane[], date: string): Lane[] {
  const dow = dayOfWeek(date);
  return lanes.filter((l) => l.activeDays.includes(dow));
}

/** A held day: every lane that was active hit at least its floor. */
export function isHeldDay(lanes: Lane[], logs: LogEntry[], date: string): boolean {
  const active = activeLanes(lanes, date);
  if (active.length === 0) return false;
  return active.every((l) => keptOn(logs, l.key, date));
}

export function firstLogDate(logs: LogEntry[]): string | null {
  const dates = logs.map((l) => l.date).sort();
  return dates[0] ?? null;
}

export interface HeldRate {
  held: number;
  total: number;
  rate: number;
}

/** The headline metric. Not streaks — the share of days where nothing went dark. */
export function heldDayRate(
  lanes: Lane[],
  logs: LogEntry[],
  today: string,
  window = 30
): HeldRate {
  const first = firstLogDate(logs);
  const days = lastNDays(window, today).filter((d) => !first || d >= first);
  const total = days.length;
  const held = days.filter((d) => isHeldDay(lanes, logs, d)).length;
  return { held, total, rate: total ? held / total : 0 };
}

export interface Votes {
  total: number;
  thisWeek: number;
}

/** Both `full` and `minimum` cast a full vote. Minimum is never lesser. */
export function laneVotes(lane: LaneKey, logs: LogEntry[], today: string): Votes {
  const week = weekStartKey(today);
  const kept = logs.filter((l) => l.lane === lane && KEPT.has(l.status));
  return {
    total: kept.length,
    thisWeek: kept.filter((l) => weekStartKey(l.date) === week).length,
  };
}

/** Where the points actually went. This is the honesty mechanism. */
export function pointAllocation(
  logs: LogEntry[],
  today: string,
  window = 30
): { byLane: Record<LaneKey, number>; total: number; days: string[] } {
  const days = new Set(lastNDays(window, today));
  const byLane: Record<LaneKey, number> = { body: 0, mind: 0, work: 0 };
  let total = 0;
  for (const l of logs) {
    if (!days.has(l.date) || !KEPT.has(l.status)) continue;
    byLane[l.lane] += l.loadSpent;
    total += l.loadSpent;
  }
  return { byLane, total, days: [...days].sort() };
}

export interface DarkLane {
  lane: LaneKey;
  days: number;
  dark: boolean;
}

/** Days since a lane last saw anything kept. Information, not guilt. */
export function darkLanes(
  lanes: Lane[],
  logs: LogEntry[],
  today: string
): DarkLane[] {
  return lanes.map((lane) => {
    const kept = logs
      .filter((l) => l.lane === lane.key && KEPT.has(l.status))
      .map((l) => l.date)
      .sort();
    const last = kept[kept.length - 1];
    if (!last) {
      const first = firstLogDate(logs);
      const days = first
        ? Math.round(
            (new Date(today).getTime() - new Date(first).getTime()) / 86400000
          )
        : 0;
      return { lane: lane.key, days, dark: days >= lane.darkAlarmDays };
    }
    const days = Math.round(
      (new Date(today).getTime() - new Date(last).getTime()) / 86400000
    );
    return { lane: lane.key, days, dark: days >= lane.darkAlarmDays };
  });
}

/** "Body has been dark for 6 days. Work took 43 of your last 50 points." */
export function darkLaneMessage(
  dark: DarkLane,
  lanes: Lane[],
  logs: LogEntry[],
  today: string
): string {
  const label = lanes.find((l) => l.key === dark.lane)?.label ?? dark.lane;
  const alloc = pointAllocation(logs, today, 14);
  const top = (Object.keys(alloc.byLane) as LaneKey[])
    .filter((k) => k !== dark.lane)
    .sort((a, b) => alloc.byLane[b] - alloc.byLane[a])[0];
  const topLabel = lanes.find((l) => l.key === top)?.label ?? top;
  const head = `${label} has been dark for ${dark.days} day${dark.days === 1 ? "" : "s"}.`;
  if (alloc.total === 0) return head;
  return `${head} ${topLabel} took ${alloc.byLane[top]} of your last ${alloc.total} points.`;
}

/** Did this lane pick up a `missed` yesterday? Then its floor pins to the top today. */
export function missedYesterday(lane: LaneKey, logs: LogEntry[], today: string): boolean {
  const yesterday = shiftKey(today, -1);
  const missed = logs.some(
    (l) => l.lane === lane && l.date === yesterday && l.status === "missed"
  );
  if (!missed) return false;
  return !keptOn(logs, lane, yesterday);
}

/** Share of active days in the window where the lane was kept alive. */
export function laneConsistency(
  lane: Lane,
  logs: LogEntry[],
  today: string,
  window = 30
): HeldRate {
  const first = firstLogDate(logs);
  const days = lastNDays(window, today).filter(
    (d) => (!first || d >= first) && lane.activeDays.includes(dayOfWeek(d))
  );
  const held = days.filter((d) => keptOn(logs, lane.key, d)).length;
  return { held, total: days.length, rate: days.length ? held / days.length : 0 };
}

/** Weeks in which the lane hit its weekly quota. */
export function quotaHitRate(
  lane: Lane,
  commitments: Commitment[],
  logs: LogEntry[],
  today: string,
  weeks = 4
): HeldRate {
  const first = firstLogDate(logs);
  let hit = 0;
  let total = 0;
  for (let i = 0; i < weeks; i++) {
    const anchor = shiftKey(today, -7 * i);
    const start = weekStartKey(anchor);
    if (first && weekDates(anchor).every((d) => d < first)) continue;
    total += 1;
    const pace = lanePace(lane, commitments, logs, weekDates(start)[6]);
    if (pace.done >= lane.weeklyQuota) hit += 1;
  }
  return { held: hit, total, rate: total ? hit / total : 0 };
}

/** After a miss, did the lane come back the next day? */
export function recoveryRate(lane: LaneKey, logs: LogEntry[]): HeldRate {
  const missedDays = [
    ...new Set(
      logs.filter((l) => l.lane === lane && l.status === "missed").map((l) => l.date)
    ),
  ].sort();
  const eligible = missedDays.filter((d) => !keptOn(logs, lane, d));
  const recovered = eligible.filter((d) => keptOn(logs, lane, shiftKey(d, 1))).length;
  return {
    held: recovered,
    total: eligible.length,
    rate: eligible.length ? recovered / eligible.length : 0,
  };
}

export interface Collision {
  date: string;
  points: number;
  lanes: LaneKey[];
  text: string;
}

/** The day the week bit hardest — most points pushed out, and by which lanes. */
export function largestCollision(
  lanes: Lane[],
  logs: LogEntry[],
  weekOf: string
): Collision | null {
  const dates = weekDates(weekOf);
  let best: Collision | null = null;
  for (const date of dates) {
    const deferredLogs = logs.filter((l) => l.date === date && l.status === "deferred");
    if (deferredLogs.length === 0) continue;
    const points = deferredLogs.reduce((s, l) => s + l.loadSpent, 0);
    if (best && points <= best.points) continue;
    const pushedLanes = [...new Set(deferredLogs.map((l) => l.lane))];
    const kept = [...new Set(logs.filter((l) => l.date === date && KEPT.has(l.status)).map((l) => l.lane))];
    const winner = kept.find((k) => !pushedLanes.includes(k));
    const label = (k: LaneKey) => lanes.find((l) => l.key === k)?.label ?? k;
    best = {
      date,
      points,
      lanes: pushedLanes,
      text: winner
        ? `${label(winner)} took the day; ${pushedLanes.map(label).join(" and ")} moved.`
        : `${pushedLanes.map(label).join(" and ")} moved out of the day.`,
    };
  }
  return best;
}

export function changesThisWeek(changes: SystemChange[], weekOf: string): SystemChange[] {
  const week = weekStartKey(weekOf);
  return changes.filter((c) => weekStartKey(c.date) === week);
}

export function averageFriction(commitments: Commitment[]): number {
  const live = commitments.filter((c) => !c.archivedAt && !c.isFloor);
  if (!live.length) return 0;
  return live.reduce((s, c) => s + c.frictionScore, 0) / live.length;
}

export interface WeeklySummary {
  weekOf: string;
  lanes: {
    lane: Lane;
    done: number;
    quota: number;
  }[];
  held: HeldRate;
  allocation: ReturnType<typeof pointAllocation>;
  changes: SystemChange[];
  friction: { average: number; reductions: number };
  collision: Collision | null;
}

export function weeklySummary(db: DB, weekOf: string): WeeklySummary {
  const dates = weekDates(weekOf);
  const last = dates[6];
  const held = (() => {
    const first = firstLogDate(db.logs);
    const days = dates.filter((d) => !first || d >= first);
    const heldDays = days.filter((d) => isHeldDay(db.lanes, db.logs, d)).length;
    return { held: heldDays, total: days.length, rate: days.length ? heldDays / days.length : 0 };
  })();
  const changes = changesThisWeek(db.systemChanges, weekOf);
  return {
    weekOf: weekStartKey(weekOf),
    lanes: db.lanes.map((lane) => ({
      lane,
      done: lanePace(lane, db.commitments, db.logs, last).done,
      quota: lane.weeklyQuota,
    })),
    held,
    allocation: pointAllocation(db.logs, last, 7),
    changes,
    friction: {
      average: averageFriction(db.commitments),
      reductions: changes.filter((c) => c.cause === "easy" || c.cause === "obvious").length,
    },
    collision: largestCollision(db.lanes, db.logs, weekOf),
  };
}

export function percent(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}
