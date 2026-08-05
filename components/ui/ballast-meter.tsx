"use client";

import { cn } from "@/lib/utils";
import { LANES, LANE_COLOR, type LaneKey } from "@/lib/lanes";

/**
 * The ballast meter — planned load against today's capacity.
 * The capacity line is a hard notch. Load past it is not "progress", it is overrun,
 * and the arithmetic is spelled out underneath.
 */

export interface MeterSegment {
  lane: LaneKey;
  points: number;
}

export function BallastMeter({
  segments,
  capacity,
  className,
  compact = false,
  hideHeader = false,
}: {
  segments: MeterSegment[];
  capacity: number;
  className?: string;
  compact?: boolean;
  /** the surrounding panel already carries the title */
  hideHeader?: boolean;
}) {
  const planned = segments.reduce((sum, s) => sum + s.points, 0);
  const over = Math.max(0, planned - capacity);
  const scale = Math.max(capacity, planned) || 1;
  const pct = (n: number) => `${(n / scale) * 100}%`;

  // running offset so the hatch overlay can start exactly at the capacity line
  const trackHeight = compact ? 20 : 36;

  return (
    <div className={cn("w-full", className)}>
      {!compact && !hideHeader && (
        <div className="mb-2 flex items-end justify-between gap-4">
          <span className="label">Load today</span>
          <span
            className={cn("data text-18", over > 0 ? "text-over" : "text-ink")}
          >
            {planned}
            <span className="text-dim"> / {capacity}</span>
            <span className="label ml-1.5">pts</span>
          </span>
        </div>
      )}

      <div
        className="relative"
        style={{ paddingTop: 6, paddingBottom: 6 }}
        role="img"
        aria-label={`${planned} points planned against a capacity of ${capacity}`}
      >
        <div
          className="relative w-full overflow-hidden rounded-seam border border-rule-strong bg-sunk"
          style={{ height: trackHeight }}
        >
          {/* ledger ticks — one per point */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {Array.from({ length: Math.max(0, Math.ceil(scale) - 1) }, (_, i) => (
              <span
                key={i}
                className="absolute top-0 bottom-0 w-px bg-rule opacity-60"
                style={{ left: pct(i + 1) }}
              />
            ))}
          </div>

          {/* lane segments */}
          <div className="absolute inset-0 flex">
            {segments
              .filter((s) => s.points > 0)
              .map((s, i) => (
                <div
                  key={`${s.lane}-${i}`}
                  className="h-full border-r border-panel/70 transition-[width] duration-[260ms] ease-throw"
                  style={{
                    width: pct(s.points),
                    backgroundColor: `color-mix(in oklab, ${LANE_COLOR[s.lane]} 62%, var(--surface))`,
                  }}
                />
              ))}
          </div>

          {/* overrun */}
          {over > 0 && (
            <div
              className="hatch-over absolute top-0 bottom-0 transition-[left,width] duration-[260ms] ease-throw"
              style={{ left: pct(capacity), width: pct(over) }}
            />
          )}
        </div>

        {/* the capacity notch — hard line, extends past the track on both sides */}
        <div
          aria-hidden
          className="absolute top-0 bottom-0 w-0.5 transition-[left] duration-[260ms] ease-throw"
          style={{
            left: `calc(${pct(capacity)} - 1px)`,
            background: over > 0 ? "var(--over)" : "var(--ink)",
          }}
        />
      </div>

      {!compact && (
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
          {LANES.map((lane) => {
            const pts = segments
              .filter((s) => s.lane === lane.key)
              .reduce((sum, s) => sum + s.points, 0);
            return (
              <span key={lane.key} className="flex items-center gap-1.5">
                <span
                  className="block h-2.5 w-2.5 rounded-[1px]"
                  style={{ backgroundColor: LANE_COLOR[lane.key] }}
                />
                <span className="label">{lane.label}</span>
                <span className="data text-13">{pts}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** The arithmetic, stated plainly. Never a warning, always a decision. */
export function meterStatus(planned: number, capacity: number) {
  const diff = planned - capacity;
  if (diff > 0)
    return `${planned} points planned, ${capacity} available. Something moves — pick it.`;
  if (diff === 0) return `${planned} points planned, ${capacity} available. Exactly full.`;
  return `${planned} points planned, ${capacity} available. ${-diff} point${-diff === 1 ? "" : "s"} spare.`;
}
