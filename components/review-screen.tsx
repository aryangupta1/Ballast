"use client";

import { useState } from "react";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Field, TextArea } from "@/components/ui/field";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { useToasts } from "@/components/ui/toast";
import { humanDate, shiftKey, shortDate, weekStartKey } from "@/lib/date";
import { percent, weeklySummary } from "@/lib/derive";
import { LANE_COLOR } from "@/lib/lanes";
import { useBallast } from "@/lib/store";
import { useTodayKey } from "@/lib/use-today";

export function ReviewScreen() {
  const db = useBallast((s) => s.db);
  const hydrated = useBallast((s) => s.hydrated);
  const saveReview = useBallast((s) => s.saveReview);
  const push = useToasts((s) => s.push);
  const today = useTodayKey();
  const [focus, setFocus] = useState("");

  if (!hydrated || !today) {
    return (
      <>
        <PageHeader title="Review" />
        <div className="mx-auto max-w-2xl px-4 py-4">
          <div className="h-32 animate-pulse rounded-card border border-rule bg-surface" />
        </div>
      </>
    );
  }

  const weekOf = weekStartKey(today);
  const summary = weeklySummary(db, today);
  const existing = db.reviews.find((r) => r.weekOf === weekOf);
  const lastWeek = db.reviews.find((r) => r.weekOf === weekStartKey(shiftKey(today, -7)));
  const lastWeekChanges = db.systemChanges.filter(
    (c) => weekStartKey(c.date) === weekStartKey(shiftKey(today, -7))
  );

  return (
    <>
      <PageHeader title="Weekly review" meta={`week of ${shortDate(weekOf)}`} />

      <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        <p className="text-15 text-dim">
          You fell to the level of your systems. Here is what they produced.
        </p>

        <Panel>
          <PanelHeader title="Quota versus actual" />
          <ul className="divide-y divide-rule">
            {summary.lanes.map(({ lane, done, quota }) => (
              <li
                key={lane.key}
                className="flex items-center gap-3 px-3 py-2.5"
                style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}
              >
                <span aria-hidden className="h-4 w-0.5 shrink-0 bg-lane" />
                <span className="flex-1 text-13 text-ink">{lane.label}</span>
                <span className="flex-1">
                  <span className="flex h-2 gap-[2px]">
                    {Array.from({ length: quota }, (_, i) => (
                      <span
                        key={i}
                        className="flex-1 rounded-[1px]"
                        style={{
                          backgroundColor: i < done ? LANE_COLOR[lane.key] : "var(--rule-strong)",
                        }}
                      />
                    ))}
                  </span>
                </span>
                <span className="data w-14 text-right text-13 text-ink">
                  {done} of {quota}
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="grid gap-4 sm:grid-cols-2">
          <Panel>
            <PanelHeader title="Held days" />
            <div className="px-4 py-4">
              <p className="data text-34 text-ink">{percent(summary.held.rate)}</p>
              <p className="mt-1 text-13 text-dim">
                {summary.held.held} of {summary.held.total} days this week.
              </p>
            </div>
          </Panel>
          <Panel>
            <PanelHeader title="Friction" />
            <div className="px-4 py-4">
              <p className="data text-34 text-ink">{summary.friction.average.toFixed(1)}</p>
              <p className="mt-1 text-13 text-dim">
                Average steps to starting. {summary.friction.reductions} reduced this week.
              </p>
            </div>
          </Panel>
        </div>

        <Panel>
          <PanelHeader title="Where the week's points went" meta={`${summary.allocation.total} pts`} />
          <div className="px-4 py-4">
            <div className="flex h-6 overflow-hidden rounded-seam border border-rule-strong">
              {db.lanes.map((lane) => {
                const pts = summary.allocation.byLane[lane.key];
                const share = summary.allocation.total ? pts / summary.allocation.total : 0;
                return share > 0 ? (
                  <div
                    key={lane.key}
                    style={{ width: `${share * 100}%`, backgroundColor: LANE_COLOR[lane.key] }}
                    title={`${lane.label} ${pts}`}
                  />
                ) : null;
              })}
              {summary.allocation.total === 0 ? (
                <div className="w-full bg-sunk" />
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
              {db.lanes.map((lane) => (
                <span key={lane.key} className="flex items-center gap-1.5">
                  <span
                    className="block h-2.5 w-2.5 rounded-[1px]"
                    style={{ backgroundColor: LANE_COLOR[lane.key] }}
                  />
                  <span className="label">{lane.label}</span>
                  <span className="data text-13">{summary.allocation.byLane[lane.key]}</span>
                </span>
              ))}
            </div>
          </div>
          <PanelStatus>
            {summary.collision
              ? `Largest collision: ${humanDate(summary.collision.date)} — ${summary.collision.text}`
              : "No collisions this week — nothing was pushed out of a day."}
          </PanelStatus>
        </Panel>

        <Panel>
          <PanelHeader title="System changes" meta={`${summary.changes.length}`} />
          {summary.changes.length === 0 ? (
            <p className="px-3 py-3 text-13 text-dim">
              Nothing was redesigned this week. If something keeps missing, the debugger is the
              lever, not more effort.
            </p>
          ) : (
            <ul className="divide-y divide-rule">
              {summary.changes.map((c) => (
                <li key={c.id} className="flex gap-3 px-3 py-2">
                  <span className="data shrink-0 text-12 text-dim">{shortDate(c.date)}</span>
                  <span className="text-13 text-ink">{c.fixApplied}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {lastWeek ? (
          <Panel>
            <PanelHeader title="Last week you said" />
            <div className="px-3 py-3">
              <p className="text-13 text-ink">{lastWeek.redesignFocus}</p>
              <p className="mt-2 text-13 text-dim">
                {lastWeekChanges.length > 0
                  ? `${lastWeekChanges.length} system change${lastWeekChanges.length === 1 ? "" : "s"} followed it.`
                  : "No system changes followed it. That is the answer to whether it stuck."}
              </p>
            </div>
          </Panel>
        ) : null}

        <Panel>
          <PanelHeader title="This week" />
          <div className="px-3 py-3">
            <Field label="What's the one thing to redesign this week?">
              {(id) => (
                <TextArea
                  id={id}
                  value={focus || existing?.redesignFocus || ""}
                  onChange={(e) => setFocus(e.target.value)}
                  placeholder="Move the study block to the morning — the evening never survives a work deadline."
                />
              )}
            </Field>
            <Button
              variant="primary"
              className="mt-3"
              onClick={() => {
                const text = (focus || existing?.redesignFocus || "").trim();
                if (!text) return;
                saveReview(weekOf, text);
                push({ text: "Saved. You will see it here next Sunday." });
              }}
            >
              Save the redesign
            </Button>
          </div>
        </Panel>
      </div>
    </>
  );
}
