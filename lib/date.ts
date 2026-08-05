import { addDays, format, parse, startOfWeek } from "date-fns";

/** All dates in the app are local YYYY-MM-DD strings. */
export function dateKey(d: Date = new Date()): string {
  return format(d, "yyyy-MM-dd");
}

export function fromKey(key: string): Date {
  return parse(key, "yyyy-MM-dd", new Date());
}

export function shiftKey(key: string, days: number): string {
  return dateKey(addDays(fromKey(key), days));
}

/** 0 = Sunday */
export function dayOfWeek(key: string): number {
  return fromKey(key).getDay();
}

export function isWeekend(key: string): boolean {
  const d = dayOfWeek(key);
  return d === 0 || d === 6;
}

export function weekStartKey(key: string): string {
  return dateKey(startOfWeek(fromKey(key), { weekStartsOn: 0 }));
}

export function weekDates(key: string): string[] {
  const start = weekStartKey(key);
  return Array.from({ length: 7 }, (_, i) => shiftKey(start, i));
}

/** Days remaining in the week, including today. */
export function daysLeftInWeek(key: string): number {
  return 7 - dayOfWeek(key);
}

/** The n days ending at `key`, oldest first. */
export function lastNDays(n: number, key: string): string[] {
  return Array.from({ length: n }, (_, i) => shiftKey(key, i - (n - 1)));
}

export function humanDate(key: string): string {
  return format(fromKey(key), "EEEE d MMMM");
}

export function shortDate(key: string): string {
  return format(fromKey(key), "EEE d MMM");
}

export function minutesFromTime(time?: string): number | null {
  if (!time) return null;
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}
