"use client";

import { dayOfWeek, shiftKey, shortDate, weekStartKey } from "@/lib/date";
import { LANE_COLOR } from "@/lib/lanes";
import type { Lane, LogEntry } from "@/lib/types";

type Cell = "full" | "minimum" | "missed" | "empty" | "inactive" | "future";

const CELL = 11;
const GAP = 2;

function cellState(
  lane: Lane,
  logs: LogEntry[],
  date: string,
  today: string
): Cell {
  if (date > today) return "future";
  if (!lane.activeDays.includes(dayOfWeek(date))) return "inactive";
  const onDay = logs.filter((l) => l.lane === lane.key && l.date === date);
  if (onDay.some((l) => l.status === "full")) return "full";
  if (onDay.some((l) => l.status === "minimum")) return "minimum";
  if (onDay.some((l) => l.status === "missed")) return "missed";
  return "empty";
}

function style(state: Cell): React.CSSProperties {
  switch (state) {
    case "full":
      return { backgroundColor: "var(--lane)" };
    case "minimum":
      return { backgroundColor: "color-mix(in oklab, var(--lane) 45%, var(--surface))" };
    case "missed":
      return {
        backgroundColor: "transparent",
        boxShadow: "inset 0 0 0 1px var(--rule-strong)",
      };
    case "inactive":
      return { backgroundColor: "var(--panel)" };
    case "future":
      return { backgroundColor: "transparent" };
    default:
      return { backgroundColor: "var(--sunk)" };
  }
}

/**
 * A lane's last twelve weeks. Columns are weeks, rows run Sunday to Saturday.
 * A minimum reads at nearly the weight of a full day, because it counts the same.
 */
export function LaneHeatmap({
  lane,
  logs,
  today,
  weeks = 12,
}: {
  lane: Lane;
  logs: LogEntry[];
  today: string;
  weeks?: number;
}) {
  const firstWeek = weekStartKey(shiftKey(today, -7 * (weeks - 1)));
  const columns = Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = shiftKey(firstWeek, w * 7 + d);
      return { date, state: cellState(lane, logs, date, today) };
    })
  );

  const kept = columns
    .flat()
    .filter((c) => c.state === "full" || c.state === "minimum").length;

  return (
    <div style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-0.5 bg-lane" />
          <span className="text-13 text-ink">{lane.label}</span>
        </span>
        <span className="data text-12 text-dim">{kept} kept</span>
      </div>

      <div
        className="flex overflow-x-auto"
        style={{ gap: GAP }}
        role="img"
        aria-label={`${lane.label}: ${kept} days kept in the last ${weeks} weeks`}
      >
        {columns.map((week, w) => (
          <div key={w} className="flex shrink-0 flex-col" style={{ gap: GAP }}>
            {week.map((cell) => (
              <span
                key={cell.date}
                title={`${shortDate(cell.date)} — ${cell.state}`}
                className="block rounded-[1px]"
                style={{ width: CELL, height: CELL, ...style(cell.state) }}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="mt-1 flex justify-between">
        <span className="data text-12 text-dim">{shortDate(firstWeek)}</span>
        <span className="data text-12 text-dim">{shortDate(today)}</span>
      </div>
    </div>
  );
}

export function HeatmapLegend() {
  const items: [Cell, string][] = [
    ["full", "Full"],
    ["minimum", "Minimum"],
    ["missed", "Missed"],
    ["empty", "Nothing"],
    ["inactive", "Lane off"],
  ];
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {items.map(([state, label]) => (
        <span key={state} className="flex items-center gap-1.5">
          <span
            className="block rounded-[1px]"
            style={{ width: 9, height: 9, ...style(state) }}
          />
          <span className="label">{label}</span>
        </span>
      ))}
    </div>
  );
}
