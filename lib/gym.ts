import type { DB, GymSet } from "@/lib/types";

/**
 * Progressive overload needs the numbers to come back. Sets are logged against a session,
 * and everything here reads them back out — pure, so it is testable and cheap to call.
 */

/** Epley. A single rep is just the weight; more reps discount it. */
export function estimateOneRepMax(weight: number, reps: number): number {
  if (!weight || reps <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

export interface SessionSets {
  date: string;
  sets: GymSet[];
  /** the set with the highest estimated one-rep max */
  topSet: GymSet;
  /** reps × weight across the session */
  volume: number;
}

export interface ExerciseSummary {
  exercise: string;
  sessions: number;
  lastDate: string;
  best: { weight: number; reps: number; date: string; oneRepMax: number };
  latest: { weight: number; reps: number; oneRepMax: number };
  /** top-set estimated 1RM per session, oldest first */
  trend: number[];
}

function dateOf(db: DB): Map<string, string> {
  return new Map(db.logs.map((l) => [l.id, l.date]));
}

/** Every session this exercise appears in, newest first. */
export function exerciseSessions(db: DB, exercise: string): SessionSets[] {
  const dates = dateOf(db);
  const key = exercise.trim().toLowerCase();
  const byDate = new Map<string, GymSet[]>();

  for (const set of db.gymSets) {
    if (set.exercise.trim().toLowerCase() !== key) continue;
    const date = dates.get(set.logId);
    if (!date) continue;
    byDate.set(date, [...(byDate.get(date) ?? []), set]);
  }

  return [...byDate.entries()]
    .map(([date, sets]) => {
      const ordered = [...sets].sort((a, b) => a.setIndex - b.setIndex);
      const topSet = ordered.reduce((best, s) =>
        estimateOneRepMax(s.weight ?? 0, s.reps) > estimateOneRepMax(best.weight ?? 0, best.reps)
          ? s
          : best
      );
      return {
        date,
        sets: ordered,
        topSet,
        volume: ordered.reduce((sum, s) => sum + s.reps * (s.weight ?? 0), 0),
      };
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function exerciseSummary(db: DB, exercise: string): ExerciseSummary | null {
  const sessions = exerciseSessions(db, exercise);
  if (sessions.length === 0) return null;

  const oldestFirst = [...sessions].reverse();
  let best = { weight: 0, reps: 0, date: "", oneRepMax: 0 };
  for (const s of oldestFirst) {
    const orm = estimateOneRepMax(s.topSet.weight ?? 0, s.topSet.reps);
    if (orm > best.oneRepMax) {
      best = {
        weight: s.topSet.weight ?? 0,
        reps: s.topSet.reps,
        date: s.date,
        oneRepMax: orm,
      };
    }
  }

  const latestTop = sessions[0].topSet;
  return {
    exercise: sessions[0].sets[0].exercise,
    sessions: sessions.length,
    lastDate: sessions[0].date,
    best,
    latest: {
      weight: latestTop.weight ?? 0,
      reps: latestTop.reps,
      oneRepMax: estimateOneRepMax(latestTop.weight ?? 0, latestTop.reps),
    },
    trend: oldestFirst.map((s) => estimateOneRepMax(s.topSet.weight ?? 0, s.topSet.reps)),
  };
}

/** Every exercise ever logged, most recently trained first. */
export function allExercises(db: DB): ExerciseSummary[] {
  const names = new Map<string, string>();
  for (const set of db.gymSets) {
    const key = set.exercise.trim().toLowerCase();
    if (key && !names.has(key)) names.set(key, set.exercise.trim());
  }
  return [...names.values()]
    .map((name) => exerciseSummary(db, name))
    .filter((s): s is ExerciseSummary => s !== null)
    .sort((a, b) => (a.lastDate < b.lastDate ? 1 : -1));
}

/** Would this set be a new best? Used to mark a PR the moment it is logged. */
export function beatsBest(
  db: DB,
  exercise: string,
  weight: number,
  reps: number
): boolean {
  const summary = exerciseSummary(db, exercise);
  if (!summary) return weight > 0 && reps > 0;
  return estimateOneRepMax(weight, reps) > summary.best.oneRepMax;
}
