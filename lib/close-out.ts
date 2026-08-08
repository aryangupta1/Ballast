import { baseCapacity } from "@/lib/capacity";
import { dateKey, shiftKey } from "@/lib/date";
import { decayLaws } from "@/lib/debug";
import { planDay } from "@/lib/plan";
import type { DB, LogEntry } from "@/lib/types";
import { newId } from "@/lib/types";

const LOOKBACK_DAYS = 14;

/**
 * A `missed` is only ever created by the day ending — was scheduled, wasn't done,
 * wasn't deferred. Nothing else in the app writes one, so a miss is always data
 * about the system rather than a judgement typed by the user.
 */
export function closeOutPastDays(db: DB, today = dateKey()): DB {
  const start = db.closedThrough
    ? shiftKey(db.closedThrough, 1)
    : shiftKey(today, -LOOKBACK_DAYS);
  const earliest = shiftKey(today, -LOOKBACK_DAYS);
  let cursor = start < earliest ? earliest : start;

  if (db.logs.length === 0 && !db.closedThrough) {
    // nothing has ever been logged — there is no history to close out
    return { ...db, closedThrough: shiftKey(today, -1) };
  }

  const added: LogEntry[] = [];
  const now = new Date().toISOString();

  while (cursor < today) {
    const checkIn = db.checkIns.find((c) => c.date === cursor);
    const capacity = checkIn?.capacity ?? baseCapacity(cursor, db.settings);
    const plan = planDay({
      date: cursor,
      lanes: db.lanes,
      commitments: db.commitments,
      logs: db.logs,
      capacity,
      triage: checkIn?.triage ?? false,
      ordering: db.settings.ordering,
      pullIns: db.pullIns[cursor],
      pushOuts: db.pushOuts[cursor],
    });

    for (const item of plan.items) {
      const logged = db.logs.some(
        (l) => l.commitmentId === item.commitmentId && l.date === cursor
      );
      if (logged) continue;
      added.push({
        id: newId(),
        commitmentId: item.commitmentId,
        lane: item.lane,
        date: cursor,
        status: "missed",
        loadSpent: 0,
        createdAt: now,
      });
    }
    cursor = shiftKey(cursor, 1);
  }

  if (added.length === 0) return { ...db, closedThrough: shiftKey(today, -1) };

  // The four-laws score is live, not frozen at creation: a miss pulls the weakest axis
  // down so the scorecard points at what to debug. One step per commitment per run.
  const missed = new Set(added.map((l) => l.commitmentId));
  return {
    ...db,
    logs: [...db.logs, ...added],
    commitments: db.commitments.map((c) =>
      missed.has(c.id) ? { ...c, laws: decayLaws(c.laws) } : c
    ),
    closedThrough: shiftKey(today, -1),
  };
}
