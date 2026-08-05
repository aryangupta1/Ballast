"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/app-shell";
import { FrictionGauge, TextInput } from "@/components/ui/field";
import { LoadPips, Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { commitmentPace, lanePace, paceText } from "@/lib/plan";
import { LANE_COLOR } from "@/lib/lanes";
import { useBallast } from "@/lib/store";
import { useTodayKey } from "@/lib/use-today";
import type { Commitment } from "@/lib/types";

function sentence(c: Commitment, all: Commitment[]): string {
  const anchor =
    c.anchor.type === "time"
      ? c.anchor.time
      : c.anchor.type === "commitment"
        ? all.find((x) => x.id === c.anchor.parentId)?.action
        : c.anchor.routineLabel;
  return anchor ? `After ${anchor}` : "No anchor yet";
}

export function CommitmentsList() {
  const db = useBallast((s) => s.db);
  const hydrated = useBallast((s) => s.hydrated);
  const today = useTodayKey();
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      if (e.key === "/") {
        e.preventDefault();
        search.current?.focus();
      }
      if (e.key === "n") router.push("/commitments/new");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  const live = db.commitments.filter((c) => !c.archivedAt);
  const matching = query.trim()
    ? live.filter((c) =>
        `${c.action} ${c.minimumVersion}`.toLowerCase().includes(query.trim().toLowerCase())
      )
    : live;

  return (
    <>
      <PageHeader title="Commitments" meta={`${live.length} live`}>
        <Link
          href="/commitments/new"
          className="flex min-h-11 items-center rounded-seam border border-ink bg-ink px-3 text-13 font-medium text-panel hover:opacity-90 sm:min-h-9"
        >
          New commitment
        </Link>
      </PageHeader>

      <div className="mx-auto max-w-[1100px] space-y-4 px-4 py-4">
        <TextInput
          ref={search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search commitments   /"
          aria-label="Search commitments"
        />

        {!hydrated ? (
          <div className="h-24 animate-pulse rounded-card border border-rule bg-surface" />
        ) : live.length === 0 ? (
          <Panel>
            <PanelHeader title="Nothing here yet" />
            <div className="px-4 py-8 text-center">
              <p className="mx-auto max-w-md text-13 text-dim">
                A commitment is a sentence: after something you already do, you do one specific
                thing, with a minimum version for bad days.
              </p>
              <Link
                href="/commitments/new"
                className="mt-4 inline-flex min-h-11 items-center rounded-seam border border-ink bg-ink px-3 text-13 font-medium text-panel sm:min-h-9"
              >
                Write the first one
              </Link>
            </div>
          </Panel>
        ) : (
          db.lanes.map((lane) => {
            const items = matching.filter((c) => c.lane === lane.key);
            const pace = today ? lanePace(lane, db.commitments, db.logs, today) : null;
            return (
              <Panel
                key={lane.key}
                style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}
              >
                <PanelHeader
                  title={lane.label}
                  meta={pace ? paceText(pace) : undefined}
                />
                {items.length === 0 ? (
                  <p className="px-3 py-3 text-13 text-dim">
                    Nothing in this lane{query ? " matches" : " yet"}.
                  </p>
                ) : (
                  <ul className="divide-y divide-rule">
                    {items.map((c) => {
                      const cp = today ? commitmentPace(c, db.logs, today) : null;
                      return (
                        <li key={c.id}>
                          <Link
                            href={`/commitments/${c.id}`}
                            className="flex min-h-14 items-center gap-3 px-3 py-2 hover:bg-surface"
                          >
                            <span aria-hidden className="h-8 w-0.5 shrink-0 bg-lane opacity-60" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-15 text-ink">{c.action}</p>
                              <p className="truncate text-12 text-dim">
                                {sentence(c, db.commitments)} · minimum: {c.minimumVersion}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                                <FrictionGauge score={c.frictionScore} />
                                {cp ? (
                                  <span className="data text-12 text-dim">
                                    {cp.done} of {cp.target} this week
                                  </span>
                                ) : null}
                                {c.isFloor ? <span className="label">Floor</span> : null}
                              </div>
                            </div>
                            <LoadPips load={c.load} className="shrink-0" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <PanelStatus>
                  Floor — {lane.floor}
                </PanelStatus>
              </Panel>
            );
          })
        )}
      </div>
    </>
  );
}
