"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/field";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { formatDuration, shortDate } from "@/lib/date";
import { beatsBest, exerciseSummary } from "@/lib/gym";
import { plateMath } from "@/lib/session";
import { useBallast } from "@/lib/store";
import type { Commitment, GymSet } from "@/lib/types";
import { cn } from "@/lib/utils";

interface DraftSet {
  reps: number;
  weight: number;
  logged: boolean;
}

const REST_SECONDS = 90;

export function GymLogger({
  commitment,
  onSets,
}: {
  commitment: Commitment;
  onSets: (sets: Omit<GymSet, "id" | "logId">[]) => void;
}) {
  const db = useBallast((s) => s.db);
  const [exercise, setExercise] = useState("");
  const [sets, setSets] = useState<DraftSet[]>([]);
  const [rest, setRest] = useState<number | null>(null);

  // last session's numbers, for progressive overload
  const previous = useMemo(() => {
    const byLog = new Map(db.logs.map((l) => [l.id, l]));
    const mine = db.gymSets
      .filter((s) => s.exercise.toLowerCase() === exercise.trim().toLowerCase())
      .map((s) => ({ set: s, date: byLog.get(s.logId)?.date ?? "" }))
      .filter((s) => s.date);
    if (mine.length === 0) return null;
    const latest = mine.map((m) => m.date).sort().pop()!;
    return {
      date: latest,
      sets: mine.filter((m) => m.date === latest).map((m) => m.set).sort((a, b) => a.setIndex - b.setIndex),
    };
  }, [db, exercise]);

  const exercises = useMemo(
    () => [...new Set(db.gymSets.map((s) => s.exercise))].sort(),
    [db.gymSets]
  );

  const best = useMemo(
    () => (exercise.trim() ? exerciseSummary(db, exercise.trim()) : null),
    [db, exercise]
  );

  useEffect(() => {
    if (rest === null) return;
    if (rest <= 0) return;
    const t = setTimeout(() => setRest((r) => (r === null ? null : r - 1)), 1000);
    return () => clearTimeout(t);
  }, [rest]);

  const addSet = () => {
    const last = sets[sets.length - 1];
    const seed = last ?? {
      reps: previous?.sets[0]?.reps ?? 8,
      weight: previous?.sets[0]?.weight ?? 40,
    };
    setSets((s) => [...s, { reps: seed.reps, weight: seed.weight, logged: false }]);
  };

  const logSet = (index: number) => {
    setSets((s) => s.map((x, i) => (i === index ? { ...x, logged: true } : x)));
    setRest(REST_SECONDS);
  };

  const sameAsLast = () => {
    if (!previous) return;
    setSets(
      previous.sets.map((s) => ({ reps: s.reps, weight: s.weight ?? 0, logged: false }))
    );
  };

  const commit = () => {
    const logged = sets.filter((s) => s.logged);
    if (!exercise.trim() || logged.length === 0) return;
    onSets(
      logged.map((s, i) => ({
        exercise: exercise.trim(),
        setIndex: i + 1,
        reps: s.reps,
        weight: s.weight,
        unit: "kg" as const,
      }))
    );
    setSets([]);
    setExercise("");
  };

  const target = sets[sets.length - 1]?.weight ?? 0;
  const plates = plateMath(target);

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader title="Exercise" meta={commitment.action} />
        <div className="space-y-3 px-3 py-3">
          <TextInput
            list="ballast-exercises"
            value={exercise}
            onChange={(e) => setExercise(e.target.value)}
            placeholder="Back squat"
            aria-label="Exercise"
          />
          <datalist id="ballast-exercises">
            {exercises.map((e) => (
              <option key={e} value={e} />
            ))}
          </datalist>

          {previous ? (
            <div className="rounded-seam border border-rule bg-panel px-2.5 py-2">
              <p className="label mb-1">Last time · {previous.date}</p>
              <p className="data text-13 text-ink">
                {previous.sets
                  .map((s) => `${s.reps}×${s.weight ?? 0}${s.unit}`)
                  .join("   ")}
              </p>
              <Button size="sm" className="mt-2" onClick={sameAsLast}>
                Same as last time
              </Button>
              {best ? (
                <p className="data mt-2 text-12 text-dim">
                  Best {best.best.weight}×{best.best.reps} on {shortDate(best.best.date)} ·
                  est 1RM {best.best.oneRepMax}
                </p>
              ) : null}
            </div>
          ) : exercise.trim() ? (
            <p className="text-13 text-dim">First time on this one. Today sets the baseline.</p>
          ) : null}
        </div>
      </Panel>

      <Panel>
        <PanelHeader title="Sets" meta={`${sets.filter((s) => s.logged).length} logged`} />
        {sets.length === 0 ? (
          <p className="px-3 py-3 text-13 text-dim">No sets yet. Add one and log it in two taps.</p>
        ) : (
          <ul className="divide-y divide-rule">
            {sets.map((s, i) => (
              <li key={i} className="flex items-center gap-2 px-3 py-2">
                <span className="data w-6 shrink-0 text-13 text-dim">{i + 1}</span>
                <label className="flex items-center gap-1">
                  <input
                    type="number"
                    inputMode="numeric"
                    value={s.reps}
                    onChange={(e) =>
                      setSets((all) =>
                        all.map((x, j) => (j === i ? { ...x, reps: Number(e.target.value) } : x))
                      )
                    }
                    className="data h-11 w-14 rounded-seam border border-rule-strong bg-surface px-2 text-right text-15 sm:h-9"
                    aria-label={`Set ${i + 1} reps`}
                  />
                  <span className="label">reps</span>
                </label>
                <label className="flex items-center gap-1">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    value={s.weight}
                    onChange={(e) =>
                      setSets((all) =>
                        all.map((x, j) => (j === i ? { ...x, weight: Number(e.target.value) } : x))
                      )
                    }
                    className="data h-11 w-20 rounded-seam border border-rule-strong bg-surface px-2 text-right text-15 sm:h-9"
                    aria-label={`Set ${i + 1} weight`}
                  />
                  <span className="label">kg</span>
                </label>
                {exercise.trim() && beatsBest(db, exercise.trim(), s.weight, s.reps) ? (
                  <span className="label rounded-seam border border-lane px-1.5 py-0.5 text-lane">
                    Best
                  </span>
                ) : null}
                <Button
                  size="sm"
                  variant={s.logged ? "quiet" : "primary"}
                  className="ml-auto"
                  onClick={() => logSet(i)}
                  disabled={s.logged}
                >
                  {s.logged ? "Logged" : "Log set"}
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-2 border-t border-rule px-3 py-2">
          <Button onClick={addSet}>Add a set</Button>
          <Button
            variant="primary"
            onClick={commit}
            disabled={!exercise.trim() || sets.every((s) => !s.logged)}
          >
            Save this exercise
          </Button>
        </div>
        {target > 20 ? (
          <PanelStatus>
            {plates.plates.length > 0
              ? `Per side: ${plates.plates.join(" + ")}${plates.exact ? "" : " (closest)"}`
              : "Bar only."}
          </PanelStatus>
        ) : null}
      </Panel>

      {rest !== null ? (
        <Panel>
          <PanelHeader title="Rest" />
          <div className="flex items-center justify-between px-4 py-3">
            <span className={cn("data text-34", rest <= 0 ? "text-lane" : "text-ink")}>
              {formatDuration(Math.max(0, rest))}
            </span>
            <div className="flex gap-2">
              <Button onClick={() => setRest(REST_SECONDS)}>Restart</Button>
              <Button onClick={() => setRest(null)}>Dismiss</Button>
            </div>
          </div>
          <PanelStatus>
            {rest <= 0 ? "Rest is up. Next set." : "Autostarted when you logged the set."}
          </PanelStatus>
        </Panel>
      ) : null}
    </div>
  );
}
