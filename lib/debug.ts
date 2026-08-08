import { CAPACITY_MAX } from "@/lib/capacity";
import type {
  Commitment,
  DB,
  DebugCause,
  Lane,
  Law,
  Load,
  Settings,
} from "@/lib/types";

/**
 * The debugger. Every fix mutates a real record — there is no advice-only branch.
 * A fix returns the patches to apply plus the sentence that gets logged as a
 * SystemChange, so the history reads as a list of things that actually changed.
 */

export interface FixResult {
  commitment?: Partial<Commitment>;
  lane?: { key: Lane["key"]; patch: Partial<Lane> };
  settings?: Partial<Settings>;
  other?: { id: string; patch: Partial<Commitment> };
  /** logged verbatim as the SystemChange */
  applied: string;
}

export interface FixContext {
  db: DB;
  /** the commitment the planner or the user says got in the way */
  conflicting?: Commitment;
}

export interface Fix {
  id: string;
  label: string;
  /** fixes that cannot be invented for the user take one short input */
  input?: { label: string; placeholder: string };
  /** hidden when it would not change anything */
  available?: (c: Commitment, ctx: FixContext) => boolean;
  apply: (c: Commitment, ctx: FixContext, input?: string) => FixResult;
}

export interface Cause {
  key: DebugCause;
  answer: string;
  diagnosis: string;
  law?: Law;
  fixes: Fix[];
}

function bumpLaw(c: Commitment, law: Law, to = 3): Pick<Commitment, "laws"> {
  return { laws: { ...c.laws, [law]: Math.max(c.laws[law], to) as 0 | 1 | 2 | 3 } };
}

function earlierTime(time: string | undefined, minutes: number): string {
  const [h, m] = (time ?? "09:00").split(":").map(Number);
  const total = Math.max(0, h * 60 + m - minutes);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** The day of the week this commitment has actually been kept on most often. */
function bestDay(c: Commitment, db: DB): number {
  const counts = new Array(7).fill(0) as number[];
  for (const log of db.logs) {
    if (log.commitmentId !== c.id) continue;
    if (log.status !== "full" && log.status !== "minimum") continue;
    counts[new Date(`${log.date}T00:00:00`).getDay()] += 1;
  }
  const best = counts.indexOf(Math.max(...counts));
  return Math.max(...counts) > 0 ? best : 6; // Saturday when there is nothing to go on
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const CAUSES: Cause[] = [
  {
    key: "obvious",
    answer: "I forgot",
    diagnosis: "It is not obvious enough. The cue is missing, not the will.",
    law: "obvious",
    fixes: [
      {
        id: "stack-earlier",
        label: "Stack it on something earlier",
        available: (c, ctx) =>
          ctx.db.commitments.some(
            (o) => o.id !== c.id && o.lane === c.lane && !o.archivedAt
          ) || c.anchor.type === "time",
        apply: (c, ctx) => {
          if (c.anchor.type === "time") {
            const time = earlierTime(c.anchor.time, 60);
            return {
              commitment: { anchor: { ...c.anchor, time }, ...bumpLaw(c, "obvious") },
              applied: `Moved the anchor an hour earlier, to ${time}.`,
            };
          }
          const parent = ctx.db.commitments.find(
            (o) => o.id !== c.id && o.lane === c.lane && !o.archivedAt && o.isFloor
          ) ?? ctx.db.commitments.find((o) => o.id !== c.id && !o.archivedAt)!;
          return {
            commitment: {
              anchor: { type: "commitment", parentId: parent.id },
              ...bumpLaw(c, "obvious"),
            },
            applied: `Stacked it directly after "${parent.action}".`,
          };
        },
      },
      {
        id: "prep-tonight",
        label: "Add it to tonight's setup",
        input: { label: "What gets set out tonight", placeholder: "Gym bag by the door" },
        apply: (c, _ctx, input) => {
          const step = input?.trim() || "Set it out where you will trip over it";
          return {
            commitment: {
              prepSteps: [...c.prepSteps, step],
              frictionScore: Math.max(0, c.frictionScore - 1),
              ...bumpLaw(c, "obvious"),
            },
            applied: `Added a prep step: "${step}".`,
          };
        },
      },
      {
        id: "in-the-path",
        label: "Leave the object in your path",
        apply: (c) => ({
          commitment: {
            prepSteps: [...c.prepSteps, "Leave it physically in the way — you have to move it to get past"],
            frictionScore: Math.max(0, c.frictionScore - 1),
            ...bumpLaw(c, "obvious"),
          },
          applied: "Added a prep step that puts the object in your path.",
        }),
      },
    ],
  },
  {
    key: "attractive",
    answer: "I did not feel like it",
    diagnosis: "Nothing about it pulls. It needs something you already want attached to it.",
    law: "attractive",
    fixes: [
      {
        id: "bundle",
        label: "Pair it with something you already want",
        input: {
          label: "The thing you only get during this",
          placeholder: "The podcast I only listen to in the car",
        },
        apply: (c, _ctx, input) => {
          const reward = input?.trim() || "Something you only get during this";
          return {
            commitment: { bundleReward: reward, ...bumpLaw(c, "attractive") },
            applied: `Paired it with "${reward}" — only during this.`,
          };
        },
      },
      {
        id: "shrink-permanently",
        label: "Shrink it to the minimum, permanently",
        apply: (c) => ({
          commitment: {
            action: c.minimumVersion,
            load: 1 as Load,
            durationMin: Math.max(5, Math.round(c.durationMin / 3)),
            ...bumpLaw(c, "attractive", 2),
          },
          applied: `The commitment is now "${c.minimumVersion}" at load 1.`,
        }),
      },
    ],
  },
  {
    key: "easy",
    answer: "Too big, or I was too tired",
    diagnosis: "The ask is bigger than the worst day you will have this month.",
    law: "easy",
    fixes: [
      {
        id: "halve",
        label: "Halve it",
        apply: (c) => ({
          commitment: {
            durationMin: Math.max(2, Math.round(c.durationMin / 2)),
            load: Math.max(1, c.load - 1) as Load,
            ...bumpLaw(c, "easy"),
          },
          applied: `Halved to ${Math.max(2, Math.round(c.durationMin / 2))} minutes at load ${Math.max(1, c.load - 1)}.`,
        }),
      },
      {
        id: "drop-load",
        label: "Drop the load rating",
        available: (c) => c.load > 1,
        apply: (c) => ({
          commitment: { load: Math.max(1, c.load - 1) as Load },
          applied: `Load dropped from ${c.load} to ${Math.max(1, c.load - 1)}.`,
        }),
      },
      {
        id: "best-day",
        label: "Move it to your best day",
        apply: (c, ctx) => {
          const day = bestDay(c, ctx.db);
          return {
            commitment: { cadence: { type: "days", days: [day] }, ...bumpLaw(c, "easy", 2) },
            applied: `Moved to ${DAY_NAMES[day]} only — the day you actually keep it.`,
          };
        },
      },
    ],
  },
  {
    key: "satisfying",
    answer: "Nothing changed after",
    diagnosis: "There is no immediate marker, so the brain has nothing to bank.",
    law: "satisfying",
    fixes: [
      {
        id: "tally",
        label: "Turn on tally marking",
        available: (c) => !c.showTally,
        apply: (c) => ({
          commitment: { showTally: true, ...bumpLaw(c, "satisfying") },
          applied: "Tally marking is on — the stroke is cut the moment you log it.",
        }),
      },
      {
        id: "marker",
        label: "Add an immediate marker",
        input: {
          label: "What you do the second it is done",
          placeholder: "Tick the wall calendar",
        },
        apply: (c, _ctx, input) => {
          const marker = input?.trim() || "Mark it somewhere you will see tomorrow";
          return {
            commitment: { marker, ...bumpLaw(c, "satisfying") },
            applied: `Marker added: "${marker}".`,
          };
        },
      },
    ],
  },
  {
    key: "capacity",
    answer: "I ran out of day",
    diagnosis: "This is not a willpower problem. There were more points planned than the day held.",
    fixes: [
      {
        id: "reduce-quota",
        label: "Reduce this lane's quota",
        available: (c, ctx) => (ctx.db.lanes.find((l) => l.key === c.lane)?.weeklyQuota ?? 1) > 1,
        apply: (c, ctx) => {
          const lane = ctx.db.lanes.find((l) => l.key === c.lane)!;
          const next = Math.max(1, lane.weeklyQuota - 1);
          return {
            lane: { key: lane.key, patch: { weeklyQuota: next } },
            commitment:
              c.cadence.type === "quota"
                ? { cadence: { type: "quota", perWeek: Math.max(1, c.cadence.perWeek - 1) } }
                : undefined,
            applied: `${lane.label} quota reduced to ${next} a week.`,
          };
        },
      },
      {
        id: "raise-capacity",
        label: "Raise the daily capacity",
        available: (_c, ctx) => ctx.db.settings.baseWeekday < CAPACITY_MAX,
        apply: (_c, ctx) => {
          const next = Math.min(CAPACITY_MAX, ctx.db.settings.baseWeekday + 1);
          return {
            settings: { baseWeekday: next },
            applied: `Weekday capacity raised to ${next} points.`,
          };
        },
      },
      {
        id: "morning-slot",
        label: "Move it to the morning slot",
        apply: (c, ctx) => {
          const time = earlierTime(ctx.db.settings.wakeTime, -30);
          return {
            commitment: { anchor: { type: "time", time } },
            applied: `Moved to ${time}, before the day can take it.`,
          };
        },
      },
    ],
  },
  {
    key: "collision",
    answer: "Another lane ate it",
    diagnosis: "Two commitments wanted the same hours. One of them has to move.",
    fixes: [
      {
        id: "move-this",
        label: "Move this one to the morning",
        apply: (c, ctx) => {
          const time = earlierTime(ctx.db.settings.wakeTime, -30);
          return {
            commitment: { anchor: { type: "time", time } },
            applied: `Moved to ${time}, clear of the other lane.`,
          };
        },
      },
      {
        id: "move-other",
        label: "Move the other one instead",
        available: (_c, ctx) => Boolean(ctx.conflicting),
        apply: (c, ctx) => {
          const other = ctx.conflicting!;
          if (other.cadence.type === "days") {
            const day = bestDay(other, ctx.db);
            return {
              other: { id: other.id, patch: { cadence: { type: "days", days: [day] } } },
              applied: `"${other.action}" moved to ${DAY_NAMES[day]}.`,
            };
          }
          return {
            other: {
              id: other.id,
              patch: { load: Math.max(1, other.load - 1) as Load },
            },
            applied: `"${other.action}" dropped to load ${Math.max(1, other.load - 1)}.`,
          };
        },
      },
    ],
  },
];

/** The commitment most likely to have taken the hours — another lane, same day, heaviest. */
export function findConflicting(c: Commitment, db: DB): Commitment | undefined {
  const others = db.commitments.filter(
    (o) => o.id !== c.id && !o.archivedAt && !o.isFloor && o.lane !== c.lane
  );
  if (others.length === 0) return undefined;
  const time = c.anchor.time;
  if (time) {
    const [h, m] = time.split(":").map(Number);
    const target = h * 60 + m;
    const near = others
      .filter((o) => o.anchor.time)
      .map((o) => {
        const [oh, om] = o.anchor.time!.split(":").map(Number);
        return { o, distance: Math.abs(oh * 60 + om - target) };
      })
      .sort((a, b) => a.distance - b.distance)[0];
    if (near && near.distance < 180) return near.o;
  }
  return [...others].sort((a, b) => b.load - a.load)[0];
}

export const LAW_LABEL: Record<Law, string> = {
  obvious: "Obvious",
  attractive: "Attractive",
  easy: "Easy",
  satisfying: "Satisfying",
};

/** The four fast questions asked when a commitment is written. */
export const LAW_QUESTIONS: { law: Law; question: string }[] = [
  { law: "obvious", question: "Will the cue find you, without you looking for it?" },
  { law: "attractive", question: "Do you want to do it, or only to have done it?" },
  { law: "easy", question: "Could you do the minimum on your worst day this month?" },
  { law: "satisfying", question: "Does anything change the moment you finish?" },
];

export const LAW_ANSWERS: { value: 0 | 1 | 2 | 3; label: string }[] = [
  { value: 1, label: "No" },
  { value: 2, label: "Partly" },
  { value: 3, label: "Yes" },
];

/**
 * A miss with no fix behind it is evidence the weakest axis is the one failing, so it
 * drops by one. The debugger raises it again when something actually changes. Capped at
 * one step per close-out so a fortnight offline cannot zero a commitment.
 */
export function decayLaws(laws: Record<Law, 0 | 1 | 2 | 3>): Record<Law, 0 | 1 | 2 | 3> {
  const order: Law[] = ["easy", "obvious", "attractive", "satisfying"];
  let weakest: Law | null = null;
  for (const law of order) {
    if (laws[law] > 0 && (weakest === null || laws[law] < laws[weakest])) weakest = law;
  }
  if (!weakest) return laws;
  return { ...laws, [weakest]: (laws[weakest] - 1) as 0 | 1 | 2 | 3 };
}
