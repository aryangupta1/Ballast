"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { LANE_COLOR } from "@/lib/lanes";
import { FLOOR_SUGGESTIONS } from "@/lib/seed";
import { useBallast } from "@/lib/store";
import { cn } from "@/lib/utils";

const STEPS = ["Lanes", "Floors", "Capacity", "Commitments"] as const;

/** Under three minutes, skippable at every step, and never empty when you arrive. */
export function SetupScreen() {
  const db = useBallast((s) => s.db);
  const hydrated = useBallast((s) => s.hydrated);
  const setLane = useBallast((s) => s.setLane);
  const setSettings = useBallast((s) => s.setSettings);
  const updateCommitment = useBallast((s) => s.updateCommitment);
  const router = useRouter();
  const [step, setStep] = useState(0);

  if (!hydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <p className="text-13 text-dim">Loading…</p>
      </div>
    );
  }

  const finish = () => {
    setSettings({ onboarded: true });
    router.push("/");
  };

  return (
    <div className="min-h-dvh">
      <header className="border-b border-rule px-4">
        <div className="mx-auto flex min-h-14 max-w-2xl items-center justify-between gap-3">
          <div>
            <p className="label">Setup · {step + 1} of {STEPS.length}</p>
            <h1 className="display text-18 text-ink">{STEPS[step]}</h1>
          </div>
          <button onClick={finish} className="label flex min-h-11 items-center px-2 hover:text-ink sm:min-h-9">
            Skip setup
          </button>
        </div>
        <div className="mx-auto flex max-w-2xl gap-1 pb-2">
          {STEPS.map((s, i) => (
            <span
              key={s}
              className={cn("h-0.5 flex-1 rounded-[1px]", i <= step ? "bg-ink" : "bg-rule")}
            />
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6 pb-28">
        {step === 0 ? (
          <>
            <p className="text-15 text-dim">
              Three lanes. Three is the designed load — the capacity budget, the floors and the
              ledger are all built around it. Rename them to your life.
            </p>
            {db.lanes.map((lane) => (
              <Panel
                key={lane.key}
                style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}
              >
                <PanelHeader title={lane.key} />
                <div className="grid gap-4 px-3 py-3 sm:grid-cols-2">
                  <Field label="Lane name">
                    {(id) => (
                      <TextInput
                        id={id}
                        value={lane.label}
                        onChange={(e) => setLane(lane.key, { label: e.target.value })}
                      />
                    )}
                  </Field>
                  <Field label="Identity" hint="Someone who…">
                    {(id) => (
                      <TextInput
                        id={id}
                        value={lane.identity}
                        onChange={(e) => setLane(lane.key, { identity: e.target.value })}
                      />
                    )}
                  </Field>
                </div>
              </Panel>
            ))}
          </>
        ) : null}

        {step === 1 ? (
          <>
            <p className="text-15 text-dim">
              A floor is the smallest version that still counts as keeping the lane alive. It is
              always scheduled, whatever the day looks like.
            </p>
            {db.lanes.map((lane) => (
              <Panel
                key={lane.key}
                style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}
              >
                <PanelHeader title={lane.label} meta={`${lane.weeklyQuota}× a week`} />
                <div className="space-y-3 px-3 py-3">
                  <Field label="Floor">
                    {(id) => (
                      <TextInput
                        id={id}
                        value={lane.floor}
                        onChange={(e) => setLane(lane.key, { floor: e.target.value })}
                      />
                    )}
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    {(FLOOR_SUGGESTIONS[lane.key] ?? []).map((s) => (
                      <Button key={s} size="sm" onClick={() => setLane(lane.key, { floor: s })}>
                        {s}
                      </Button>
                    ))}
                  </div>
                  <Field label="Weekly quota" hint="Sessions a week, not a daily chain.">
                    {(id) => (
                      <TextInput
                        id={id}
                        type="number"
                        min={1}
                        max={7}
                        value={lane.weeklyQuota}
                        onChange={(e) =>
                          setLane(lane.key, { weeklyQuota: Number(e.target.value) })
                        }
                      />
                    )}
                  </Field>
                </div>
              </Panel>
            ))}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <p className="text-15 text-dim">
              Roughly how much a day can hold. Ten is a normal weekday: one heavy block, one
              standard block, and the floors.
            </p>
            <Panel>
              <PanelHeader title="Capacity" />
              <div className="grid gap-4 px-3 py-3 sm:grid-cols-2">
                <Field label="Weekday">
                  {(id) => (
                    <TextInput
                      id={id}
                      type="number"
                      min={3}
                      max={14}
                      value={db.settings.baseWeekday}
                      onChange={(e) => setSettings({ baseWeekday: Number(e.target.value) })}
                    />
                  )}
                </Field>
                <Field label="Weekend">
                  {(id) => (
                    <TextInput
                      id={id}
                      type="number"
                      min={3}
                      max={14}
                      value={db.settings.baseWeekend}
                      onChange={(e) => setSettings({ baseWeekend: Number(e.target.value) })}
                    />
                  )}
                </Field>
                <Field label="Wake">
                  {(id) => (
                    <TextInput
                      id={id}
                      type="time"
                      value={db.settings.wakeTime}
                      onChange={(e) => setSettings({ wakeTime: e.target.value })}
                    />
                  )}
                </Field>
                <Field label="Sleep">
                  {(id) => (
                    <TextInput
                      id={id}
                      type="time"
                      value={db.settings.sleepTime}
                      onChange={(e) => setSettings({ sleepTime: e.target.value })}
                    />
                  )}
                </Field>
              </div>
              <PanelStatus>
                The morning check-in bends this every day. You are setting the starting point.
              </PanelStatus>
            </Panel>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <p className="text-15 text-dim">
              One real commitment per lane. Each is a sentence: after something you already do,
              you do one specific thing, with a minimum version for bad days.
            </p>
            {db.lanes.map((lane) => {
              const c = db.commitments.find((x) => x.lane === lane.key && !x.isFloor && !x.archivedAt);
              if (!c) return null;
              return (
                <Panel
                  key={lane.key}
                  style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}
                >
                  <PanelHeader title={lane.label} meta={`load ${c.load}`} />
                  <div className="space-y-3 px-3 py-3">
                    <Field label="After">
                      {(id) => (
                        <TextInput
                          id={id}
                          value={c.anchor.routineLabel ?? c.anchor.time ?? ""}
                          onChange={(e) =>
                            updateCommitment(c.id, {
                              anchor: { ...c.anchor, routineLabel: e.target.value },
                            })
                          }
                        />
                      )}
                    </Field>
                    <Field label="I will">
                      {(id) => (
                        <TextInput
                          id={id}
                          value={c.action}
                          onChange={(e) => updateCommitment(c.id, { action: e.target.value })}
                        />
                      )}
                    </Field>
                    <Field label="Minimum version">
                      {(id) => (
                        <TextInput
                          id={id}
                          value={c.minimumVersion}
                          onChange={(e) =>
                            updateCommitment(c.id, { minimumVersion: e.target.value })
                          }
                        />
                      )}
                    </Field>
                  </div>
                </Panel>
              );
            })}
          </>
        ) : null}
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-rule bg-panel/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl gap-2">
          {step > 0 ? <Button onClick={() => setStep(step - 1)}>Back</Button> : null}
          {step < STEPS.length - 1 ? (
            <Button variant="primary" className="flex-1" onClick={() => setStep(step + 1)}>
              Next
            </Button>
          ) : (
            <Button variant="primary" className="flex-1" onClick={finish}>
              Open the board
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
