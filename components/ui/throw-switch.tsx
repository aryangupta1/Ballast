"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import type { LaneKey } from "@/lib/lanes";
import { LANE_COLOR } from "@/lib/lanes";

/**
 * The throw switch — completion, as a two-position physical control.
 * The most-repeated interaction in the app, so it gets the weight of a real switch:
 * engraved detents, a gripped knob, and a single spring throw.
 */

const SIZES = {
  md: { w: 56, h: 28, knob: 24, pad: 2 },
  sm: { w: 44, h: 22, knob: 18, pad: 2 },
} as const;

export function ThrowSwitch({
  checked,
  onChange,
  lane,
  size = "md",
  disabled,
  label,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  lane?: LaneKey;
  size?: keyof typeof SIZES;
  disabled?: boolean;
  /** accessible name, e.g. "Complete: gym session" */
  label: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const s = SIZES[size];
  const travel = s.w - s.knob - s.pad * 2;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      style={lane ? ({ ["--lane" as string]: LANE_COLOR[lane] } as React.CSSProperties) : undefined}
      className={cn(
        "group relative flex min-h-11 items-center rounded-seam disabled:opacity-40",
        className
      )}
    >
      <span
        style={{ width: s.w, height: s.h }}
        className={cn(
          "relative block rounded-seam border transition-colors duration-200",
          checked
            ? "border-lane lane-tint-strong"
            : "border-rule-strong bg-sunk"
        )}
      >
        {/* engraved detents */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-[5px] left-[8px] w-px bg-rule-strong opacity-70"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-[5px] right-[8px] w-px bg-rule-strong opacity-70"
        />

        <motion.span
          style={{ width: s.knob, height: s.h - s.pad * 2, top: s.pad, left: s.pad }}
          className={cn(
            "absolute rounded-[3px] shadow-lift",
            checked ? "bg-lane" : "bg-ink"
          )}
          animate={{ x: checked ? travel : 0 }}
          initial={false}
          transition={
            reduced
              ? { duration: 0 }
              : { type: "spring", stiffness: 520, damping: 30 }
          }
        >
          {/* grip */}
          <span
            aria-hidden
            className="absolute inset-y-[5px] left-1/2 w-px -translate-x-[3px] bg-panel opacity-50"
          />
          <span
            aria-hidden
            className="absolute inset-y-[5px] left-1/2 w-px translate-x-[2px] bg-panel opacity-50"
          />
        </motion.span>
      </span>
    </button>
  );
}
