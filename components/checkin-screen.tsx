"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BallastMeter } from "@/components/ui/ballast-meter";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { Segmented } from "@/components/ui/field";
import { baseCapacity, capacityExplain, computeCapacity, DAY_LABEL_TEXT, dayLabel } from "@/lib/capacity";
import { humanDate } from "@/lib/date";
import { LANE_COLOR } from "@/lib/lanes";
import { planDay, planStatus } from "@/lib/plan";
import { useBallast } from "@/lib/store";
import { useToday } from "@/lib/use-today";
import type { CheckIn } from "@/lib/types";

type Answers = Pick<CheckIn, "sleep" | "body" | "dayAhead">;

export function CheckInScreen() {
  const { db, ready, today, checkIn } = useToday();
  const saveCheckIn = useBallast((s) => s.saveCheckIn);
  const router = useRouter();

  const [answers, setAnswers] = useState<Partial<Answers>>(
    checkIn ? { sleep: checkIn.sleep, body: checkIn.body, dayAhead: checkIn.dayAhead } : {}
  );

  const complete = Boolean(answers.sleep && answers.body && answers.dayAhead);
  const base = ready ? baseCapacity(today, db.settings) : db.settings.baseWeekday;
  const capacity = complete ? computeCapacity(base, answers as Answers) : base;

  const plan =
    ready && complete
      ? planDay({
          date: today,
          lanes: db.lanes,
          commitments: db.commitments,
          logs: db.logs,
          capacity,
          ordering: db.settings.ordering,
        })
      : null;

  const set = <K extends keyof Answers>(key: K, value: Answers[K]) => {
    const next = { ...answers, [key]: value };
    setAnswers(next);
    if (next.sleep && next.body && next.dayAhead) {
      saveCheckIn(today, next as Answers);
    }
  };

  return (
    <div className="min-h-dvh">
      <header className="border-b border-rule px-4">
        <div className="mx-auto flex min-h-14 max-w-2xl items-center justify-between gap-3">
          <div>
            <p className="label">Morning check-in</p>
            <h1 className="display text-18 text-ink">{ready ? humanDate(today) : "Today"}</h1>
          </div>
          <Link href="/board" className="label flex min-h-11 items-center px-2 hover:text-ink sm:min-h-9">
            Skip
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6 pb-24">
        <p className="text-15 text-dim">
          Three taps. The plan bends to what today can hold; the commitments do not change.
        </p>

        <div className="space-y-4">
          <div>
            <p className="label mb-1.5">Sleep</p>
            <Segmented
              label="Sleep"
              value={(answers.sleep ?? "") as string}
              onChange={(v) => set("sleep", v as Answers["sleep"])}
              options={[
                { value: "rough", label: "Rough", hint: "−3" },
                { value: "ok", label: "Ok", hint: "0" },
                { value: "good", label: "Good", hint: "+1" },
              ]}
            />
          </div>
          <div>
            <p className="label mb-1.5">Body</p>
            <Segmented
              label="Body"
              value={(answers.body ?? "") as string}
              onChange={(v) => set("body", v as Answers["body"])}
              options={[
                { value: "sore", label: "Sore", hint: "−2" },
                { value: "normal", label: "Normal", hint: "0" },
                { value: "fresh", label: "Fresh", hint: "+1" },
              ]}
            />
          </div>
          <div>
            <p className="label mb-1.5">Day ahead</p>
            <Segmented
              label="Day ahead"
              value={(answers.dayAhead ?? "") as string}
              onChange={(v) => set("dayAhead", v as Answers["dayAhead"])}
              options={[
                { value: "crushed", label: "Packed", hint: "−3" },
                { value: "normal", label: "Normal", hint: "0" },
                { value: "open", label: "Open", hint: "+2" },
              ]}
            />
          </div>
        </div>

        {complete && plan ? (
          <>
            <Panel>
              <PanelHeader
                title="Today's capacity"
                meta={DAY_LABEL_TEXT[dayLabel(capacity)]}
              />
              <div className="px-4 py-3">
                <p className="data text-34 text-ink">
                  {base} <span className="text-dim">→</span> {capacity}
                  <span className="label ml-2">pts</span>
                </p>
                <p className="mt-1 text-13 text-dim">
                  {capacityExplain(base, answers as Answers)}
                </p>
              </div>
              <div className="border-t border-rule px-4 py-3">
                <BallastMeter
                  capacity={capacity}
                  segments={db.lanes.map((lane) => ({
                    lane: lane.key,
                    points: plan.byLane[lane.key].reduce((s, i) => s + i.load, 0),
                  }))}
                />
              </div>
              <PanelStatus>{planStatus(plan)}</PanelStatus>
            </Panel>

            <Panel>
              <PanelHeader title="The day, replanned" meta={`${plan.items.length} in`} />
              <ul className="divide-y divide-rule">
                {plan.items.map((item) => (
                  <li
                    key={item.commitmentId}
                    className="flex items-baseline gap-3 px-3 py-2"
                    style={{ ["--lane" as string]: LANE_COLOR[item.lane] } as React.CSSProperties}
                  >
                    <span aria-hidden className="h-3 w-0.5 shrink-0 self-center bg-lane" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-13 text-ink">{item.title}</p>
                      {item.reason ? (
                        <p className="text-12 text-dim">{item.reason}</p>
                      ) : null}
                    </div>
                    <span className="data shrink-0 text-12 text-dim">{item.load} pt</span>
                  </li>
                ))}
              </ul>
              {plan.notToday.length > 0 ? (
                <PanelStatus>
                  Not today: {plan.notToday.map((i) => i.action).join(" · ")}
                </PanelStatus>
              ) : (
                <PanelStatus>Everything fits.</PanelStatus>
              )}
            </Panel>
          </>
        ) : (
          <Panel>
            <PanelHeader title="Today's capacity" />
            <div className="px-4 py-6">
              <p className="data text-34 text-dim">{base} pts</p>
              <p className="mt-1 text-13 text-dim">
                Base capacity. Answer the three and it recomputes.
              </p>
            </div>
          </Panel>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-rule bg-panel/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm">
        <div className="mx-auto max-w-2xl">
          <Button
            variant="primary"
            className="w-full"
            disabled={!complete}
            onClick={() => router.push("/board")}
          >
            {complete ? "Open the board" : "Answer the three"}
          </Button>
        </div>
      </div>
    </div>
  );
}
