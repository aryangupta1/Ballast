import type { Commitment, DB, Lane, LaneKey, Settings } from "@/lib/types";
import { newId } from "@/lib/types";

export const DB_VERSION = 1;

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

/**
 * Lane structure only. Nothing here is a commitment — the app ships with an empty board
 * and everything on it is written by the person using it during setup.
 */
export const DEFAULT_LANES: Lane[] = [
  {
    key: "body",
    label: "Body",
    identity: "Someone who trains",
    floor: "",
    weeklyQuota: 4,
    activeDays: ALL_DAYS,
    darkAlarmDays: 5,
  },
  {
    key: "mind",
    label: "Mind",
    identity: "Someone who studies",
    floor: "",
    weeklyQuota: 5,
    activeDays: ALL_DAYS,
    darkAlarmDays: 5,
  },
  {
    key: "work",
    label: "Work",
    identity: "Someone who ships",
    floor: "",
    weeklyQuota: 5,
    activeDays: WEEKDAYS,
    darkAlarmDays: 5,
  },
];

export const DEFAULT_SETTINGS: Settings = {
  baseWeekday: 10,
  baseWeekend: 8,
  wakeTime: "06:30",
  sleepTime: "22:30",
  ordering: "cognitive-first",
  onboarded: false,
};

export function emptyDB(): DB {
  return {
    version: DB_VERSION,
    lanes: DEFAULT_LANES.map((l) => ({ ...l })),
    commitments: [],
    checkIns: [],
    logs: [],
    gymSets: [],
    systemChanges: [],
    reviews: [],
    settings: { ...DEFAULT_SETTINGS },
    pullIns: {},
    pushOuts: {},
    closedThrough: null,
  };
}

/** The floor a lane writes in setup becomes a real commitment, always scheduled. */
export function makeFloorCommitment(lane: Lane, text: string): Commitment {
  return {
    id: newId(),
    lane: lane.key,
    action: text,
    minimumVersion: text,
    load: 1,
    durationMin: 5,
    anchor: { type: "routine", routineLabel: "" },
    prepSteps: [],
    frictionScore: 1,
    laws: { obvious: 2, attractive: 1, easy: 3, satisfying: 1 },
    cadence: { type: "days", days: lane.activeDays },
    isFloor: true,
    order: -1,
    createdAt: new Date().toISOString(),
  };
}

/** Offered as one-tap starting points in setup. Nothing is written until you pick one. */
export const FLOOR_SUGGESTIONS: Record<LaneKey, string[]> = {
  body: [
    "Put on shoes, walk 10 minutes",
    "One set of anything",
    "Five minutes of mobility on the floor",
  ],
  mind: [
    "Open the book to the marked page, read 5 minutes",
    "One round of flashcards",
    "Read one page",
  ],
  work: [
    "Write tomorrow's single priority",
    "Write the one outcome for today, before email",
    "Open the doc and write one line",
  ],
};

/** Placeholder text only — these are never saved for you. */
export const EXAMPLE_COMMITMENTS: Record<
  LaneKey,
  { anchor: string; action: string; minimum: string }
> = {
  body: {
    anchor: "I close the laptop at 18:00",
    action: "drive to the gym and train",
    minimum: "shoes on, 10-minute walk",
  },
  mind: {
    anchor: "dinner",
    action: "open the textbook to the marked page and study for 50 minutes",
    minimum: "five minutes on the marked page",
  },
  work: {
    anchor: "I park at the office",
    action: "write the one outcome for today before opening email",
    minimum: "write one line",
  },
};
