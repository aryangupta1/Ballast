import { baseCapacity } from "@/lib/capacity";
import { dayOfWeek, shiftKey } from "@/lib/date";
import type { Commitment, DB } from "@/lib/types";

/* ------------------------------ vague actions ----------------------------- */

const VAGUE_WORDS =
  /\b(more|better|less|harder|healthier|fitter|productive|consistent|properly|regularly|often)\b/i;
const BARE_VERBS =
  /^(study|exercise|read|work|train|write|run|meditate|learn|practice|practise|move|stretch)( (a bit|some|hard|harder))?$/i;

export interface VagueCheck {
  suggestion: string;
  example: string;
}

/** A nudge, never a block. The form still saves whatever you write. */
export function checkVague(action: string): VagueCheck | null {
  const text = action.trim();
  if (!text) return null;
  if (BARE_VERBS.test(text)) {
    return {
      suggestion: "Name the size and the object, so there is nothing to decide at the time.",
      example: `${text} the marked page for 25 minutes`,
    };
  }
  if (VAGUE_WORDS.test(text)) {
    return {
      suggestion: "A comparative leaves the size open. Put a number or an object in it.",
      example: "read 5 pages · one set of 8 · 25 minutes on the doc",
    };
  }
  if (text.split(/\s+/).length < 3) {
    return {
      suggestion: "Three words or fewer usually hides the decision you will have to make later.",
      example: "open the textbook to the marked page and read",
    };
  }
  return null;
}

/* ------------------------------- collisions ------------------------------- */

export interface DayOverage {
  date: string;
  points: number;
  capacity: number;
}

export interface AnchorClash {
  label: string;
  others: Commitment[];
}

export interface CollisionReport {
  overage: DayOverage | null;
  anchorClash: AnchorClash | null;
}

function anchorLabel(c: Commitment): string {
  if (c.anchor.type === "time") return c.anchor.time ?? "";
  if (c.anchor.type === "commitment") return `after:${c.anchor.parentId ?? ""}`;
  return (c.anchor.routineLabel ?? "").trim().toLowerCase();
}

function dueOn(c: Commitment, dow: number): boolean {
  if (c.archivedAt) return false;
  if (c.isFloor) return true;
  if (c.cadence.type === "days") return c.cadence.days.includes(dow);
  // a quota item lands on roughly perWeek days — count it on the days it is most likely to run
  return c.cadence.perWeek >= 5 || dow % 2 === 1;
}

/**
 * Show the arithmetic, not a warning: "Tuesday is now 12 points against a budget of 10.
 * Which one moves?"
 */
export function checkCollision(draft: Commitment, db: DB, today: string): CollisionReport {
  const others = db.commitments.filter((c) => c.id !== draft.id && !c.archivedAt);
  const all = [...others, draft];

  let worst: DayOverage | null = null;
  for (let i = 0; i < 7; i++) {
    const date = shiftKey(today, i);
    const dow = dayOfWeek(date);
    const lanesActive = new Set(
      db.lanes.filter((l) => l.activeDays.includes(dow)).map((l) => l.key)
    );
    const points = all
      .filter((c) => lanesActive.has(c.lane) && dueOn(c, dow))
      .reduce((sum, c) => sum + c.load, 0);
    const capacity = baseCapacity(date, db.settings);
    if (points > capacity && (!worst || points - capacity > worst.points - worst.capacity)) {
      worst = { date, points, capacity };
    }
  }

  const label = anchorLabel(draft);
  const sharing = label
    ? others.filter((c) => anchorLabel(c) === label)
    : [];
  const anchorClash =
    sharing.length >= 2
      ? { label: draft.anchor.routineLabel ?? draft.anchor.time ?? "that anchor", others: sharing }
      : null;

  return { overage: worst, anchorClash };
}
