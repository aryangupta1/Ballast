import { dayLabel, type DayLabel } from "@/lib/capacity";
import { dayOfWeek, daysLeftInWeek, minutesFromTime, weekStartKey } from "@/lib/date";
import type {
  Commitment,
  Lane,
  LaneKey,
  LogEntry,
  Load,
  Settings,
} from "@/lib/types";

/**
 * The planner. Pure functions only — this is the app's brain and it is unit-tested,
 * not eyeballed.
 *
 * Rules, in order:
 *  1. Anything already logged today keeps its points, whatever they are.
 *  2. Floors are always in.
 *  3. Then quota items by pace pressure (remaining ÷ days left), descending.
 *  4. Fill until capacity. The highest-priority item that does not fit is cut to its
 *     minimum version so the lane still gets touched; everything after it that does not
 *     fit goes to Not today as `deferred`, which damages no statistic.
 *  5. Never two load-3 items within five hours — the second is cut to its minimum, and
 *     the reason is stated.
 *  6. Triage (capacity ≤ 4, or called by the user): floors only.
 */

const HEAVY_WINDOW_MIN = 5 * 60;

export interface PlannedItem {
  commitmentId: string;
  lane: LaneKey;
  /** what the user reads — the minimum version when cut */
  title: string;
  action: string;
  minimumVersion: string;
  /** effective load after any cut */
  load: Load;
  fullLoad: Load;
  minimum: boolean;
  isFloor: boolean;
  durationMin: number;
  time?: string;
  /** stated whenever the planner changed something */
  reason?: string;
  pulledIn?: boolean;
  /** this item is running at its minimum, which already keeps the lane's floor */
  coversFloor?: boolean;
}

export interface DeferredItem extends PlannedItem {
  /** points over capacity if the user pulls it back in */
  overageIfPulled: number;
}

export interface DayPlan {
  date: string;
  capacity: number;
  label: DayLabel;
  items: PlannedItem[];
  notToday: DeferredItem[];
  plannedPoints: number;
  floorPoints: number;
  byLane: Record<LaneKey, PlannedItem[]>;
}

export interface PlanInput {
  date: string;
  lanes: Lane[];
  commitments: Commitment[];
  logs: LogEntry[];
  capacity: number;
  triage?: boolean;
  ordering?: Settings["ordering"];
  /** commitment ids the user forced back into the plan */
  pullIns?: string[];
  /** commitment ids the user pushed out */
  pushOuts?: string[];
}

/* ------------------------------- pace helpers ------------------------------ */

export function logFor(logs: LogEntry[], commitmentId: string, date: string) {
  return logs.find((l) => l.commitmentId === commitmentId && l.date === date);
}

function countedThisWeek(logs: LogEntry[], commitmentId: string, date: string): number {
  const week = weekStartKey(date);
  return logs.filter(
    (l) =>
      l.commitmentId === commitmentId &&
      weekStartKey(l.date) === week &&
      (l.status === "full" || l.status === "minimum")
  ).length;
}

export interface Pace {
  done: number;
  target: number;
  remaining: number;
  daysLeft: number;
  /** remaining ÷ days left — higher means more urgent */
  pressure: number;
  /** true when the quota can no longer be reached */
  impossible: boolean;
}

export function commitmentPace(
  commitment: Commitment,
  logs: LogEntry[],
  date: string
): Pace {
  const target =
    commitment.cadence.type === "quota"
      ? commitment.cadence.perWeek
      : commitment.cadence.days.length;
  const done = countedThisWeek(logs, commitment.id, date);
  const remaining = Math.max(0, target - done);
  const daysLeft = daysLeftInWeek(date);
  return {
    done,
    target,
    remaining,
    daysLeft,
    pressure: daysLeft > 0 ? remaining / daysLeft : remaining > 0 ? Infinity : 0,
    impossible: remaining > daysLeft,
  };
}

/**
 * Lane pace — how the weekly quota is tracking. Floors keep a lane alive but do not
 * satisfy its quota, so only non-floor completions count.
 */
export function lanePace(
  lane: Lane,
  commitments: Commitment[],
  logs: LogEntry[],
  date: string
): Pace {
  const week = weekStartKey(date);
  const nonFloor = new Set(
    commitments.filter((c) => c.lane === lane.key && !c.isFloor).map((c) => c.id)
  );
  const days = new Set(
    logs
      .filter(
        (l) =>
          nonFloor.has(l.commitmentId) &&
          weekStartKey(l.date) === week &&
          (l.status === "full" || l.status === "minimum")
      )
      .map((l) => l.date)
  );
  const done = days.size;
  const remaining = Math.max(0, lane.weeklyQuota - done);
  const daysLeft = daysLeftInWeek(date);
  return {
    done,
    target: lane.weeklyQuota,
    remaining,
    daysLeft,
    pressure: daysLeft > 0 ? remaining / daysLeft : remaining > 0 ? Infinity : 0,
    impossible: remaining > daysLeft,
  };
}

/** "2 of 4 · 3 days left" — never a warning colour until it is mathematically impossible. */
export function paceText(pace: Pace): string {
  return `${pace.done} of ${pace.target} · ${pace.daysLeft} day${pace.daysLeft === 1 ? "" : "s"} left`;
}

/* --------------------------------- planning -------------------------------- */

function toItem(
  c: Commitment,
  opts: { minimum?: boolean; reason?: string; load?: Load; pulledIn?: boolean } = {}
): PlannedItem {
  const minimum = opts.minimum ?? false;
  return {
    commitmentId: c.id,
    lane: c.lane,
    title: minimum ? c.minimumVersion : c.action,
    action: c.action,
    minimumVersion: c.minimumVersion,
    load: opts.load ?? (minimum ? 1 : c.load),
    fullLoad: c.load,
    minimum,
    isFloor: c.isFloor,
    durationMin: minimum ? Math.max(5, Math.round(c.durationMin / 4)) : c.durationMin,
    time: c.anchor.time,
    reason: opts.reason,
    pulledIn: opts.pulledIn,
  };
}

function isDueToday(c: Commitment, dow: number, laneActive: boolean): boolean {
  if (!laneActive) return false;
  if (c.isFloor) return true;
  if (c.cadence.type === "days") return c.cadence.days.includes(dow);
  return true;
}

interface HeavySlot {
  commitmentId: string;
  time: number | null;
  /** already done today — it cannot be cut retroactively */
  locked: boolean;
}

const HEAVY_REASON = "Second heavy session inside five hours — cut to its minimum.";

function conflicts(a: number | null, b: number | null): boolean {
  if (a === null && b === null) return true; // both unscheduled — they land in the same evening
  if (a === null || b === null) return false; // one is pinned, one is not — cannot claim proximity
  return Math.abs(a - b) < HEAVY_WINDOW_MIN;
}

const COGNITIVE: LaneKey[] = ["work", "mind"];

function displaySort(items: PlannedItem[], ordering: Settings["ordering"]): PlannedItem[] {
  const weight = (i: PlannedItem) => {
    const cognitive = COGNITIVE.includes(i.lane);
    const hard = i.load === 3;
    if (!hard) return 2;
    if (ordering === "cognitive-first") return cognitive ? 0 : 1;
    return cognitive ? 1 : 0;
  };
  return [...items].sort((a, b) => {
    const ta = minutesFromTime(a.time);
    const tb = minutesFromTime(b.time);
    if (ta !== null && tb !== null && ta !== tb) return ta - tb;
    if (ta !== null && tb === null) return -1;
    if (ta === null && tb !== null) return 1;
    return weight(a) - weight(b);
  });
}

export function planDay(input: PlanInput): DayPlan {
  const {
    date,
    lanes,
    commitments,
    logs,
    capacity,
    triage = false,
    ordering = "cognitive-first",
  } = input;

  const dow = dayOfWeek(date);
  const pullIns = new Set(input.pullIns ?? []);
  const pushOuts = new Set(input.pushOuts ?? []);
  const laneActive = new Map(lanes.map((l) => [l.key, l.activeDays.includes(dow)]));

  const due = commitments
    .filter((c) => !c.archivedAt)
    .filter((c) => isDueToday(c, dow, laneActive.get(c.lane) ?? false))
    .sort((a, b) => a.order - b.order);

  const label = dayLabel(capacity, triage);

  const items: PlannedItem[] = [];
  const deferred: { item: PlannedItem }[] = [];
  const placed = new Set<string>();
  const loggedToday = new Set<string>();
  let heavy: HeavySlot[] = [];
  let spent = 0;

  const place = (item: PlannedItem) => {
    items.push(item);
    placed.add(item.commitmentId);
    spent += item.load;
  };
  const defer = (c: Commitment, reason: string) => {
    deferred.push({ item: toItem(c, { reason }) });
    placed.add(c.id);
  };
  /**
   * A commitment running at its minimum already keeps its lane alive, so the lane's floor
   * stops being a separate line — otherwise the board shows the same ten-minute walk twice
   * and charges two points for one walk. A floor that is already done is never absorbed:
   * it happened, and completed work never disappears off the board.
   */
  const absorbFloor = (item: PlannedItem) => {
    const index = items.findIndex(
      (i) => i.isFloor && i.lane === item.lane && !loggedToday.has(i.commitmentId)
    );
    if (index < 0) return;
    spent -= items[index].load;
    items.splice(index, 1);
    item.coversFloor = true;
  };

  // 1. anything already logged today keeps its points
  for (const c of due) {
    const log = logFor(logs, c.id, date);
    if (!log) continue;
    if (log.status === "deferred") {
      defer(c, "You set this aside today.");
      continue;
    }
    const minimum = log.status === "minimum";
    loggedToday.add(c.id);
    place(toItem(c, { minimum, load: (log.loadSpent || (minimum ? 1 : c.load)) as Load }));
    if (log.status !== "minimum" && c.load === 3) {
      heavy.push({
        commitmentId: c.id,
        time: minutesFromTime(c.anchor.time),
        locked: true,
      });
    }
  }

  // 2. floors are always in, whatever the capacity
  for (const c of due) {
    if (placed.has(c.id) || !c.isFloor) continue;
    if (pushOuts.has(c.id)) {
      defer(c, "You set this aside today.");
      continue;
    }
    place(toItem(c));
  }

  const floorPoints = items
    .filter((i) => i.isFloor)
    .reduce((sum, i) => sum + i.load, 0);

  // 3. everything else, by pace pressure
  const queue = due
    .filter((c) => !placed.has(c.id))
    .map((c) => ({ c, pace: commitmentPace(c, logs, date) }))
    .sort((a, b) => {
      const aDay = a.c.cadence.type === "days" ? 1 : 0;
      const bDay = b.c.cadence.type === "days" ? 1 : 0;
      if (aDay !== bDay) return bDay - aDay; // items pinned to today lead
      if (a.pace.pressure !== b.pace.pressure) return b.pace.pressure - a.pace.pressure;
      if (a.c.load !== b.c.load) return b.c.load - a.c.load;
      return a.c.order - b.c.order;
    });

  let cutForCapacity = false;

  for (const { c, pace } of queue) {
    if (pushOuts.has(c.id)) {
      defer(c, "You set this aside today.");
      continue;
    }
    const forced = pullIns.has(c.id);

    if (!forced && label === "triage") {
      defer(c, "Triage — floors only today.");
      continue;
    }
    if (!forced && c.cadence.type === "quota" && pace.remaining === 0) {
      defer(c, "Quota already met this week.");
      continue;
    }

    const t = minutesFromTime(c.anchor.time);
    let load: Load = c.load;
    let minimum = false;
    let reason: string | undefined;

    // 5. two heavy sessions inside five hours — whichever falls later in the day is cut
    if (c.load === 3) {
      const clash = heavy.find((h) => conflicts(h.time, t));
      if (clash) {
        const clashIsLater =
          !clash.locked && clash.time !== null && t !== null && clash.time > t;
        if (clashIsLater) {
          const earlier = items.find((i) => i.commitmentId === clash.commitmentId);
          if (earlier) {
            spent -= earlier.load - 1;
            earlier.load = 1;
            earlier.minimum = true;
            earlier.title = earlier.minimumVersion;
            earlier.durationMin = Math.max(5, Math.round(earlier.durationMin / 4));
            earlier.reason = HEAVY_REASON;
            absorbFloor(earlier);
          }
          heavy = heavy.filter((h) => h.commitmentId !== clash.commitmentId);
        } else {
          load = 1;
          minimum = true;
          reason = HEAVY_REASON;
        }
      }
    }

    const remaining = capacity - spent;
    if (!forced && load > remaining) {
      if (!minimum && !cutForCapacity && remaining >= 1) {
        load = 1;
        minimum = true;
        cutForCapacity = true;
        reason = `Cut to its minimum — ${remaining} point${remaining === 1 ? "" : "s"} left in the day.`;
      } else {
        defer(
          c,
          `${c.load} point${c.load === 1 ? "" : "s"} against ${Math.max(0, remaining)} left. Not today.`
        );
        continue;
      }
    }

    const item = toItem(c, { minimum, load, reason, pulledIn: forced });
    if (minimum) absorbFloor(item);
    place(item);
    if (!minimum && c.load === 3) heavy.push({ commitmentId: c.id, time: t, locked: false });
  }

  const ordered = displaySort(items, ordering);
  const byLane = { body: [], mind: [], work: [] } as Record<LaneKey, PlannedItem[]>;
  for (const item of ordered) byLane[item.lane].push(item);

  return {
    date,
    capacity,
    label,
    items: ordered,
    notToday: deferred.map(({ item }) => ({
      ...item,
      overageIfPulled: Math.max(0, spent + item.load - capacity),
    })),
    plannedPoints: spent,
    floorPoints,
    byLane,
  };
}

/** The arithmetic, stated plainly. Never a warning, always a decision. */
export function planStatus(plan: DayPlan): string {
  const diff = plan.plannedPoints - plan.capacity;
  if (diff > 0)
    return `${plan.plannedPoints} points planned, ${plan.capacity} available. Something moves — pick it.`;
  if (diff === 0)
    return `${plan.plannedPoints} points planned, ${plan.capacity} available. Exactly full.`;
  return `${plan.plannedPoints} points planned, ${plan.capacity} available. ${-diff} point${-diff === 1 ? "" : "s"} spare.`;
}
