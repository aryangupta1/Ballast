import { describe, expect, it } from "vitest";
import {
  dateKey,
  dayOfWeek,
  daysLeftInWeek,
  formatDuration,
  fromKey,
  humanDate,
  isWeekend,
  lastNDays,
  minutesFromTime,
  shiftKey,
  shortDate,
  weekDates,
  weekStartKey,
} from "@/lib/date";

describe("keys", () => {
  it("round-trips a local date without drifting through UTC", () => {
    const d = new Date(2026, 7, 4, 23, 45); // 4 Aug 2026, late evening local
    expect(dateKey(d)).toBe("2026-08-04");
    expect(dateKey(fromKey("2026-08-04"))).toBe("2026-08-04");
  });

  it("reads midnight local, so the day never shifts under a timezone", () => {
    const d = fromKey("2026-08-04");
    expect(d.getHours()).toBe(0);
    expect(d.getDate()).toBe(4);
  });

  it("shifts across a month boundary", () => {
    expect(shiftKey("2026-08-31", 1)).toBe("2026-09-01");
    expect(shiftKey("2026-09-01", -1)).toBe("2026-08-31");
  });

  it("shifts across a year boundary", () => {
    expect(shiftKey("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("handles a leap day", () => {
    expect(shiftKey("2028-02-28", 1)).toBe("2028-02-29");
    expect(shiftKey("2028-02-29", 1)).toBe("2028-03-01");
  });
});

describe("weeks", () => {
  it("starts the week on Sunday", () => {
    expect(dayOfWeek("2026-08-04")).toBe(2); // Tuesday
    expect(weekStartKey("2026-08-04")).toBe("2026-08-02"); // the Sunday before
    expect(weekStartKey("2026-08-02")).toBe("2026-08-02");
  });

  it("counts the days left including today", () => {
    expect(daysLeftInWeek("2026-08-04")).toBe(5); // Tue → Sat
    expect(daysLeftInWeek("2026-08-08")).toBe(1); // Saturday
  });

  it("lists seven dates from the Sunday", () => {
    const dates = weekDates("2026-08-04");
    expect(dates).toHaveLength(7);
    expect(dates[0]).toBe("2026-08-02");
    expect(dates[6]).toBe("2026-08-08");
  });

  it("knows the weekend", () => {
    expect(isWeekend("2026-08-08")).toBe(true); // Saturday
    expect(isWeekend("2026-08-09")).toBe(true); // Sunday
    expect(isWeekend("2026-08-04")).toBe(false);
  });
});

describe("windows", () => {
  it("returns n days ending today, oldest first", () => {
    const days = lastNDays(3, "2026-08-04");
    expect(days).toEqual(["2026-08-02", "2026-08-03", "2026-08-04"]);
  });
});

describe("formatting", () => {
  it("writes the date the way the rest of the copy does", () => {
    expect(humanDate("2026-08-06")).toBe("Thursday 6 August");
    expect(shortDate("2026-08-06")).toBe("Thu 6 Aug");
  });

  it("parses a time to minutes", () => {
    expect(minutesFromTime("09:30")).toBe(570);
    expect(minutesFromTime("00:00")).toBe(0);
    expect(minutesFromTime(undefined)).toBeNull();
    expect(minutesFromTime("nonsense")).toBeNull();
  });

  it("formats a session clock", () => {
    expect(formatDuration(0)).toBe("00:00");
    expect(formatDuration(65)).toBe("01:05");
    expect(formatDuration(3661)).toBe("1:01:01");
  });
});
