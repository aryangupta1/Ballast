"use client";

import { useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/field";
import { useToasts } from "@/components/ui/toast";
import { CAUSES, findConflicting, LAW_LABEL, type Cause, type Fix } from "@/lib/debug";
import { LANE_COLOR } from "@/lib/lanes";
import { useBallast } from "@/lib/store";
import type { Law } from "@/lib/types";
import { cn } from "@/lib/utils";

export function LawsScorecard({
  laws,
  className,
}: {
  laws: Record<Law, 0 | 1 | 2 | 3>;
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4", className)}>
      {(Object.keys(LAW_LABEL) as Law[]).map((law) => (
        <div key={law}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="label">{LAW_LABEL[law]}</span>
            <span className="data text-12 text-dim">{laws[law]}</span>
          </div>
          <div className="mt-1 flex gap-[2px]" aria-hidden>
            {[1, 2, 3].map((i) => (
              <span
                key={i}
                className={cn("h-1.5 flex-1 rounded-[1px]", i <= laws[law] ? "bg-lane" : "bg-rule-strong")}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function DebugSheet({
  commitmentId,
  open,
  onClose,
}: {
  commitmentId: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const db = useBallast((s) => s.db);
  const updateCommitment = useBallast((s) => s.updateCommitment);
  const setLane = useBallast((s) => s.setLane);
  const setSettings = useBallast((s) => s.setSettings);
  const addSystemChange = useBallast((s) => s.addSystemChange);
  const push = useToasts((s) => s.push);

  const [cause, setCause] = useState<Cause | null>(null);
  const [input, setInput] = useState("");

  const commitment = db.commitments.find((c) => c.id === commitmentId) ?? null;
  const conflicting = commitment ? findConflicting(commitment, db) : undefined;
  const history = db.systemChanges
    .filter((c) => c.commitmentId === commitmentId)
    .slice(-4)
    .reverse();

  const close = () => {
    setCause(null);
    setInput("");
    onClose();
  };

  const applyFix = (fix: Fix) => {
    if (!commitment || !cause) return;
    const result = fix.apply(commitment, { db, conflicting }, input);
    if (result.commitment) updateCommitment(commitment.id, result.commitment);
    if (result.other) updateCommitment(result.other.id, result.other.patch);
    if (result.lane) setLane(result.lane.key, result.lane.patch);
    if (result.settings) setSettings(result.settings);
    addSystemChange(commitment.id, cause.key, result.applied);
    push({ text: result.applied });
    close();
  };

  return (
    <Sheet
      open={open && Boolean(commitment)}
      onClose={close}
      title="Debug this"
      description={commitment?.action}
      wide
    >
      {commitment ? (
        <div
          className="space-y-5"
          style={{ ["--lane" as string]: LANE_COLOR[commitment.lane] } as React.CSSProperties}
        >
          <LawsScorecard laws={commitment.laws} />

          {!cause ? (
            <div className="space-y-2">
              <p className="text-15 text-ink">What was actually in the way?</p>
              <div className="grid gap-2">
                {CAUSES.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setCause(c)}
                    className="flex min-h-11 items-center rounded-seam border border-rule bg-panel px-3 text-left text-13 text-ink hover:border-rule-strong"
                  >
                    {c.answer}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-card border border-rule bg-panel px-3 py-2.5">
                <p className="label mb-1">{cause.answer}</p>
                <p className="text-13 text-ink">{cause.diagnosis}</p>
                {cause.key === "collision" && conflicting ? (
                  <p className="mt-2 text-13 text-dim">
                    The other one is <span className="text-ink">{conflicting.action}</span> —
                    load {conflicting.load}.
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                {cause.fixes
                  .filter((f) => !f.available || f.available(commitment, { db, conflicting }))
                  .map((fix) => (
                    <div key={fix.id} className="rounded-card border border-rule bg-panel p-3">
                      {fix.input ? (
                        <div className="space-y-2">
                          <label className="label block">{fix.input.label}</label>
                          <TextInput
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={fix.input.placeholder}
                          />
                        </div>
                      ) : null}
                      <Button
                        className={cn("w-full", fix.input && "mt-2")}
                        onClick={() => applyFix(fix)}
                      >
                        {fix.label}
                      </Button>
                    </div>
                  ))}
              </div>

              <Button variant="quiet" onClick={() => setCause(null)}>
                Pick a different answer
              </Button>
            </div>
          )}

          {history.length > 0 ? (
            <div className="border-t border-rule pt-3">
              <p className="label mb-2">Already changed</p>
              <ul className="space-y-1">
                {history.map((h) => (
                  <li key={h.id} className="flex gap-2 text-13 text-dim">
                    <span className="data shrink-0 text-12">{h.date}</span>
                    <span>{h.fixApplied}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </Sheet>
  );
}
