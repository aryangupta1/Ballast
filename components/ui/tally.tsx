"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { LANE_COLOR, type LaneKey } from "@/lib/lanes";

/**
 * Identity votes as hand-cut 5-bar tally strokes on ruled ledger paper.
 * Not rings, not progress bars — a count of times you showed up, in the lane's hue.
 * Jitter is a fixed table, not random, so server and client draw the same marks.
 */

const JITTER = [0, 0.9, -0.7, 0.5, -1.1, 0.3, 1.0, -0.4, 0.7, -0.9, 0.2, 1.1, -0.5];

const GROUP_W = 36;
const GROUP_H = 28;

function strokeD(index: number) {
  const within = index % 5;
  const j1 = JITTER[index % JITTER.length];
  const j2 = JITTER[(index * 3 + 5) % JITTER.length];

  if (within === 4) {
    // the crossing bar
    return `M ${1 + j1} ${24 + j2 * 0.5} L ${33 + j2} ${4 + j1 * 0.5}`;
  }
  const x = 4 + within * 7.5;
  return `M ${x + j1} ${4 + j2 * 0.6} L ${x + j2 * 1.4} ${24 + j1 * 0.6}`;
}

export function Tally({
  count,
  lane,
  className,
  animate = true,
}: {
  count: number;
  lane: LaneKey;
  className?: string;
  animate?: boolean;
}) {
  const reduced = useReducedMotion();
  const groups = Math.ceil(count / 5);

  return (
    <div
      className={cn("flex flex-wrap items-center gap-x-3 gap-y-1", className)}
      style={{ ["--lane" as string]: LANE_COLOR[lane] } as React.CSSProperties}
      role="img"
      aria-label={`${count} votes`}
    >
      {Array.from({ length: groups }, (_, g) => {
        const inGroup = Math.min(5, count - g * 5);
        return (
          <svg
            key={g}
            width={GROUP_W}
            height={GROUP_H}
            viewBox={`0 0 ${GROUP_W} ${GROUP_H}`}
            fill="none"
            aria-hidden="true"
          >
            {Array.from({ length: inGroup }, (_, i) => {
              const index = g * 5 + i;
              return (
                <motion.path
                  key={index}
                  d={strokeD(index)}
                  stroke="var(--lane)"
                  strokeWidth={2}
                  strokeLinecap="round"
                  initial={animate && !reduced ? { pathLength: 0 } : false}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: reduced ? 0 : 0.18, ease: "linear" }}
                />
              );
            })}
          </svg>
        );
      })}
    </div>
  );
}

/** Ruled ledger page — a lane's votes, with the running total in the margin. */
export function TallyLedger({
  count,
  lane,
  label,
  sublabel,
  className,
}: {
  count: number;
  lane: LaneKey;
  label: string;
  sublabel?: string;
  className?: string;
}) {
  return (
    <div
      className={cn("border border-rule bg-surface rounded-card", className)}
      style={{ ["--lane" as string]: LANE_COLOR[lane] } as React.CSSProperties}
    >
      <div className="flex items-baseline justify-between border-b border-rule px-3 py-2">
        <div className="min-w-0">
          <div className="display text-18 text-ink truncate">{label}</div>
          {sublabel ? (
            <div className="text-13 text-dim truncate">{sublabel}</div>
          ) : null}
        </div>
        <div className="data text-24 text-lane shrink-0 tabular-nums">{count}</div>
      </div>
      <div className="relative px-3 py-2">
        {/* ledger margin rule */}
        <span
          aria-hidden
          className="absolute inset-y-0 left-8 w-px bg-lane opacity-25"
        />
        <Tally count={count} lane={lane} />
      </div>
    </div>
  );
}
