"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { baseCapacity, DAY_LABEL_TEXT } from "@/lib/capacity";
import { dateKey, fromKey, humanDate, shiftKey, weekStartKey } from "@/lib/date";
import { darkLaneMessage, darkLanes, isHeldDay, laneVotes, missedYesterday } from "@/lib/derive";
import { lanePace, planDay, planStatus } from "@/lib/plan";
import { useBallast } from "@/lib/store";
import { useToday } from "@/lib/use-today";
import type { DB, Lane } from "@/lib/types";

import { PageHeader } from "@/components/app-shell";
import { BoardLane } from "@/components/board/board-lane";
import { TonightSetup } from "@/components/board/tonight-setup";
import { DebugSheet } from "@/components/debug-sheet";
import { IconTriage } from "@/components/icons";
import { BallastMeter } from "@/components/ui/ballast-meter";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { Sheet } from "@/components/ui/sheet";
import { LANE_COLOR } from "@/lib/lanes";
import { useToasts } from "@/components/ui/toast";

/**
 * A quota is only "out of reach" if there was a week in which to reach it. A lane written
 * partway through the week never had the chance, so the offer to reduce it is noise on the
 * first day rather than information.
 */
function lanePaceForDisplay(lane: Lane, db: DB, today: string) {
  const pace = lanePace(lane, db.commitments, db.logs, today);
  const week = weekStartKey(today);
  const live = db.commitments.filter((c) => c.lane === lane.key && !c.archivedAt);
  const allNew =
    live.length > 0 && live.every((c) => dateKey(new Date(c.createdAt)) >= week);
  return allNew ? { ...pace, impossible: false } : pace;
}

const SHORTCUTS: [string, string][] = [
  ["J / K", "Move down and up the board"],
  ["Space", "Complete the selected item"],
  ["M", "Log the minimum version"],
  ["D", "Move it to Not today"],
  ["S", "Start a session"],
  ["G", "Debug the selected item"],
  ["N", "New commitment"],
  ["C", "Morning check-in"],
  ["T", "Triage the day"],
  ["?", "This list"],
];

export function DayBoard() {
  const { db, ready, today, checkIn, capacity, plan } = useToday();
  const setStatus = useBallast((s) => s.setStatus);
  const clearStatus = useBallast((s) => s.clearStatus);
  const pullIn = useBallast((s) => s.pullIn);
  const setTriage = useBallast((s) => s.setTriage);
  const setLane = useBallast((s) => s.setLane);
  const push = useToasts((s) => s.push);
  const router = useRouter();

  const [selected, setSelected] = useState<string | null>(null);
  const [debugId, setDebugId] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);

  const tomorrow = ready ? shiftKey(today, 1) : "";
  const tomorrowPlan = useMemo(() => {
    if (!ready) return null;
    return planDay({
      date: tomorrow,
      lanes: db.lanes,
      commitments: db.commitments,
      logs: db.logs,
      capacity: baseCapacity(tomorrow, db.settings),
      ordering: db.settings.ordering,
    });
  }, [ready, tomorrow, db]);

  const order = useMemo(() => plan?.items.map((i) => i.commitmentId) ?? [], [plan]);

  useEffect(() => {
    if (!ready || !plan) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable))
        return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector("dialog[open]") && e.key !== "?") return;

      const index = selected ? order.indexOf(selected) : -1;
      const item = selected ? plan.items.find((i) => i.commitmentId === selected) : undefined;

      switch (e.key) {
        case "j":
          e.preventDefault();
          setSelected(order[Math.min(order.length - 1, index + 1)] ?? order[0] ?? null);
          break;
        case "k":
          e.preventDefault();
          setSelected(order[Math.max(0, index - 1)] ?? order[0] ?? null);
          break;
        case " ":
          if (!item) break;
          e.preventDefault();
          setStatus(item.commitmentId, today, "full");
          push({
            text: "Logged. Vote cast.",
            actionLabel: "Undo",
            onAction: () => clearStatus(item.commitmentId, today),
          });
          break;
        case "m":
          if (!item) break;
          e.preventDefault();
          setStatus(item.commitmentId, today, "minimum");
          push({ text: "Logged at the minimum. Full vote cast." });
          break;
        case "d":
          if (!item) break;
          e.preventDefault();
          setStatus(item.commitmentId, today, "deferred");
          push({
            text: "Moved to Not today.",
            actionLabel: "Undo",
            onAction: () => clearStatus(item.commitmentId, today),
          });
          break;
        case "s":
          if (!item) break;
          router.push(`/session/${item.commitmentId}`);
          break;
        case "g":
          if (!item) break;
          setDebugId(item.commitmentId);
          break;
        case "n":
          router.push("/commitments/new");
          break;
        case "c":
          router.push("/checkin");
          break;
        case "t":
          setTriage(today, !(checkIn?.triage ?? false));
          break;
        case "?":
          setHelpOpen(true);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    ready,
    plan,
    order,
    selected,
    today,
    checkIn,
    setStatus,
    clearStatus,
    setTriage,
    push,
    router,
  ]);

  if (!ready || !plan) {
    // The board's real shape, drawn before the store has been read. Nothing here moves
    // when the data lands, so the layout never jumps and the first paint is the big one.
    return (
      <>
        <PageHeader title="Today" />
        <div className="mx-auto max-w-[1100px] px-4 py-4 lg:grid lg:grid-cols-[1fr_340px] lg:gap-6">
          <div className="space-y-4 lg:col-start-2 lg:row-start-1">
            <Panel>
              <PanelHeader title="Load today" />
              <div className="px-4 py-3">
                <div className="h-9 rounded-seam border border-rule-strong bg-sunk" />
              </div>
              <PanelStatus>Reading today&apos;s plan…</PanelStatus>
            </Panel>
          </div>
          <div className="mt-4 lg:col-start-1 lg:row-start-1 lg:mt-0">
            <Panel>
              {db.lanes.map((lane) => (
                <section
                  key={lane.key}
                  className="border-b border-rule last:border-b-0"
                  style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}
                >
                  <header className="flex items-baseline gap-2.5 px-3 pb-2 pt-3">
                    <span aria-hidden className="h-3 w-0.5 self-center bg-lane" />
                    <h2 className="display text-18 text-ink">{lane.label}</h2>
                    <p className="text-13 text-dim">{lane.identity}</p>
                  </header>
                  <div className="px-3 pb-3">
                    <div className="h-11 rounded-seam border border-rule bg-surface" />
                  </div>
                  <div className="relative px-3 pb-2.5 pt-2">
                    <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-lane opacity-70" />
                    <span className="label">Floor</span>
                  </div>
                </section>
              ))}
            </Panel>
          </div>
        </div>
      </>
    );
  }

  const live = db.commitments.filter((c) => !c.archivedAt);
  if (live.length === 0) {
    return (
      <>
        <PageHeader title={humanDate(today)} meta="nothing running yet" />
        <div className="mx-auto max-w-2xl px-4 py-8">
          <Panel>
            <PanelHeader title="An empty board" />
            <div className="space-y-3 px-4 py-6">
              <p className="display text-24 text-ink">Nothing is running yet.</p>
              <p className="max-w-prose text-15 text-dim">
                Ballast does not arrive with anyone else&apos;s habits in it. Name the three
                lanes, write a floor for each, and one real commitment — about three minutes,
                and you can skip any of it.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/setup"
                  className="flex min-h-11 items-center rounded-seam border border-ink bg-ink px-3 text-13 font-medium text-panel hover:opacity-90 sm:min-h-9"
                >
                  Start setup
                </Link>
                <Link
                  href="/commitments/new"
                  className="flex min-h-11 items-center rounded-seam border border-rule-strong bg-surface px-3 text-13 text-ink hover:bg-panel sm:min-h-9"
                >
                  Write one commitment
                </Link>
              </div>
            </div>
            <PanelStatus>
              A commitment is a sentence: after something you already do, you do one specific
              thing, with a minimum version for bad days.
            </PanelStatus>
          </Panel>
        </div>
      </>
    );
  }

  const dark = darkLanes(db.lanes, db.logs, today).filter((d) => d.dark);
  const held = isHeldDay(db.lanes, db.logs, today);
  const evening = new Date().getHours() >= 18;
  const segments = db.lanes.map((lane) => ({
    lane: lane.key,
    points: plan.byLane[lane.key].reduce((s, i) => s + i.load, 0),
  }));

  return (
    <>
      <PageHeader title={humanDate(today)} meta={`${DAY_LABEL_TEXT[plan.label]} · ${capacity} pts`}>
        {!checkIn ? (
          <Link
            href="/checkin"
            className="flex min-h-11 items-center rounded-seam border border-ink bg-ink px-3 text-13 font-medium text-panel hover:opacity-90 sm:min-h-9"
          >
            Check in
          </Link>
        ) : null}
        <Button
          onClick={() => {
            setTriage(today, !(checkIn?.triage ?? false));
            push({
              text: checkIn?.triage
                ? "Back to your planned day."
                : "Three things. That's the whole day.",
            });
          }}
          aria-pressed={checkIn?.triage ?? false}
        >
          <IconTriage size={14} />
          {checkIn?.triage ? "End triage" : "Triage the day"}
        </Button>
      </PageHeader>

      <div className="mx-auto max-w-[1100px] px-4 py-4 lg:grid lg:grid-cols-[1fr_340px] lg:gap-6">
        {/* right column on desktop, first on mobile */}
        <div className="space-y-4 lg:col-start-2 lg:row-start-1">
          {!db.settings.onboarded ? (
            <Panel>
              <PanelHeader title="Set it up" meta="under 3 minutes" />
              <div className="px-3 py-3">
                <p className="text-13 text-dim">
                  The three lanes below are running on defaults. Name them, write a floor for
                  each, and set what a day can hold.
                </p>
                <Link
                  href="/setup"
                  className="mt-3 inline-flex min-h-11 items-center rounded-seam border border-ink bg-ink px-3 text-13 font-medium text-panel sm:min-h-9"
                >
                  Open setup
                </Link>
              </div>
            </Panel>
          ) : null}

          <Panel>
            <PanelHeader
              title={held ? "Held" : "Load today"}
              meta={`${plan.plannedPoints} / ${capacity} pts`}
            />
            <div className="px-4 py-3">
              <BallastMeter segments={segments} capacity={capacity} hideHeader />
            </div>
            <PanelStatus className={plan.plannedPoints > capacity ? "text-over" : undefined}>
              {planStatus(plan)}
            </PanelStatus>
          </Panel>

          {dark.length > 0 ? (
            <Panel>
              <PanelHeader title="Dark lane" />
              <div className="space-y-1 px-3 py-3">
                {dark.map((d) => (
                  <p key={d.lane} className="text-13 text-ink">
                    {darkLaneMessage(d, db.lanes, db.logs, today)}
                  </p>
                ))}
              </div>
              <PanelStatus>
                Information, not a verdict. The floor is one point — start there.
              </PanelStatus>
            </Panel>
          ) : null}

          <Panel>
            <PanelHeader title="Not today" meta={`${plan.notToday.length}`} />
            {plan.notToday.length === 0 ? (
              <p className="px-3 py-3 text-13 text-dim">
                Everything planned fits today. Nothing set aside.
              </p>
            ) : (
              <ul className="divide-y divide-rule">
                {plan.notToday.map((item) => (
                  <li
                    key={item.commitmentId}
                    className="flex items-center gap-3 px-3 py-2"
                    style={{ ["--lane" as string]: LANE_COLOR[item.lane] } as React.CSSProperties}
                  >
                    <span aria-hidden className="h-6 w-0.5 shrink-0 bg-lane opacity-50" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-13 text-dim">{item.action}</p>
                      <p className="data text-12 text-dim">
                        {item.reason ??
                          `${item.fullLoad} pt · pulling it back puts you ${item.overageIfPulled} over`}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => {
                        pullIn(item.commitmentId, today);
                        push({
                          text:
                            item.overageIfPulled > 0
                              ? `Back in. That puts you ${item.overageIfPulled} over capacity.`
                              : "Back in the plan.",
                        });
                      }}
                    >
                      Pull it back in
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <PanelStatus>Deferred is a decision. It never touches a statistic.</PanelStatus>
          </Panel>

          {evening && tomorrowPlan ? (
            <TonightSetup plan={tomorrowPlan} commitments={db.commitments} lanes={db.lanes} />
          ) : null}
        </div>

        {/* the three lanes */}
        <div className="mt-4 lg:col-start-1 lg:row-start-1 lg:mt-0">
          <Panel>
            {db.lanes.map((lane) => (
              <BoardLane
                key={lane.key}
                lane={lane}
                date={today}
                items={plan.byLane[lane.key]}
                logs={db.logs}
                commitments={db.commitments}
                votes={laneVotes(lane.key, db.logs, today).total}
                active={lane.activeDays.includes(fromKey(today).getDay())}
                pace={lanePaceForDisplay(lane, db, today)}
                pinFloor={missedYesterday(lane.key, db.logs, today)}
                selectedId={selected}
                onSelect={setSelected}
                onDebug={setDebugId}
                onReduceQuota={(to) => {
                  setLane(lane.key, { weeklyQuota: to });
                  push({ text: `${lane.label} quota is now ${to} a week.` });
                }}
              />
            ))}
          </Panel>

          <p className="mt-3 hidden text-12 text-dim lg:block">
            Keyboard: J/K to move, Space to complete, M for the minimum, D for Not today,
            S to start a session, ? for the full list.
          </p>
        </div>
      </div>

      <DebugSheet
        commitmentId={debugId}
        open={debugId !== null}
        onClose={() => setDebugId(null)}
      />

      <Sheet open={helpOpen} onClose={() => setHelpOpen(false)} title="Keyboard">
        <dl className="divide-y divide-rule">
          {SHORTCUTS.map(([key, what]) => (
            <div key={key} className="flex items-center justify-between gap-4 py-2">
              <dt className="data text-13 text-ink">{key}</dt>
              <dd className="text-13 text-dim">{what}</dd>
            </div>
          ))}
        </dl>
      </Sheet>
    </>
  );
}
