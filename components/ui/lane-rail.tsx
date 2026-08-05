"use client";

import { cn } from "@/lib/utils";
import { LANE_COLOR, type LaneKey, type Load } from "@/lib/lanes";
import { LoadPips } from "@/components/ui/panel";
import { IconFloor } from "@/components/icons";

/**
 * A lane rail: one of the three parallel tracks, with its floor line drawn under it.
 *
 * Height above the floor line encodes size — a full item stands tall, a minimum item
 * sits low on the line. Fill encodes done. So a day where every lane only touches its
 * floor line still draws as a complete, intentional day: three lanes, all supported.
 * Deferred items live in the gutter under the line — placed there, not discarded.
 */

export type ItemStatus = "planned" | "full" | "minimum" | "deferred" | "missed";

export interface RailItem {
  id: string;
  title: string;
  load: Load;
  status: ItemStatus;
  time?: string;
  isFloor?: boolean;
  /** stated reason, e.g. "downgraded — 2 points left" */
  note?: string;
}

const GUTTER = 34; // px below the floor line
const FULL_H = 56;
const HELD_H = 24;

function RailCard({ item, held }: { item: RailItem; held: boolean }) {
  const done = item.status === "full" || item.status === "minimum";
  return (
    <div
      className={cn(
        "relative flex shrink-0 flex-col justify-between rounded-seam border py-1 pl-2.5",
        held ? "min-w-[150px] max-w-[280px] pr-9" : "min-w-[150px] max-w-[220px] pr-2",
        done
          ? "lane-tint-strong border-lane/50"
          : item.status === "missed"
            ? "border-dashed border-rule-strong bg-surface"
            : "lane-tint-weak border-rule"
      )}
      style={{ height: held ? HELD_H : FULL_H }}
    >
      <span
        aria-hidden
        className={cn("absolute inset-y-0 left-0 w-0.5", done ? "bg-lane" : "bg-lane/40")}
      />
      <div className="flex items-center gap-1.5 overflow-hidden">
        {item.isFloor && <IconFloor size={12} className="shrink-0 text-lane" />}
        <span
          className={cn(
            "truncate text-13",
            item.status === "missed" ? "text-dim" : "text-ink"
          )}
        >
          {item.title}
        </span>
      </div>
      {!held && (
        <div className="flex items-end justify-between gap-2">
          <span className="data text-12 text-dim">{item.time ?? "—"}</span>
          <LoadPips load={item.load} />
        </div>
      )}
      {held && (
        <span className="absolute right-2 top-1/2 -translate-y-1/2">
          <LoadPips load={item.load} />
        </span>
      )}
    </div>
  );
}

export function LaneRail({
  lane,
  label,
  identity,
  floor,
  pace,
  items,
  className,
}: {
  lane: LaneKey;
  label: string;
  identity: string;
  floor: string;
  /** plain sentence, e.g. "2 of 4 · 3 days left" */
  pace: string;
  items: RailItem[];
  className?: string;
}) {
  const above = items.filter((i) => i.status !== "deferred");
  const below = items.filter((i) => i.status === "deferred");

  return (
    <section
      className={cn("border-b border-rule last:border-b-0", className)}
      style={{ ["--lane" as string]: LANE_COLOR[lane] } as React.CSSProperties}
    >
      <header className="flex items-baseline justify-between gap-4 px-3 pt-3 pb-2">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <span aria-hidden className="h-3 w-0.5 shrink-0 self-center bg-lane" />
          <h3 className="display text-18 text-ink">{label}</h3>
          <p className="truncate text-13 text-dim">{identity}</p>
        </div>
        <p className="data shrink-0 text-12 text-dim">{pace}</p>
      </header>

      <div className="relative overflow-x-auto px-3" style={{ paddingBottom: GUTTER }}>
        {/* items standing on the floor line */}
        <div className="flex items-end gap-2 pb-2">
          {above.length === 0 ? (
            <p className="pb-2 text-13 text-dim">Nothing above the floor today.</p>
          ) : (
            above.map((item) => (
              <RailCard
                key={item.id}
                item={item}
                held={item.status === "minimum" || item.isFloor === true}
              />
            ))
          )}
        </div>

        {/* stated reasons — a downgrade is always explained */}
        {above
          .filter((i) => i.note)
          .map((i) => (
            <p key={`${i.id}-note`} className="pb-2 text-12 text-dim">
              {i.note}
            </p>
          ))}

        {/* the floor line */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0"
          style={{ bottom: GUTTER }}
        >
          <span className="block h-px w-full bg-lane opacity-70" />
          <span className="absolute left-3 -top-1 block h-2 w-px bg-lane opacity-70" />
          <span className="absolute right-3 -top-1 block h-2 w-px bg-lane opacity-70" />
        </div>

        {/* gutter: the floor sentence and anything placed in Not today */}
        <div
          className="absolute inset-x-3 flex items-center gap-3 overflow-hidden"
          style={{ bottom: 0, height: GUTTER }}
        >
          <span className="label shrink-0">Floor</span>
          <p className="truncate text-13 text-dim">{floor}</p>
          {below.length > 0 && (
            <span className="data ml-auto shrink-0 text-12 text-dim">
              {below.length} not today
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

/** Explicitly what the planner set aside. A decision, with a way back in. */
export function NotToday({
  items,
  onPullBack,
  className,
}: {
  items: (RailItem & { lane: LaneKey; overageIfPulled: number })[];
  onPullBack?: (id: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("divide-y divide-rule", className)}>
      {items.length === 0 ? (
        <p className="px-3 py-3 text-13 text-dim">
          Everything planned fits today. Nothing set aside.
        </p>
      ) : (
        items.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-3 px-3 py-2"
            style={{ ["--lane" as string]: LANE_COLOR[item.lane] } as React.CSSProperties}
          >
            <span aria-hidden className="h-6 w-0.5 shrink-0 bg-lane opacity-50" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-13 text-dim">{item.title}</p>
              <p className="data text-12 text-dim">
                {item.load} pt · pulling it back puts you {item.overageIfPulled} over
              </p>
            </div>
            <button
              type="button"
              onClick={() => onPullBack?.(item.id)}
              className="flex min-h-11 shrink-0 items-center rounded-seam border border-rule-strong bg-surface px-2 text-12 text-ink hover:bg-panel sm:min-h-9"
            >
              Pull it back in
            </button>
          </div>
        ))
      )}
    </div>
  );
}
