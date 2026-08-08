"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GymLogger } from "@/components/session/gym-logger";
import { Button } from "@/components/ui/button";
import { Field, Segmented, TextArea, TextInput } from "@/components/ui/field";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { useToasts } from "@/components/ui/toast";
import { formatDuration } from "@/lib/date";
import { LANE_COLOR } from "@/lib/lanes";
import { useSessionTimer, useWakeLock } from "@/lib/session";
import { useBallast } from "@/lib/store";
import { useTodayKey } from "@/lib/use-today";
import type { GymSet } from "@/lib/types";
import { cn } from "@/lib/utils";

const PRESETS = [15, 25, 50, 90];

const DEFAULT_FRICTION = [
  "Phone in another room",
  "Tabs closed",
  "Material open in front of you",
];

export function SessionScreen({ id }: { id: string }) {
  const db = useBallast((s) => s.db);
  const hydrated = useBallast((s) => s.hydrated);
  const setStatus = useBallast((s) => s.setStatus);
  const addGymSets = useBallast((s) => s.addGymSets);
  const push = useToasts((s) => s.push);
  const router = useRouter();
  const today = useTodayKey();

  const timer = useSessionTimer(id);
  useWakeLock(timer.running);

  const [preset, setPreset] = useState(50);
  const [checks, setChecks] = useState<Record<number, boolean>>({});
  const [outcome, setOutcome] = useState("");
  const [note, setNote] = useState("");
  const [landed, setLanded] = useState<"yes" | "no" | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [pendingSets, setPendingSets] = useState<Omit<GymSet, "id" | "logId">[]>([]);

  const commitment = db.commitments.find((c) => c.id === id);

  if (!hydrated || !commitment) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <p className="text-13 text-dim">
          {hydrated ? "That commitment does not exist." : "Loading the session…"}
        </p>
      </div>
    );
  }

  const lane = db.lanes.find((l) => l.key === commitment.lane)!;
  const friction = commitment.prepSteps.length >= 2 ? commitment.prepSteps : DEFAULT_FRICTION;
  const ready =
    commitment.lane === "mind"
      ? friction.every((_, i) => checks[i])
      : commitment.lane === "work"
        ? outcome.trim().length > 0
        : true;

  const finish = (status: "full" | "minimum") => {
    const logId = setStatus(commitment.id, today, status, {
      sessionSeconds: timer.seconds,
      note:
        commitment.lane === "work"
          ? `${outcome}${landed ? ` — ${landed === "yes" ? "landed" : "did not land"}` : ""}`
          : note || undefined,
    });
    if (logId && pendingSets.length > 0) {
      addGymSets(pendingSets.map((s) => ({ ...s, logId })));
    }
    timer.clear();
    push({
      text: status === "minimum" ? "Logged at the minimum. Full vote cast." : "Logged. Vote cast.",
    });
    router.push("/board");
  };

  return (
    <div
      className="flex min-h-dvh flex-col"
      style={{ ["--lane" as string]: LANE_COLOR[commitment.lane] } as React.CSSProperties}
    >
      <header className="border-b border-rule px-4">
        <div className="mx-auto flex min-h-14 max-w-2xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="label">{lane.label} session</p>
            <h1 className="display truncate text-18 text-ink">{commitment.action}</h1>
          </div>
          <Link href="/board" className="label flex min-h-11 items-center px-2 hover:text-ink sm:min-h-9">
            Leave
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 px-4 py-4 pb-32">
        {/* the clock */}
        <Panel>
          <PanelHeader
            title={timer.running ? "Running" : timer.seconds > 0 ? "Paused" : "Ready"}
            meta={commitment.lane === "body" ? undefined : `${preset} min block`}
          />
          <div className="flex items-center justify-between gap-4 px-4 py-4">
            <span className="data text-48 text-ink">{formatDuration(timer.seconds)}</span>
            <div className="flex gap-2">
              {timer.running ? (
                <Button onClick={timer.pause}>Pause</Button>
              ) : (
                <Button variant="lane" onClick={timer.start} disabled={!ready}>
                  {timer.seconds > 0 ? "Resume" : "Start"}
                </Button>
              )}
              {timer.seconds > 0 ? <Button onClick={timer.reset}>Reset</Button> : null}
            </div>
          </div>
          {commitment.lane !== "body" ? (
            <div className="border-t border-rule px-4 py-3">
              <Segmented
                label="Block length"
                value={String(preset)}
                onChange={(v) => setPreset(Number(v))}
                options={PRESETS.map((p) => ({ value: String(p), label: `${p}m` }))}
              />
            </div>
          ) : null}
          <PanelStatus>
            {timer.running
              ? "The screen stays awake. Backgrounding the app does not lose the clock."
              : ready
                ? "Two steps from starting."
                : commitment.lane === "mind"
                  ? "Clear the list below first."
                  : "Name the outcome first."}
          </PanelStatus>
        </Panel>

        {/* mind — friction checklist, then recall */}
        {commitment.lane === "mind" ? (
          <>
            <Panel>
              <PanelHeader title="Before you start" meta={`${Object.values(checks).filter(Boolean).length}/${friction.length}`} />
              <ul className="divide-y divide-rule">
                {friction.map((f, i) => (
                  <li key={i}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2">
                      <input
                        type="checkbox"
                        checked={Boolean(checks[i])}
                        onChange={(e) => setChecks((c) => ({ ...c, [i]: e.target.checked }))}
                        className="size-4 accent-[var(--lane)]"
                      />
                      <span className={cn("text-13", checks[i] ? "text-dim" : "text-ink")}>{f}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <PanelStatus>Friction removed once beats willpower applied daily.</PanelStatus>
            </Panel>

            {timer.seconds > 0 ? (
              <Panel>
                <PanelHeader title="Recall" meta="20 seconds" />
                <div className="px-3 py-3">
                  <Field label="The one thing from that block you would want to remember">
                    {(fid) => (
                      <TextArea
                        id={fid}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Write it in your own words, not the book's."
                      />
                    )}
                  </Field>
                </div>
              </Panel>
            ) : null}
          </>
        ) : null}

        {/* work — one outcome in, did it land out */}
        {commitment.lane === "work" ? (
          <Panel>
            <PanelHeader title="The one outcome" />
            <div className="space-y-3 px-3 py-3">
              <Field label="What has to be true when this block ends">
                {(fid) => (
                  <TextInput
                    id={fid}
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value)}
                    placeholder="the pricing section is written end to end"
                  />
                )}
              </Field>
              {timer.seconds > 0 ? (
                <div>
                  <p className="label mb-1.5">Did it land?</p>
                  <Segmented
                    label="Did it land"
                    value={landed ?? ""}
                    onChange={(v) => setLanded(v as "yes" | "no")}
                    options={[
                      { value: "yes", label: "It landed" },
                      { value: "no", label: "Not yet" },
                    ]}
                  />
                </div>
              ) : null}
            </div>
            <PanelStatus>No task list, no subtasks. One outcome.</PanelStatus>
          </Panel>
        ) : null}

        {/* body — the gym logger */}
        {commitment.lane === "body" ? (
          <>
            <GymLogger
              commitment={commitment}
              onSets={(sets) => {
                setPendingSets((p) => [...p, ...sets]);
                push({ text: `${sets.length} sets held for this session.` });
              }}
            />
            {pendingSets.length > 0 ? (
              <Panel>
                <PanelHeader title="This session" meta={`${pendingSets.length} sets`} />
                <ul className="divide-y divide-rule">
                  {pendingSets.map((s, i) => (
                    <li key={i} className="flex justify-between px-3 py-1.5 text-13">
                      <span className="text-ink">{s.exercise}</span>
                      <span className="data text-dim">
                        {s.reps} × {s.weight}
                        {s.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}
          </>
        ) : null}
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-rule bg-panel/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl gap-2">
          <Button variant="primary" className="flex-1" onClick={() => setFinishing(true)}>
            Finish and log it
          </Button>
        </div>
        {finishing ? (
          <div className="mx-auto mt-2 flex max-w-2xl gap-2">
            <Button variant="lane" className="flex-1" onClick={() => finish("full")}>
              Full
            </Button>
            <Button className="flex-1" onClick={() => finish("minimum")}>
              Minimum — {commitment.minimumVersion}
            </Button>
            <Button variant="quiet" onClick={() => setFinishing(false)}>
              Back
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
