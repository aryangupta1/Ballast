"use client";

import { useState } from "react";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { LANE_COLOR } from "@/lib/lanes";
import type { DayPlan } from "@/lib/plan";
import type { Commitment, Lane } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Tonight's setup — every prep step for tomorrow, in one list. Setting the trap. */
export function TonightSetup({
  plan,
  commitments,
  lanes,
}: {
  plan: DayPlan;
  commitments: Commitment[];
  lanes: Lane[];
}) {
  const [done, setDone] = useState<Record<string, boolean>>({});

  const groups = lanes
    .map((lane) => {
      const steps = plan.items
        .filter((i) => i.lane === lane.key)
        .flatMap((i) => {
          const c = commitments.find((x) => x.id === i.commitmentId);
          return (c?.prepSteps ?? []).map((step, index) => ({
            key: `${i.commitmentId}-${index}`,
            step,
            forItem: i.title,
          }));
        });
      return { lane, steps };
    })
    .filter((g) => g.steps.length > 0);

  const total = groups.reduce((n, g) => n + g.steps.length, 0);
  const ticked = Object.values(done).filter(Boolean).length;

  return (
    <Panel>
      <PanelHeader title="Tonight's setup" meta={`${ticked}/${total}`} />
      {total === 0 ? (
        <p className="px-3 py-3 text-13 text-dim">
          No prep steps on tomorrow&apos;s commitments yet. A prep step is the physical thing
          that makes starting automatic.
        </p>
      ) : (
        <ul className="divide-y divide-rule">
          {groups.map(({ lane, steps }) =>
            steps.map((s) => (
              <li
                key={s.key}
                style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}
              >
                <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2">
                  <input
                    type="checkbox"
                    checked={Boolean(done[s.key])}
                    onChange={(e) => setDone((d) => ({ ...d, [s.key]: e.target.checked }))}
                    className="size-4 shrink-0 accent-[var(--lane)]"
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block truncate text-13",
                        done[s.key] ? "text-dim line-through" : "text-ink"
                      )}
                    >
                      {s.step}
                    </span>
                    <span className="block truncate text-12 text-dim">{s.forItem}</span>
                  </span>
                </label>
              </li>
            ))
          )}
        </ul>
      )}
      <PanelStatus>
        Set the trap tonight and tomorrow needs no decisions.
      </PanelStatus>
    </Panel>
  );
}
