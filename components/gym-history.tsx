"use client";

import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { shortDate } from "@/lib/date";
import { allExercises, type ExerciseSummary } from "@/lib/gym";
import { LANE_COLOR } from "@/lib/lanes";
import { useBallast } from "@/lib/store";

/** Top-set estimated 1RM across sessions. Enough to see whether the line is going up. */
function Trend({ points }: { points: number[] }) {
  if (points.length < 2) {
    return <span className="data text-12 text-dim">one session</span>;
  }
  const w = 72;
  const h = 20;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const d = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - ((p - min) / span) * (h - 2) - 1;
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg width={w} height={h} fill="none" aria-hidden="true" className="shrink-0">
      <path d={d} stroke="var(--lane)" strokeWidth={1.5} />
      <circle
        cx={w}
        cy={h - ((points[points.length - 1] - min) / span) * (h - 2) - 1}
        r={2}
        fill="var(--lane)"
      />
    </svg>
  );
}

function Row({ summary }: { summary: ExerciseSummary }) {
  const climbing =
    summary.trend.length > 1 &&
    summary.trend[summary.trend.length - 1] >= Math.max(...summary.trend);

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="truncate text-15 text-ink">{summary.exercise}</p>
        <p className="data text-12 text-dim">
          {summary.sessions} session{summary.sessions === 1 ? "" : "s"} · last{" "}
          {shortDate(summary.lastDate)}
        </p>
      </div>

      <Trend points={summary.trend} />

      <div className="text-right">
        <p className="data text-13 text-ink">
          {summary.best.weight}
          <span className="text-dim">×</span>
          {summary.best.reps}
        </p>
        <p className="label">
          best{climbing ? "" : ` · ${shortDate(summary.best.date)}`}
        </p>
      </div>

      <div className="w-16 text-right">
        <p className="data text-13 text-ink">{summary.latest.oneRepMax}</p>
        <p className="label">est 1rm</p>
      </div>
    </li>
  );
}

export function GymHistory({ exercise }: { exercise?: string }) {
  const db = useBallast((s) => s.db);
  const all = allExercises(db);
  const shown = exercise
    ? all.filter((e) => e.exercise.toLowerCase() === exercise.toLowerCase())
    : all;

  return (
    <Panel style={{ ["--lane" as string]: LANE_COLOR.body } as React.CSSProperties}>
      <PanelHeader title="Exercises" meta={`${shown.length}`} />
      {shown.length === 0 ? (
        <p className="px-3 py-3 text-13 text-dim">
          Nothing logged yet. Sets recorded in a gym session show up here with the best you
          have hit and whether the line is moving.
        </p>
      ) : (
        <ul className="divide-y divide-rule">
          {shown.map((s) => (
            <Row key={s.exercise} summary={s} />
          ))}
        </ul>
      )}
      <PanelStatus>
        Best is ranked by estimated one-rep max, so five good reps can outrank a heavy single.
      </PanelStatus>
    </Panel>
  );
}
