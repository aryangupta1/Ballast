"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/app-shell";
import { CommitmentBuilder } from "@/components/commitment-builder";
import { DebugSheet, LawsScorecard } from "@/components/debug-sheet";
import { GymHistory } from "@/components/gym-history";
import { IconDebug, IconSession } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { FrictionGauge } from "@/components/ui/field";
import { LoadPips, Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { useToasts } from "@/components/ui/toast";
import { shortDate } from "@/lib/date";
import { LANE_COLOR, LOAD_LABEL } from "@/lib/lanes";
import { commitmentPace } from "@/lib/plan";
import { useBallast } from "@/lib/store";
import { useTodayKey } from "@/lib/use-today";

const STATUS_LABEL: Record<string, string> = {
  full: "Full",
  minimum: "Minimum",
  deferred: "Not today",
  missed: "Missed",
};

export function CommitmentDetail({ id }: { id: string }) {
  const db = useBallast((s) => s.db);
  const hydrated = useBallast((s) => s.hydrated);
  const archiveCommitment = useBallast((s) => s.archiveCommitment);
  const push = useToasts((s) => s.push);
  const router = useRouter();
  const today = useTodayKey();

  const [editing, setEditing] = useState(false);
  const [debugOpen, setDebugOpen] = useState(false);

  const c = db.commitments.find((x) => x.id === id);

  if (!hydrated) {
    return (
      <>
        <PageHeader title="Commitment" />
        <div className="mx-auto max-w-2xl px-4 py-4">
          <div className="h-24 animate-pulse rounded-card border border-rule bg-surface" />
        </div>
      </>
    );
  }

  if (!c) {
    return (
      <>
        <PageHeader title="Commitment" />
        <div className="mx-auto max-w-2xl px-4 py-8">
          <Panel>
            <PanelHeader title="Not here" />
            <div className="px-4 py-6">
              <p className="text-13 text-dim">
                That commitment does not exist, or it has been archived.
              </p>
              <Link
                href="/commitments"
                className="mt-3 inline-flex min-h-11 items-center rounded-seam border border-rule-strong bg-surface px-3 text-13 sm:min-h-9"
              >
                Back to commitments
              </Link>
            </div>
          </Panel>
        </div>
      </>
    );
  }

  if (editing) {
    return (
      <>
        <PageHeader title="Edit commitment" />
        <CommitmentBuilder existing={c} />
      </>
    );
  }

  const anchorText =
    c.anchor.type === "time"
      ? c.anchor.time
      : c.anchor.type === "commitment"
        ? db.commitments.find((x) => x.id === c.anchor.parentId)?.action
        : c.anchor.routineLabel;

  const stacked = db.commitments.filter(
    (x) => x.anchor.type === "commitment" && x.anchor.parentId === c.id && !x.archivedAt
  );
  const history = db.logs
    .filter((l) => l.commitmentId === c.id)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 12);
  const changes = db.systemChanges.filter((s) => s.commitmentId === c.id).reverse();
  const pace = today ? commitmentPace(c, db.logs, today) : null;

  return (
    <div style={{ ["--lane" as string]: LANE_COLOR[c.lane] } as React.CSSProperties}>
      <PageHeader title={db.lanes.find((l) => l.key === c.lane)?.label ?? "Commitment"}>
        <Button onClick={() => setEditing(true)}>Edit</Button>
        <Button onClick={() => setDebugOpen(true)}>
          <IconDebug size={14} />
          Debug this
        </Button>
      </PageHeader>

      <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        <Panel>
          <PanelHeader title="The sentence" meta={c.isFloor ? "Floor" : undefined} />
          <div className="px-4 py-3 text-15 leading-7">
            <span className="text-dim">After </span>
            <span className="text-ink">{anchorText || "something you already do"}</span>
            <span className="text-dim"> I will </span>
            <span className="text-ink">{c.action}</span>
            {c.location ? (
              <>
                <span className="text-dim"> at </span>
                <span className="text-ink">{c.location}</span>
              </>
            ) : null}
            <span className="text-dim"> — minimum: </span>
            <span className="text-ink">{c.minimumVersion}</span>
          </div>
          <PanelStatus>
            <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="flex items-center gap-1.5">
                <LoadPips load={c.load} />
                {LOAD_LABEL[c.load]}
              </span>
              <span className="data">{c.durationMin} min</span>
              <span className="data">
                {c.cadence.type === "quota"
                  ? `${c.cadence.perWeek}× a week`
                  : `${c.cadence.days.length} set days`}
              </span>
              {pace ? <span className="data">{pace.done} of {pace.target} this week</span> : null}
            </span>
          </PanelStatus>
        </Panel>

        <div className="grid gap-4 sm:grid-cols-2">
          <Panel>
            <PanelHeader title="Four laws" />
            <div className="px-3 py-3">
              <LawsScorecard laws={c.laws} />
            </div>
            <PanelStatus>Recomputed by the debugger after a miss.</PanelStatus>
          </Panel>

          <Panel>
            <PanelHeader title="Friction" />
            <div className="px-3 py-4">
              <FrictionGauge score={c.frictionScore} />
              <p className="mt-2 text-13 text-dim">
                Lowering this is worth more than any number on the balance screen.
              </p>
            </div>
          </Panel>
        </div>

        {stacked.length > 0 ? (
          <Panel>
            <PanelHeader title="Stacked after this" meta={`${stacked.length}`} />
            <ul className="divide-y divide-rule">
              {stacked.map((s) => (
                <li key={s.id} className="px-3 py-2">
                  <Link href={`/commitments/${s.id}`} className="text-13 text-ink hover:underline">
                    {s.action}
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}

        <Panel>
          <PanelHeader title="Prep" meta={`${c.prepSteps.length} steps`} />
          {c.prepSteps.length === 0 ? (
            <p className="px-3 py-3 text-13 text-dim">
              No prep steps. A prep step is the physical setup that removes the decision.
            </p>
          ) : (
            <ul className="divide-y divide-rule">
              {c.prepSteps.map((s, i) => (
                <li key={i} className="px-3 py-2 text-13 text-ink">
                  {s}
                </li>
              ))}
            </ul>
          )}
          {c.bundleReward ? (
            <PanelStatus>Paired with: {c.bundleReward}</PanelStatus>
          ) : null}
          {c.marker ? <PanelStatus>Immediate marker: {c.marker}</PanelStatus> : null}
        </Panel>

        {c.lane === "body" && !c.isFloor ? <GymHistory /> : null}

        <Panel>
          <PanelHeader title="History" meta={`${history.length}`} />
          {history.length === 0 ? (
            <p className="px-3 py-3 text-13 text-dim">Nothing logged against this yet.</p>
          ) : (
            <ul className="divide-y divide-rule">
              {history.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span className="data text-13 text-dim">{shortDate(l.date)}</span>
                  <span className="text-13 text-ink">{STATUS_LABEL[l.status]}</span>
                  <span className="data text-12 text-dim">
                    {l.status === "deferred" ? "0 counted" : `${l.loadSpent} pt`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {changes.length > 0 ? (
          <Panel>
            <PanelHeader title="System changes" meta={`${changes.length}`} />
            <ul className="divide-y divide-rule">
              {changes.map((s) => (
                <li key={s.id} className="flex gap-3 px-3 py-2">
                  <span className="data shrink-0 text-12 text-dim">{shortDate(s.date)}</span>
                  <span className="text-13 text-ink">{s.fixApplied}</span>
                </li>
              ))}
            </ul>
            <PanelStatus>You fell to the level of your systems. These are the edits.</PanelStatus>
          </Panel>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/session/${c.id}`}
            className="flex min-h-11 items-center gap-2 rounded-seam border border-lane bg-lane px-3 text-13 font-medium text-panel sm:min-h-9"
          >
            <IconSession size={14} />
            Start session
          </Link>
          <Button
            onClick={() => {
              archiveCommitment(c.id);
              push({ text: "Archived. Its history stays." });
              router.push("/commitments");
            }}
          >
            Archive it
          </Button>
        </div>
      </div>

      <DebugSheet
        commitmentId={debugOpen ? c.id : null}
        open={debugOpen}
        onClose={() => setDebugOpen(false)}
      />
    </div>
  );
}
