"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { m, useReducedMotion } from "motion/react";
import { IconDebug, IconDefer, IconFloor, IconSession } from "@/components/icons";
import { LoadPips } from "@/components/ui/panel";
import { ThrowSwitch } from "@/components/ui/throw-switch";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Tally } from "@/components/ui/tally";
import { useToasts } from "@/components/ui/toast";
import { LANE_COLOR } from "@/lib/lanes";
import { paceText, type Pace, type PlannedItem } from "@/lib/plan";
import { useBallast } from "@/lib/store";
import type { Commitment, Lane, LogEntry } from "@/lib/types";
import { cn } from "@/lib/utils";

const SWIPE = 64;

export function BoardItem({
  item,
  log,
  date,
  commitment,
  selected,
  votes,
  onSelect,
  onDebug,
}: {
  item: PlannedItem;
  log?: LogEntry;
  date: string;
  commitment?: Commitment;
  selected: boolean;
  votes: number;
  onSelect: () => void;
  onDebug: () => void;
}) {
  const setStatus = useBallast((s) => s.setStatus);
  const clearStatus = useBallast((s) => s.clearStatus);
  const push = useToasts((s) => s.push);
  const reduced = useReducedMotion();

  const [menu, setMenu] = useState(false);
  const [dx, setDx] = useState(0);
  const drag = useRef<{ x: number; active: boolean; longPress?: ReturnType<typeof setTimeout> }>({
    x: 0,
    active: false,
  });

  const done = log?.status === "full" || log?.status === "minimum";
  const missed = log?.status === "missed";
  const held = item.minimum || item.isFloor;
  const onFloor = item.isFloor || item.coversFloor === true;

  const complete = (status: "full" | "minimum") => {
    setStatus(item.commitmentId, date, status);
    push({
      text:
        status === "minimum"
          ? "Logged at the minimum. Full vote cast."
          : "Logged. Vote cast.",
      actionLabel: "Undo",
      onAction: () => clearStatus(item.commitmentId, date),
    });
  };

  const defer = () => {
    setStatus(item.commitmentId, date, "deferred");
    push({
      text: "Moved to Not today. Nothing counts against you.",
      actionLabel: "Undo",
      onAction: () => clearStatus(item.commitmentId, date),
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    drag.current = { x: e.clientX, active: true };
    drag.current.longPress = setTimeout(() => {
      drag.current.active = false;
      setDx(0);
      onDebug();
    }, 550);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current.active) return;
    const delta = e.clientX - drag.current.x;
    if (Math.abs(delta) > 6 && drag.current.longPress) {
      clearTimeout(drag.current.longPress);
      drag.current.longPress = undefined;
    }
    setDx(Math.max(-96, Math.min(96, delta)));
  };
  const onPointerUp = () => {
    if (drag.current.longPress) clearTimeout(drag.current.longPress);
    if (!drag.current.active) return;
    drag.current.active = false;
    if (dx > SWIPE && !done) complete("full");
    else if (dx < -SWIPE && !done) defer();
    setDx(0);
  };

  return (
    <>
      <div className="relative overflow-hidden">
        {/* what the swipe reveals */}
        <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-between px-3">
          <span className="label">Complete</span>
          <span className="label">Not today</span>
        </div>

        <m.div
          animate={{ x: reduced ? 0 : dx }}
          transition={{ type: "spring", stiffness: 520, damping: 40 }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onFocus={onSelect}
          className={cn(
            "relative flex items-center gap-3 border-b border-rule bg-panel px-3 py-2 touch-pan-y",
            held ? "min-h-11" : "min-h-14",
            selected && "bg-surface",
            missed && "border-dashed"
          )}
        >
          <span
            aria-hidden
            className={cn("absolute inset-y-0 left-0 w-0.5", done ? "bg-lane" : "bg-lane/30")}
          />

          <ThrowSwitch
            size={held ? "sm" : "md"}
            lane={item.lane}
            checked={done}
            onChange={(next) => (next ? complete("full") : clearStatus(item.commitmentId, date))}
            label={`Complete: ${item.title}`}
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {onFloor ? <IconFloor size={12} className="shrink-0 text-lane" /> : null}
              <p className={cn("truncate text-15", missed ? "text-dim" : "text-ink")}>
                {item.title}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 text-12 text-dim">
              {item.time ? <span className="data">{item.time}</span> : null}
              <span className="data">{item.durationMin} min</span>
              {log?.status === "minimum" ? <span className="label">Minimum</span> : null}
              {log?.status === "full" ? <span className="label">Full</span> : null}
              {missed ? <span className="label">Missed</span> : null}
            </div>
            {item.reason ? <p className="text-12 text-dim">{item.reason}</p> : null}
            {done && commitment?.marker ? (
              <p className="text-12 text-dim">Now: {commitment.marker}</p>
            ) : null}
          </div>

          {done && commitment?.showTally ? (
            <Tally count={Math.min(votes, 10)} lane={item.lane} animate={false} />
          ) : null}

          <LoadPips load={item.load} className="shrink-0" />

          <button
            type="button"
            onClick={() => setMenu(true)}
            aria-label={`Actions for ${item.title}`}
            className="label flex min-h-11 w-8 shrink-0 items-center justify-center rounded-seam text-dim hover:bg-surface hover:text-ink"
          >
            ⋯
          </button>
        </m.div>
      </div>

      <Sheet open={menu} onClose={() => setMenu(false)} title={item.title}>
        <div className="space-y-2">
          {!done ? (
            <>
              <Button
                variant="primary"
                className="w-full"
                onClick={() => {
                  complete("full");
                  setMenu(false);
                }}
              >
                Log it — full
              </Button>
              <Button
                className="w-full"
                onClick={() => {
                  complete("minimum");
                  setMenu(false);
                }}
              >
                Log the minimum — {item.minimumVersion}
              </Button>
              <Button
                className="w-full"
                onClick={() => {
                  defer();
                  setMenu(false);
                }}
              >
                <IconDefer size={14} />
                Not today
              </Button>
            </>
          ) : (
            <Button
              className="w-full"
              onClick={() => {
                clearStatus(item.commitmentId, date);
                setMenu(false);
              }}
            >
              Undo the log
            </Button>
          )}
          <Link
            href={`/session/${item.commitmentId}`}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-seam border border-rule-strong bg-surface text-13 text-ink hover:bg-panel sm:min-h-9"
          >
            <IconSession size={14} />
            Start session
          </Link>
          <Button
            className="w-full"
            onClick={() => {
              setMenu(false);
              onDebug();
            }}
          >
            <IconDebug size={14} />
            Debug this
          </Button>
          <Link
            href={`/commitments/${item.commitmentId}`}
            className="flex min-h-11 w-full items-center justify-center rounded-seam border border-rule bg-panel text-13 text-dim hover:text-ink sm:min-h-9"
          >
            Open the commitment
          </Link>
        </div>
      </Sheet>
    </>
  );
}

export function BoardLane({
  lane,
  items,
  logs,
  date,
  pace,
  pinFloor,
  selectedId,
  votes,
  commitments,
  onSelect,
  onDebug,
  onReduceQuota,
  active,
}: {
  lane: Lane;
  /** false when this lane is not scheduled to run today at all */
  active: boolean;
  items: PlannedItem[];
  logs: LogEntry[];
  date: string;
  pace: Pace;
  pinFloor: boolean;
  onReduceQuota: (to: number) => void;
  selectedId: string | null;
  votes: number;
  commitments: Commitment[];
  onSelect: (id: string) => void;
  onDebug: (id: string) => void;
}) {
  const ordered = pinFloor
    ? [...items].sort((a, b) => Number(b.isFloor) - Number(a.isFloor))
    : items;

  return (
    <section
      className="border-b border-rule last:border-b-0"
      style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}
      aria-label={lane.label}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-3 pb-2 pt-3">
        <div className="flex items-baseline gap-2.5">
          <span aria-hidden className="h-3 w-0.5 self-center bg-lane" />
          <h2 className="display text-18 text-ink">{lane.label}</h2>
          <p className="text-13 text-dim">{lane.identity}</p>
        </div>
        <p className={cn("data text-12", pace.impossible && active ? "text-over" : "text-dim")}>
          {active ? paceText(pace) : "Off today"}
        </p>
      </header>

      {/* the only time pace is ever coloured: the number can no longer be reached */}
      {pace.impossible && active ? (
        <div className="mx-3 mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-seam border border-rule bg-surface px-2.5 py-2">
          <p className="flex-1 text-13 text-ink">
            {pace.target} is out of reach with {pace.daysLeft} day
            {pace.daysLeft === 1 ? "" : "s"} left. {pace.done + pace.daysLeft} is what fits.
          </p>
          <Button size="sm" onClick={() => onReduceQuota(pace.done + pace.daysLeft)}>
            Reduce to {pace.done + pace.daysLeft}
          </Button>
        </div>
      ) : null}

      {pinFloor ? (
        <p className="mx-3 mb-2 rounded-seam border border-rule bg-surface px-2.5 py-1.5 text-13 text-ink">
          Missed once. Floor only tomorrow.
        </p>
      ) : null}

      {ordered.length === 0 ? (
        <p className="px-3 pb-3 text-13 text-dim">
          {!active ? (
            `${lane.label} does not run today.`
          ) : lane.floor.trim() ? (
            "Nothing above the floor today."
          ) : (
            <>
              Nothing in this lane yet.{" "}
              <Link href="/commitments/new" className="text-ink underline underline-offset-2">
                Write one
              </Link>
              .
            </>
          )}
        </p>
      ) : (
        <div>
          {ordered.map((item) => (
            <BoardItem
              key={item.commitmentId}
              item={item}
              date={date}
              commitment={commitments.find((c) => c.id === item.commitmentId)}
              log={logs.find((l) => l.commitmentId === item.commitmentId && l.date === date)}
              selected={selectedId === item.commitmentId}
              votes={votes}
              onSelect={() => onSelect(item.commitmentId)}
              onDebug={() => onDebug(item.commitmentId)}
            />
          ))}
        </div>
      )}

      {/* the floor line, and the sentence that sits under it */}
      <div className="relative px-3 pb-2.5 pt-2">
        <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-lane opacity-70" />
        <span aria-hidden className="absolute left-3 top-0 h-2 w-px -translate-y-1 bg-lane opacity-70" />
        <span aria-hidden className="absolute right-3 top-0 h-2 w-px -translate-y-1 bg-lane opacity-70" />
        <div className="flex items-baseline gap-3">
          <span className="label shrink-0">Floor</span>
          {lane.floor.trim() ? (
            <p className="truncate text-13 text-dim">{lane.floor}</p>
          ) : (
            <p className="truncate text-13 text-dim">
              Not set — this lane can go dark.{" "}
              <Link href="/setup" className="text-ink underline underline-offset-2">
                Set one
              </Link>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
