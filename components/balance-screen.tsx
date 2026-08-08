"use client";

import { PageHeader } from "@/components/app-shell";
import { GymHistory } from "@/components/gym-history";
import { HeatmapLegend, LaneHeatmap } from "@/components/lane-heatmap";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { TallyLedger } from "@/components/ui/tally";
import { lastNDays, shortDate } from "@/lib/date";
import {
  darkLanes,
  heldDayRate,
  laneConsistency,
  laneVotes,
  percent,
  pointAllocation,
  quotaHitRate,
  recoveryRate,
} from "@/lib/derive";
import { LANE_COLOR } from "@/lib/lanes";
import { useBallast } from "@/lib/store";
import { useTodayKey } from "@/lib/use-today";
import type { LaneKey, LogEntry } from "@/lib/types";

const KEPT = new Set(["full", "minimum"]);

/** Where the last 30 days of load actually went. Undeniable, and early. */
function Allocation({ logs, today }: { logs: LogEntry[]; today: string }) {
  const days = lastNDays(30, today);
  const perDay = days.map((date) => {
    const byLane: Record<LaneKey, number> = { body: 0, mind: 0, work: 0 };
    for (const l of logs) {
      if (l.date === date && KEPT.has(l.status)) byLane[l.lane] += l.loadSpent;
    }
    return { date, byLane, total: byLane.body + byLane.mind + byLane.work };
  });
  const max = Math.max(1, ...perDay.map((d) => d.total));

  return (
    <div>
      <div className="flex h-28 items-end gap-[2px]" role="img" aria-label="Points by lane over the last 30 days">
        {perDay.map((d) => (
          <div key={d.date} className="flex h-full flex-1 flex-col justify-end" title={`${shortDate(d.date)} — ${d.total} pts`}>
            {(["work", "mind", "body"] as LaneKey[]).map((lane) => (
              <div
                key={lane}
                style={{
                  height: `${(d.byLane[lane] / max) * 100}%`,
                  backgroundColor: LANE_COLOR[lane],
                }}
              />
            ))}
            {d.total === 0 ? <div className="h-px w-full bg-rule" /> : null}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between">
        <span className="data text-12 text-dim">{shortDate(days[0])}</span>
        <span className="data text-12 text-dim">{shortDate(days[days.length - 1])}</span>
      </div>
    </div>
  );
}

export function BalanceScreen() {
  const db = useBallast((s) => s.db);
  const hydrated = useBallast((s) => s.hydrated);
  const today = useTodayKey();

  if (!hydrated || !today) {
    return (
      <>
        <PageHeader title="Balance" />
        <div className="mx-auto max-w-[1100px] px-4 py-4">
          <div className="h-32 animate-pulse rounded-card border border-rule bg-surface" />
        </div>
      </>
    );
  }

  const held = heldDayRate(db.lanes, db.logs, today, 30);
  const alloc = pointAllocation(db.logs, today, 30);
  const dark = darkLanes(db.lanes, db.logs, today);
  const empty = db.logs.length === 0;

  return (
    <>
      <PageHeader title="Balance" meta="last 30 days" />

      <div className="mx-auto max-w-[1100px] space-y-4 px-4 py-4">
        {empty ? (
          <Panel>
            <PanelHeader title="Nothing measured yet" />
            <div className="px-4 py-8 text-center">
              <p className="mx-auto max-w-md text-13 text-dim">
                Log one thing on the board and this fills in. Every number here is yours — none
                of it is seeded.
              </p>
            </div>
          </Panel>
        ) : null}

        <Panel>
          <PanelHeader title="Held days" meta="the headline number" />
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 px-4 py-4">
            <span className="data text-48 text-ink">{percent(held.rate)}</span>
            <span className="text-13 text-dim">
              {held.held} of {held.total} days where every active lane hit at least its floor.
            </span>
          </div>
          <PanelStatus>
            Not a streak. A day held on floors alone counts exactly as much as a full one.
          </PanelStatus>
        </Panel>

        <div className="grid gap-4 sm:grid-cols-3">
          {db.lanes.map((lane) => {
            const votes = laneVotes(lane.key, db.logs, today);
            return (
              <TallyLedger
                key={lane.key}
                lane={lane.key}
                count={votes.total}
                label={lane.identity}
                sublabel={`${votes.thisWeek} this week`}
              />
            );
          })}
        </div>

        <Panel>
          <PanelHeader title="Where the points went" meta={`${alloc.total} pts`} />
          <div className="px-4 py-4">
            <Allocation logs={db.logs} today={today} />
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              {db.lanes.map((lane) => (
                <span key={lane.key} className="flex items-center gap-2">
                  <span
                    className="block h-2.5 w-2.5 rounded-[1px]"
                    style={{ backgroundColor: LANE_COLOR[lane.key] }}
                  />
                  <span className="label">{lane.label}</span>
                  <span className="data text-13 text-ink">{alloc.byLane[lane.key]}</span>
                  <span className="data text-12 text-dim">
                    {alloc.total ? percent(alloc.byLane[lane.key] / alloc.total) : "0%"}
                  </span>
                </span>
              ))}
            </div>
          </div>
          <PanelStatus>
            This is the honesty mechanism. If one lane quietly ate the month, it shows here first.
          </PanelStatus>
        </Panel>

        <Panel>
          <PanelHeader title="Kept days" meta="last 12 weeks" />
          <div className="space-y-5 px-4 py-4">
            {db.lanes.map((lane) => (
              <LaneHeatmap key={lane.key} lane={lane} logs={db.logs} today={today} />
            ))}
            <HeatmapLegend />
          </div>
          <PanelStatus>
            A minimum sits at nearly the weight of a full day, because it counts the same.
          </PanelStatus>
        </Panel>

        <GymHistory />

        <Panel>
          <PanelHeader title="Per lane" />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead>
                <tr className="border-b border-rule">
                  {["Lane", "Consistency", "Quota hit", "Recovery", "Last kept"].map((h, i) => (
                    <th
                      key={h}
                      className={`label px-3 py-2 ${i === 0 ? "text-left" : "text-right"}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {db.lanes.map((lane) => {
                  const consistency = laneConsistency(lane, db.logs, today, 30);
                  const quota = quotaHitRate(lane, db.commitments, db.logs, today, 4);
                  const recovery = recoveryRate(lane.key, db.logs);
                  const d = dark.find((x) => x.lane === lane.key)!;
                  return (
                    <tr key={lane.key} className="border-b border-rule last:border-b-0">
                      <td className="px-3 py-2">
                        <span
                          className="flex items-center gap-2"
                          style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}
                        >
                          <span aria-hidden className="h-3 w-0.5 bg-lane" />
                          <span className="text-13 text-ink">{lane.label}</span>
                        </span>
                      </td>
                      <td className="data px-3 py-2 text-right text-13 text-ink">
                        {percent(consistency.rate)}
                        <span className="text-dim"> ({consistency.held}/{consistency.total})</span>
                      </td>
                      <td className="data px-3 py-2 text-right text-13 text-ink">
                        {quota.total ? `${quota.held}/${quota.total} weeks` : "—"}
                      </td>
                      <td className="data px-3 py-2 text-right text-13 text-ink">
                        {recovery.total ? percent(recovery.rate) : "—"}
                      </td>
                      <td className="data px-3 py-2 text-right text-13 text-ink">
                        {db.logs.length === 0
                          ? "—"
                          : d.days === 0
                            ? "today"
                            : `${d.days}d ago`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <PanelStatus>
            Recovery is the one that matters most: how often you came back the next day.
          </PanelStatus>
        </Panel>
      </div>
    </>
  );
}
