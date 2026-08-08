"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Segmented, TextInput } from "@/components/ui/field";
import { LoadPips, Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { IconFloor } from "@/components/icons";
import { LANE_COLOR } from "@/lib/lanes";
import { EXAMPLE_COMMITMENTS, FLOOR_SUGGESTIONS } from "@/lib/seed";
import { useBallast } from "@/lib/store";
import type { Commitment, LaneKey, Load } from "@/lib/types";
import { newId } from "@/lib/types";
import { cn } from "@/lib/utils";

const STEPS = [
  { title: "Lanes", why: "Three lanes, and only three — that is what the capacity budget, the floors and the ledger are built around." },
  { title: "Floors", why: "A floor is the smallest version that still keeps a lane alive. It is scheduled every day, whatever the day looks like." },
  { title: "Capacity", why: "Roughly what a day can hold. The morning check-in bends this; you are setting the starting point." },
  { title: "Commitments", why: "One real thing per lane. A commitment is a sentence, not a wish — and it needs a version small enough for a bad day." },
] as const;

interface Draft {
  id: string;
  anchor: string;
  action: string;
  minimum: string;
  load: Load;
  durationMin: number;
  perWeek: number;
}

function draftFrom(existing: Commitment | undefined, lane: LaneKey): Draft {
  if (existing) {
    return {
      id: existing.id,
      anchor: existing.anchor.routineLabel ?? existing.anchor.time ?? "",
      action: existing.action,
      minimum: existing.minimumVersion,
      load: existing.load,
      durationMin: existing.durationMin,
      perWeek: existing.cadence.type === "quota" ? existing.cadence.perWeek : 3,
    };
  }
  return {
    id: newId(),
    anchor: "",
    action: "",
    minimum: "",
    load: lane === "body" ? 3 : 2,
    durationMin: lane === "body" ? 60 : 50,
    perWeek: lane === "body" ? 4 : 5,
  };
}

/** Under three minutes, skippable at every step, and nothing is written that you did not write. */
export function SetupScreen() {
  const db = useBallast((s) => s.db);
  const hydrated = useBallast((s) => s.hydrated);
  const setLane = useBallast((s) => s.setLane);
  const setLaneFloor = useBallast((s) => s.setLaneFloor);
  const setSettings = useBallast((s) => s.setSettings);
  const upsertCommitment = useBallast((s) => s.upsertCommitment);
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, Draft> | null>(null);

  if (!hydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <p className="text-13 text-dim">Loading…</p>
      </div>
    );
  }

  // seeded from anything already written, so re-entering setup edits rather than duplicates
  const current =
    drafts ??
    Object.fromEntries(
      db.lanes.map((l) => [
        l.key,
        draftFrom(
          db.commitments.find((c) => c.lane === l.key && !c.isFloor && !c.archivedAt),
          l.key
        ),
      ])
    );

  const patchDraft = (lane: LaneKey, patch: Partial<Draft>) => {
    const next = { ...current, [lane]: { ...current[lane], ...patch } };
    setDrafts(next);
    const d = next[lane];
    // written the moment it is a complete sentence — no save button, no half-records
    if (d.action.trim() && d.minimum.trim()) {
      const laneRecord = db.lanes.find((l) => l.key === lane)!;
      const existing = db.commitments.find((c) => c.id === d.id);
      upsertCommitment({
        id: d.id,
        lane,
        action: d.action.trim(),
        minimumVersion: d.minimum.trim(),
        load: d.load,
        durationMin: d.durationMin,
        anchor: { type: "routine", routineLabel: d.anchor.trim() },
        prepSteps: existing?.prepSteps ?? [],
        frictionScore: existing?.frictionScore ?? 2,
        laws: existing?.laws ?? { obvious: 2, attractive: 2, easy: 2, satisfying: 2 },
        cadence: { type: "quota", perWeek: d.perWeek },
        isFloor: false,
        order: existing?.order ?? laneRecord.activeDays.length,
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      });
    }
  };

  const floorsSet = db.lanes.filter((l) => l.floor.trim()).length;
  const commitmentsSet = db.lanes.filter(
    (l) => current[l.key].action.trim() && current[l.key].minimum.trim()
  ).length;

  const finish = () => {
    setSettings({ onboarded: true });
    router.push("/board");
  };

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-rule bg-panel/95 px-4 backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 pt-3">
          <div>
            <p className="label">
              Setup · {step + 1} of {STEPS.length}
            </p>
            <h1 className="display text-18 text-ink">{STEPS[step].title}</h1>
          </div>
          <button
            onClick={finish}
            className="label flex min-h-11 items-center px-2 hover:text-ink sm:min-h-9"
          >
            Skip setup
          </button>
        </div>
        <div className="mx-auto flex max-w-2xl gap-1 pb-2 pt-2">
          {STEPS.map((s, i) => (
            <span
              key={s.title}
              className={cn("h-0.5 flex-1 rounded-[1px]", i <= step ? "bg-ink" : "bg-rule")}
            />
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6 pb-32">
        <p className="max-w-prose text-15 text-dim">{STEPS[step].why}</p>

        {/* 1 — lanes */}
        {step === 0
          ? db.lanes.map((lane) => (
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
                  <Field label="Identity" hint="The person this lane votes for.">
                    {(id) => (
                      <TextInput
                        id={id}
                        value={lane.identity}
                        onChange={(e) => setLane(lane.key, { identity: e.target.value })}
                        placeholder="Someone who trains"
                      />
                    )}
                  </Field>
                </div>
                <span aria-hidden className="block h-0.5 w-full bg-lane" />
              </Panel>
            ))
          : null}

        {/* 2 — floors */}
        {step === 1
          ? db.lanes.map((lane) => (
              <Panel
                key={lane.key}
                style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}
              >
                <PanelHeader
                  title={lane.label}
                  meta={lane.floor.trim() ? "floor set" : "no floor yet"}
                />
                <div className="space-y-3 px-3 py-3">
                  <Field label="Floor">
                    {(id) => (
                      <TextInput
                        id={id}
                        value={lane.floor}
                        onChange={(e) => setLaneFloor(lane.key, e.target.value)}
                        placeholder={FLOOR_SUGGESTIONS[lane.key][0]}
                      />
                    )}
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    {FLOOR_SUGGESTIONS[lane.key].map((s) => (
                      <Button key={s} size="sm" onClick={() => setLaneFloor(lane.key, s)}>
                        {s}
                      </Button>
                    ))}
                  </div>
                  <Field
                    label="Weekly quota"
                    hint="Real sessions a week, above the floor. Not a daily chain."
                  >
                    {(id) => (
                      <div className="flex items-center gap-2">
                        <TextInput
                          id={id}
                          type="number"
                          min={1}
                          max={7}
                          value={lane.weeklyQuota}
                          onChange={(e) =>
                            setLane(lane.key, { weeklyQuota: Number(e.target.value) })
                          }
                          className="w-24"
                        />
                        <span className="label">a week</span>
                      </div>
                    )}
                  </Field>
                </div>
                {lane.floor.trim() ? (
                  <PanelStatus>
                    <IconFloor size={13} className="shrink-0 text-lane" />
                    Scheduled every day this lane is active, whatever the capacity.
                  </PanelStatus>
                ) : (
                  <PanelStatus>
                    Without a floor this lane can go dark on a bad week. One point is enough.
                  </PanelStatus>
                )}
              </Panel>
            ))
          : null}

        {/* 3 — capacity */}
        {step === 2 ? (
          <Panel>
            <PanelHeader title="Capacity" meta="points a day" />
            <div className="grid gap-4 px-3 py-3 sm:grid-cols-2">
              <Field label="Weekday" hint="10 is a normal day: one heavy block, one standard, the floors.">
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
              Light is 1 point, standard 2, heavy 3. Capacity is clamped to 3–14.
            </PanelStatus>
          </Panel>
        ) : null}

        {/* 4 — one commitment per lane */}
        {step === 3
          ? db.lanes.map((lane) => {
              const d = current[lane.key];
              const example = EXAMPLE_COMMITMENTS[lane.key];
              const written = Boolean(d.action.trim() && d.minimum.trim());
              return (
                <Panel
                  key={lane.key}
                  style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}
                >
                  <PanelHeader
                    title={lane.label}
                    meta={written ? "written" : "optional"}
                  />

                  <div className="border-b border-rule px-3 py-2.5 text-13 leading-6">
                    <span className="text-dim">After </span>
                    <span className="text-ink">{d.anchor.trim() || "something you already do"}</span>
                    <span className="text-dim"> I will </span>
                    <span className="text-ink">{d.action.trim() || "one specific thing"}</span>
                    <span className="text-dim"> — minimum: </span>
                    <span className="text-ink">{d.minimum.trim() || "the bad-day version"}</span>
                  </div>

                  <div className="space-y-3 px-3 py-3">
                    <Field label="After" hint="Something that already happens, every time.">
                      {(id) => (
                        <TextInput
                          id={id}
                          value={d.anchor}
                          onChange={(e) => patchDraft(lane.key, { anchor: e.target.value })}
                          placeholder={example.anchor}
                        />
                      )}
                    </Field>
                    <Field label="I will">
                      {(id) => (
                        <TextInput
                          id={id}
                          value={d.action}
                          onChange={(e) => patchDraft(lane.key, { action: e.target.value })}
                          placeholder={example.action}
                        />
                      )}
                    </Field>
                    <Field
                      label="Minimum version"
                      hint="What still counts on the worst day of the month."
                    >
                      {(id) => (
                        <TextInput
                          id={id}
                          value={d.minimum}
                          onChange={(e) => patchDraft(lane.key, { minimum: e.target.value })}
                          placeholder={example.minimum}
                        />
                      )}
                    </Field>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <Field label="Load">
                        {() => (
                          <Segmented
                            label="Load"
                            value={String(d.load)}
                            onChange={(v) => patchDraft(lane.key, { load: Number(v) as Load })}
                            options={[
                              { value: "1", label: "Light" },
                              { value: "2", label: "Standard" },
                              { value: "3", label: "Heavy" },
                            ]}
                          />
                        )}
                      </Field>
                      <Field label="Minutes">
                        {(id) => (
                          <TextInput
                            id={id}
                            type="number"
                            min={2}
                            max={240}
                            value={d.durationMin}
                            onChange={(e) =>
                              patchDraft(lane.key, { durationMin: Number(e.target.value) })
                            }
                          />
                        )}
                      </Field>
                      <Field label="Times a week">
                        {(id) => (
                          <TextInput
                            id={id}
                            type="number"
                            min={1}
                            max={7}
                            value={d.perWeek}
                            onChange={(e) =>
                              patchDraft(lane.key, { perWeek: Number(e.target.value) })
                            }
                          />
                        )}
                      </Field>
                    </div>
                  </div>

                  <PanelStatus>
                    <LoadPips load={d.load} />
                    {written
                      ? "Written. Edit it any time from Commitments."
                      : "Fill the action and the minimum and this is saved as you type."}
                  </PanelStatus>
                </Panel>
              );
            })
          : null}

        {step === 3 ? (
          <p className="text-13 text-dim">
            One per lane is enough to start. More can be added from Commitments whenever you
            want them.
          </p>
        ) : null}
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-rule bg-panel/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          {step > 0 ? <Button onClick={() => setStep(step - 1)}>Back</Button> : null}
          <span className="data hidden text-12 text-dim sm:inline">
            {step === 1 ? `${floorsSet} of 3 floors` : null}
            {step === 3 ? `${commitmentsSet} of 3 written` : null}
          </span>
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
