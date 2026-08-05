import { isWeekend } from "@/lib/date";
import type { CheckIn, Settings } from "@/lib/types";

/**
 * Capacity: how many load points today can actually hold.
 * Pure, so it can be tested rather than eyeballed.
 */

export const SLEEP_MOD = { rough: -3, ok: 0, good: 1 } as const;
export const BODY_MOD = { sore: -2, normal: 0, fresh: 1 } as const;
export const DAY_MOD = { crushed: -3, normal: 0, open: 2 } as const;

export const CAPACITY_MIN = 3;
export const CAPACITY_MAX = 14;
/** One tap for the days that fall apart. */
export const TRIAGE_CAPACITY = 3;

export type CheckInAnswers = Pick<CheckIn, "sleep" | "body" | "dayAhead">;
export type DayLabel = "triage" | "low" | "standard";

export function baseCapacity(dateKey: string, settings: Settings): number {
  return isWeekend(dateKey) ? settings.baseWeekend : settings.baseWeekday;
}

export function computeCapacity(base: number, answers: CheckInAnswers): number {
  const raw =
    base +
    SLEEP_MOD[answers.sleep] +
    BODY_MOD[answers.body] +
    DAY_MOD[answers.dayAhead];
  return Math.min(CAPACITY_MAX, Math.max(CAPACITY_MIN, raw));
}

/**
 * 5 is the boundary: a low-capacity day, not a triage day (§10). Triage is 4 and under,
 * or whenever the user calls it themselves.
 */
export function dayLabel(capacity: number, triage = false): DayLabel {
  if (triage || capacity <= 4) return "triage";
  if (capacity === 5) return "low";
  return "standard";
}

export const DAY_LABEL_TEXT: Record<DayLabel, string> = {
  triage: "Triage",
  low: "Low capacity",
  standard: "Standard",
};

/** "10 base → 5 today. Slept rough, sore." */
export function capacityExplain(base: number, answers: CheckInAnswers): string {
  const capacity = computeCapacity(base, answers);
  const notes: string[] = [];
  if (answers.sleep === "rough") notes.push("slept rough");
  if (answers.sleep === "good") notes.push("slept well");
  if (answers.body === "sore") notes.push("sore");
  if (answers.body === "fresh") notes.push("fresh");
  if (answers.dayAhead === "crushed") notes.push("day is packed");
  if (answers.dayAhead === "open") notes.push("day is open");
  const head =
    capacity === base ? `${base} base, ${capacity} today.` : `${base} base → ${capacity} today.`;
  if (!notes.length) return head;
  const tail = notes.join(", ");
  return `${head} ${tail.charAt(0).toUpperCase() + tail.slice(1)}.`;
}
