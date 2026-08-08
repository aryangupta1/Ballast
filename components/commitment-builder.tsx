"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FrictionGauge, Segmented, Select, TextInput } from "@/components/ui/field";
import { LoadPips, Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { useToasts } from "@/components/ui/toast";
import { humanDate } from "@/lib/date";
import { LAW_ANSWERS, LAW_QUESTIONS } from "@/lib/debug";
import { checkCollision, checkVague } from "@/lib/guards";
import { LANE_COLOR, LOAD_LABEL } from "@/lib/lanes";
import { useBallast } from "@/lib/store";
import { useTodayKey } from "@/lib/use-today";
import type { Commitment, LaneKey, Load } from "@/lib/types";
import { newId } from "@/lib/types";
import { cn } from "@/lib/utils";

const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

function emptyDraft(lane: LaneKey, order: number): Commitment {
  return {
    id: newId(),
    lane,
    action: "",
    minimumVersion: "",
    load: 2,
    durationMin: 30,
    anchor: { type: "routine", routineLabel: "" },
    prepSteps: [],
    frictionScore: 2,
    laws: { obvious: 2, attractive: 2, easy: 2, satisfying: 2 },
    cadence: { type: "quota", perWeek: 3 },
    isFloor: false,
    order,
    createdAt: new Date().toISOString(),
  };
}

export function CommitmentBuilder({ existing }: { existing?: Commitment }) {
  const db = useBallast((s) => s.db);
  const addCommitment = useBallast((s) => s.addCommitment);
  const updateCommitment = useBallast((s) => s.updateCommitment);
  const push = useToasts((s) => s.push);
  const router = useRouter();
  const today = useTodayKey();

  const [draft, setDraft] = useState<Commitment>(
    existing ?? emptyDraft("body", db.commitments.length)
  );
  const [prepInput, setPrepInput] = useState("");
  const [touched, setTouched] = useState(false);

  const patch = (p: Partial<Commitment>) => setDraft((d) => ({ ...d, ...p }));

  const vague = checkVague(draft.action);
  const collision = useMemo(
    () => (today ? checkCollision(draft, db, today) : null),
    [draft, db, today]
  );

  const anchorText =
    draft.anchor.type === "time"
      ? draft.anchor.time || "a time"
      : draft.anchor.type === "commitment"
        ? db.commitments.find((c) => c.id === draft.anchor.parentId)?.action || "another commitment"
        : draft.anchor.routineLabel || "something you already do";

  const valid = draft.action.trim().length > 0 && draft.minimumVersion.trim().length > 0;

  const save = () => {
    setTouched(true);
    if (!valid) return;
    const next = { ...draft, frictionScore: Math.max(0, Math.min(5, draft.frictionScore)) };
    if (existing) {
      updateCommitment(existing.id, next);
      push({ text: "Commitment updated." });
      router.push(`/commitments/${existing.id}`);
    } else {
      addCommitment(next);
      push({ text: "Commitment written. It starts on the next matching day." });
      router.push("/commitments");
    }
  };

  return (
    <div
      className="mx-auto max-w-2xl space-y-4 px-4 py-4 pb-28"
      style={{ ["--lane" as string]: LANE_COLOR[draft.lane] } as React.CSSProperties}
    >
      {/* the sentence the form makes you complete */}
      <Panel>
        <PanelHeader title="The sentence" />
        <div className="px-4 py-3 text-15 leading-7">
          <span className="text-dim">After </span>
          <span className="text-ink underline decoration-lane decoration-2 underline-offset-4">
            {anchorText}
          </span>
          <span className="text-dim"> I will </span>
          <span className="text-ink underline decoration-lane decoration-2 underline-offset-4">
            {draft.action || "one specific thing"}
          </span>
          {draft.location ? (
            <>
              <span className="text-dim"> at </span>
              <span className="text-ink">{draft.location}</span>
            </>
          ) : null}
          <span className="text-dim"> — minimum: </span>
          <span className="text-ink underline decoration-lane decoration-2 underline-offset-4">
            {draft.minimumVersion || "the version that still counts on a bad day"}
          </span>
        </div>
      </Panel>

      <Field label="Lane">
        {() => (
          <Segmented
            label="Lane"
            value={draft.lane}
            onChange={(v) => patch({ lane: v as LaneKey })}
            options={db.lanes.map((l) => ({ value: l.key, label: l.label }))}
          />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Anchor">
          {() => (
            <Segmented
              label="Anchor type"
              value={draft.anchor.type}
              onChange={(v) =>
                patch({
                  anchor:
                    v === "time"
                      ? { type: "time", time: draft.anchor.time ?? "07:00" }
                      : v === "commitment"
                        ? {
                            type: "commitment",
                            parentId:
                              draft.anchor.parentId ??
                              db.commitments.find((c) => c.id !== draft.id)?.id,
                          }
                        : { type: "routine", routineLabel: draft.anchor.routineLabel ?? "" },
                })
              }
              options={[
                { value: "routine", label: "Routine" },
                { value: "time", label: "Time" },
                { value: "commitment", label: "Stacked" },
              ]}
            />
          )}
        </Field>

        <Field
          label={
            draft.anchor.type === "routine"
              ? "Something you already do"
              : draft.anchor.type === "time"
                ? "At"
                : "After which commitment"
          }
        >
          {(id) =>
            draft.anchor.type === "routine" ? (
              <TextInput
                id={id}
                value={draft.anchor.routineLabel ?? ""}
                onChange={(e) =>
                  patch({ anchor: { ...draft.anchor, routineLabel: e.target.value } })
                }
                placeholder="I close the laptop at 18:00"
              />
            ) : draft.anchor.type === "time" ? (
              <TextInput
                id={id}
                type="time"
                value={draft.anchor.time ?? "07:00"}
                onChange={(e) => patch({ anchor: { ...draft.anchor, time: e.target.value } })}
              />
            ) : (
              <Select
                id={id}
                value={draft.anchor.parentId ?? ""}
                onChange={(e) => patch({ anchor: { ...draft.anchor, parentId: e.target.value } })}
              >
                {db.commitments
                  .filter((c) => c.id !== draft.id && !c.archivedAt)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.action}
                    </option>
                  ))}
              </Select>
            )
          }
        </Field>
      </div>

      <Field
        label="I will"
        error={touched && !draft.action.trim() ? "Write the action. One specific thing." : undefined}
      >
        {(id) => (
          <TextInput
            id={id}
            value={draft.action}
            onChange={(e) => patch({ action: e.target.value })}
            placeholder="open the textbook to the marked page and study for 50 minutes"
          />
        )}
      </Field>

      {vague ? (
        <div className="rounded-card border border-rule bg-surface px-3 py-2.5">
          <p className="label mb-1">Sharpen it</p>
          <p className="text-13 text-ink">{vague.suggestion}</p>
          <p className="mt-1 text-13 text-dim">Like: {vague.example}</p>
        </div>
      ) : null}

      <Field
        label="Minimum version"
        hint="What still counts on the worst day of the month. This is not optional."
        error={
          touched && !draft.minimumVersion.trim()
            ? "Every commitment needs a version small enough for a bad day."
            : undefined
        }
      >
        {(id) => (
          <TextInput
            id={id}
            value={draft.minimumVersion}
            onChange={(e) => patch({ minimumVersion: e.target.value })}
            placeholder="five minutes on the marked page"
          />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Load">
          {() => (
            <div className="space-y-2">
              <Segmented
                label="Load"
                value={String(draft.load)}
                onChange={(v) => patch({ load: Number(v) as Load })}
                options={[
                  { value: "1", label: "Light" },
                  { value: "2", label: "Standard" },
                  { value: "3", label: "Heavy" },
                ]}
              />
              <p className="flex items-center gap-2 text-13 text-dim">
                <LoadPips load={draft.load} />
                {LOAD_LABEL[draft.load]} —{" "}
                {draft.load === 1
                  ? "doable when wrecked"
                  : draft.load === 2
                    ? "a normal block"
                    : "a hard session"}
              </p>
            </div>
          )}
        </Field>

        <Field label="Duration">
          {(id) => (
            <div className="flex items-center gap-2">
              <TextInput
                id={id}
                type="number"
                min={2}
                max={240}
                value={draft.durationMin}
                onChange={(e) => patch({ durationMin: Number(e.target.value) })}
              />
              <span className="label shrink-0">min</span>
            </div>
          )}
        </Field>
      </div>

      <Field label="How often">
        {() => (
          <div className="space-y-2">
            <Segmented
              label="Cadence"
              value={draft.cadence.type}
              onChange={(v) =>
                patch({
                  cadence:
                    v === "quota"
                      ? { type: "quota", perWeek: 3 }
                      : { type: "days", days: [1, 3, 5] },
                })
              }
              options={[
                { value: "quota", label: "Times a week" },
                { value: "days", label: "Set days" },
              ]}
            />
            {draft.cadence.type === "quota" ? (
              <div className="flex items-center gap-2">
                <TextInput
                  type="number"
                  min={1}
                  max={7}
                  value={draft.cadence.perWeek}
                  onChange={(e) =>
                    patch({ cadence: { type: "quota", perWeek: Number(e.target.value) } })
                  }
                />
                <span className="label shrink-0">a week</span>
              </div>
            ) : (
              <div className="flex gap-1">
                {DAY_LETTERS.map((letter, i) => {
                  const days = draft.cadence.type === "days" ? draft.cadence.days : [];
                  const on = days.includes(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={on}
                      aria-label={`Day ${i}`}
                      onClick={() =>
                        patch({
                          cadence: {
                            type: "days",
                            days: on ? days.filter((d) => d !== i) : [...days, i].sort(),
                          },
                        })
                      }
                      className={cn(
                        "flex min-h-11 flex-1 items-center justify-center rounded-seam border text-13 sm:min-h-9",
                        on
                          ? "border-lane bg-lane text-panel"
                          : "border-rule-strong bg-surface text-dim hover:text-ink"
                      )}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
            )}
            <p className="text-13 text-dim">
              Weekly quotas beat daily chains — miss a day and the planner reallocates instead of
              breaking something.
            </p>
          </div>
        )}
      </Field>

      {collision?.overage || collision?.anchorClash ? (
        <Panel>
          <PanelHeader title="Collision" />
          <div className="space-y-3 px-3 py-3">
            {collision.overage ? (
              <>
                <p className="text-13 text-ink">
                  {humanDate(collision.overage.date)} is now {collision.overage.points} points
                  against a budget of {collision.overage.capacity}. Which one moves?
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() =>
                      patch({
                        cadence:
                          draft.cadence.type === "quota"
                            ? { type: "quota", perWeek: Math.max(1, draft.cadence.perWeek - 1) }
                            : { type: "days", days: draft.cadence.days.slice(0, -1) },
                      })
                    }
                  >
                    Move a day
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => patch({ load: Math.max(1, draft.load - 1) as Load })}
                  >
                    Drop the load
                  </Button>
                  <RaiseCapacity />
                </div>
              </>
            ) : null}
            {collision.anchorClash ? (
              <p className="text-13 text-dim">
                &quot;{collision.anchorClash.label}&quot; already carries{" "}
                {collision.anchorClash.others.length} commitments. A third thing after the same
                cue rarely survives.
              </p>
            ) : null}
          </div>
        </Panel>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Location" hint="Optional — where it happens">
          {(id) => (
            <TextInput
              id={id}
              value={draft.location ?? ""}
              onChange={(e) => patch({ location: e.target.value })}
              placeholder="kitchen table"
            />
          )}
        </Field>
        <Field label="Reward pairing" hint="Optional — something you only get during this">
          {(id) => (
            <TextInput
              id={id}
              value={draft.bundleReward ?? ""}
              onChange={(e) => patch({ bundleReward: e.target.value })}
              placeholder="the podcast I only listen to in the car"
            />
          )}
        </Field>
      </div>

      <Field
        label="Prep steps"
        hint="The physical setup that makes starting automatic. These appear in tonight's setup."
      >
        {(id) => (
          <div className="space-y-2">
            {draft.prepSteps.length > 0 ? (
              <ul className="divide-y divide-rule rounded-seam border border-rule">
                {draft.prepSteps.map((step, i) => (
                  <li key={i} className="flex items-center gap-2 px-2.5 py-1.5">
                    <span className="flex-1 text-13 text-ink">{step}</span>
                    <button
                      type="button"
                      onClick={() =>
                        patch({ prepSteps: draft.prepSteps.filter((_, j) => j !== i) })
                      }
                      className="label min-h-9 px-2 hover:text-ink"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="flex gap-2">
              <TextInput
                id={id}
                value={prepInput}
                onChange={(e) => setPrepInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && prepInput.trim()) {
                    e.preventDefault();
                    patch({ prepSteps: [...draft.prepSteps, prepInput.trim()] });
                    setPrepInput("");
                  }
                }}
                placeholder="gym bag by the door"
              />
              <Button
                onClick={() => {
                  if (!prepInput.trim()) return;
                  patch({ prepSteps: [...draft.prepSteps, prepInput.trim()] });
                  setPrepInput("");
                }}
              >
                Add
              </Button>
            </div>
          </div>
        )}
      </Field>

      <Panel>
        <PanelHeader title="Four fast questions" meta="sets the debugger's baseline" />
        <div className="divide-y divide-rule">
          {LAW_QUESTIONS.map(({ law, question }) => (
            <div
              key={law}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5"
            >
              <span className="min-w-0 flex-1 text-13 text-ink">{question}</span>
              <Segmented
                label={question}
                className="w-[200px] shrink-0"
                value={String(draft.laws[law])}
                onChange={(v) =>
                  patch({ laws: { ...draft.laws, [law]: Number(v) as 0 | 1 | 2 | 3 } })
                }
                options={LAW_ANSWERS.map((a) => ({
                  value: String(a.value),
                  label: a.label,
                }))}
              />
            </div>
          ))}
        </div>
        <PanelStatus>
          Answer honestly — a low score is what the debugger uses to find the fix later.
        </PanelStatus>
      </Panel>

      <Field
        label="Friction"
        hint="How many actions stand between you and starting. Lowering this is the primary lever."
      >
        {(id) => (
          <div className="flex items-center gap-3">
            <input
              id={id}
              type="range"
              min={0}
              max={5}
              value={draft.frictionScore}
              onChange={(e) => patch({ frictionScore: Number(e.target.value) })}
              className="h-11 flex-1 accent-[var(--ink)]"
            />
            <FrictionGauge score={draft.frictionScore} />
          </div>
        )}
      </Field>

      <div className="fixed inset-x-0 bottom-0 border-t border-rule bg-panel/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom)+56px)] backdrop-blur-sm lg:pb-3 lg:pl-[216px]">
        <div className="mx-auto flex max-w-2xl gap-2">
          <Button variant="primary" className="flex-1" onClick={save}>
            {existing ? "Save the change" : "Write the commitment"}
          </Button>
          <Button onClick={() => router.back()}>Cancel</Button>
        </div>
      </div>
    </div>
  );
}

function RaiseCapacity() {
  const settings = useBallast((s) => s.db.settings);
  const setSettings = useBallast((s) => s.setSettings);
  const push = useToasts((s) => s.push);
  return (
    <Button
      size="sm"
      onClick={() => {
        const next = Math.min(14, settings.baseWeekday + 1);
        setSettings({ baseWeekday: next });
        push({ text: `Weekday capacity raised to ${next} points.` });
      }}
    >
      Raise capacity
    </Button>
  );
}

export { emptyDraft };
