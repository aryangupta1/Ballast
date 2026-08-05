"use client";

import { useRef, useState } from "react";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Field, Segmented, TextInput } from "@/components/ui/field";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useToasts } from "@/components/ui/toast";
import { LANE_COLOR } from "@/lib/lanes";
import { useBallast } from "@/lib/store";
import { cn } from "@/lib/utils";

const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

export function SettingsScreen() {
  const db = useBallast((s) => s.db);
  const hydrated = useBallast((s) => s.hydrated);
  const setLane = useBallast((s) => s.setLane);
  const setLaneFloor = useBallast((s) => s.setLaneFloor);
  const setSettings = useBallast((s) => s.setSettings);
  const exportJSON = useBallast((s) => s.exportJSON);
  const importJSON = useBallast((s) => s.importJSON);
  const resetAll = useBallast((s) => s.resetAll);
  const push = useToasts((s) => s.push);
  const fileInput = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!hydrated) {
    return (
      <>
        <PageHeader title="Settings" />
        <div className="mx-auto max-w-2xl px-4 py-4">
          <div className="h-32 animate-pulse rounded-card border border-rule bg-surface" />
        </div>
      </>
    );
  }

  const download = () => {
    const blob = new Blob([exportJSON()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ballast-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    push({ text: "Exported. Everything you have, in one file." });
  };

  return (
    <>
      <PageHeader title="Settings" />

      <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        {db.lanes.map((lane) => (
          <Panel
            key={lane.key}
            style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}
          >
            <PanelHeader title={lane.label} meta={`${lane.weeklyQuota}× a week`} />
            <div className="space-y-4 px-3 py-3">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Lane name">
                  {(id) => (
                    <TextInput
                      id={id}
                      value={lane.label}
                      onChange={(e) => setLane(lane.key, { label: e.target.value })}
                    />
                  )}
                </Field>
                <Field label="Identity">
                  {(id) => (
                    <TextInput
                      id={id}
                      value={lane.identity}
                      onChange={(e) => setLane(lane.key, { identity: e.target.value })}
                    />
                  )}
                </Field>
              </div>
              <Field
                label="Floor"
                hint="The smallest version that still keeps this lane alive. Editing it edits the floor commitment."
              >
                {(id) => (
                  <TextInput
                    id={id}
                    value={lane.floor}
                    onChange={(e) => setLaneFloor(lane.key, e.target.value)}
                    placeholder="Not set — this lane can go dark"
                  />
                )}
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Weekly quota">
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
                <Field label="Dark alarm after" hint="Days with nothing kept in this lane.">
                  {(id) => (
                    <TextInput
                      id={id}
                      type="number"
                      min={2}
                      max={30}
                      value={lane.darkAlarmDays}
                      onChange={(e) =>
                        setLane(lane.key, { darkAlarmDays: Number(e.target.value) })
                      }
                    />
                  )}
                </Field>
              </div>
              <Field label="Active days">
                {() => (
                  <div className="flex gap-1">
                    {DAY_LETTERS.map((letter, i) => {
                      const on = lane.activeDays.includes(i);
                      return (
                        <button
                          key={i}
                          type="button"
                          aria-pressed={on}
                          aria-label={`Day ${i}`}
                          onClick={() =>
                            setLane(lane.key, {
                              activeDays: on
                                ? lane.activeDays.filter((d) => d !== i)
                                : [...lane.activeDays, i].sort(),
                            })
                          }
                          className={cn(
                            "flex min-h-11 flex-1 items-center justify-center rounded-seam border text-13 sm:min-h-9",
                            on
                              ? "border-lane bg-lane text-panel"
                              : "border-rule-strong bg-surface text-dim"
                          )}
                        >
                          {letter}
                        </button>
                      );
                    })}
                  </div>
                )}
              </Field>
            </div>
          </Panel>
        ))}

        <Panel>
          <PanelHeader title="Capacity" />
          <div className="grid gap-4 px-3 py-3 sm:grid-cols-2">
            <Field label="Weekday base" hint="Points on a normal working day.">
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
            <Field label="Weekend base">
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
          <div className="border-t border-rule px-3 py-3">
            <p className="label mb-1.5">Order within a day</p>
            <Segmented
              label="Ordering"
              value={db.settings.ordering}
              onChange={(v) => setSettings({ ordering: v as typeof db.settings.ordering })}
              options={[
                { value: "cognitive-first", label: "Thinking first" },
                { value: "physical-first", label: "Training first" },
              ]}
            />
          </div>
          <PanelStatus>Capacity is clamped to 3–14. Below 5 the day plans floors only.</PanelStatus>
        </Panel>

        <Panel>
          <PanelHeader title="A fourth lane" />
          <PanelStatus>
            Three is the designed load — it is what the capacity budget, the floors and the
            balance ledger are built around. A fourth lane is deliberately not offered here.
          </PanelStatus>
        </Panel>

        <Panel>
          <PanelHeader title="Appearance" />
          <div className="px-3 py-3">
            <ThemeToggle />
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Your data" meta="stays on this device" />
          <div className="flex flex-wrap gap-2 px-3 py-3">
            <Button onClick={download}>Export as JSON</Button>
            <Button onClick={() => fileInput.current?.click()}>Import a file</Button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const ok = importJSON(await file.text());
                push({
                  text: ok
                    ? "Imported. Everything is where you left it."
                    : "That file is not a Ballast export. Nothing changed.",
                });
                e.target.value = "";
              }}
            />
            {confirmReset ? (
              <>
                <Button
                  variant="primary"
                  onClick={async () => {
                    await resetAll();
                    setConfirmReset(false);
                    push({ text: "Everything cleared, back to the defaults." });
                  }}
                >
                  Yes, erase everything
                </Button>
                <Button variant="quiet" onClick={() => setConfirmReset(false)}>
                  Keep it
                </Button>
              </>
            ) : (
              <Button onClick={() => setConfirmReset(true)}>Reset everything</Button>
            )}
          </div>
          <PanelStatus>
            No account, no server, no analytics. Export before you clear the browser.
          </PanelStatus>
        </Panel>
      </div>
    </>
  );
}
