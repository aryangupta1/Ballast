import type { Commitment, DB, Lane, Settings } from "@/lib/types";

export const DB_VERSION = 1;

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

export const DEFAULT_LANES: Lane[] = [
  {
    key: "body",
    label: "Body",
    identity: "Someone who trains",
    floor: "Put on shoes, walk 10 minutes",
    weeklyQuota: 4,
    activeDays: ALL_DAYS,
    darkAlarmDays: 5,
  },
  {
    key: "mind",
    label: "Mind",
    identity: "Someone who studies",
    floor: "Open the book to the marked page, read 5 minutes",
    weeklyQuota: 5,
    activeDays: ALL_DAYS,
    darkAlarmDays: 5,
  },
  {
    key: "work",
    label: "Work",
    identity: "Someone who ships",
    floor: "Write the one outcome for today, before email",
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

const t = "2026-01-01T00:00:00.000Z";

/**
 * The app is never empty on first run. Structure only — no invented history, so every
 * number on the balance and review screens is the user's own from day one.
 */
export const SEED_COMMITMENTS: Commitment[] = [
  {
    id: "seed-work-floor",
    lane: "work",
    action: "Write the one outcome for today, before opening email",
    minimumVersion: "Write one line: the single thing that matters today",
    load: 1,
    durationMin: 5,
    anchor: { type: "routine", routineLabel: "I park at the office" },
    prepSteps: ["Notebook on the desk, open"],
    frictionScore: 1,
    laws: { obvious: 3, attractive: 2, easy: 3, satisfying: 2 },
    cadence: { type: "days", days: WEEKDAYS },
    isFloor: true,
    order: 0,
    createdAt: t,
  },
  {
    id: "seed-work-deep",
    lane: "work",
    action: "Deep work — 90 minutes on the one thing that ships",
    minimumVersion: "Open the doc and write one paragraph",
    load: 3,
    durationMin: 90,
    anchor: { type: "time", time: "09:30" },
    location: "Desk, door shut",
    prepSteps: ["Tabs closed the night before", "Phone in a drawer"],
    frictionScore: 2,
    laws: { obvious: 3, attractive: 1, easy: 1, satisfying: 2 },
    cadence: { type: "quota", perWeek: 5 },
    isFloor: false,
    order: 1,
    createdAt: t,
  },
  {
    id: "seed-body-floor",
    lane: "body",
    action: "Put on shoes and walk 10 minutes",
    minimumVersion: "Shoes on, to the end of the street and back",
    load: 1,
    durationMin: 10,
    anchor: { type: "routine", routineLabel: "I close the laptop" },
    prepSteps: ["Shoes by the door"],
    frictionScore: 1,
    laws: { obvious: 2, attractive: 2, easy: 3, satisfying: 2 },
    cadence: { type: "days", days: ALL_DAYS },
    isFloor: true,
    order: 0,
    createdAt: t,
  },
  {
    id: "seed-body-gym",
    lane: "body",
    action: "Drive to the gym and train",
    minimumVersion: "Shoes on, 10-minute walk",
    load: 3,
    durationMin: 60,
    anchor: { type: "routine", routineLabel: "I close the laptop at 18:00", time: "18:15" },
    location: "The gym on the way home",
    bundleReward: "The podcast I only listen to in the car",
    prepSteps: ["Gym bag by the door", "Water bottle filled"],
    frictionScore: 3,
    laws: { obvious: 2, attractive: 2, easy: 1, satisfying: 2 },
    cadence: { type: "quota", perWeek: 4 },
    isFloor: false,
    order: 1,
    createdAt: t,
  },
  {
    id: "seed-mind-floor",
    lane: "mind",
    action: "Open the book to the marked page and read 5 minutes",
    minimumVersion: "Open the book, read one page",
    load: 1,
    durationMin: 5,
    anchor: { type: "routine", routineLabel: "I clear the dinner plates" },
    prepSteps: ["Book left open on the marked page"],
    frictionScore: 1,
    laws: { obvious: 3, attractive: 2, easy: 3, satisfying: 1 },
    cadence: { type: "days", days: ALL_DAYS },
    isFloor: true,
    order: 0,
    createdAt: t,
  },
  {
    id: "seed-mind-study",
    lane: "mind",
    action: "Study the course material for 50 minutes",
    minimumVersion: "Five minutes on the marked page",
    load: 2,
    durationMin: 50,
    anchor: { type: "routine", routineLabel: "dinner", time: "20:00" },
    location: "Kitchen table",
    prepSteps: ["Textbook open on the table", "Phone charging in the bedroom"],
    frictionScore: 2,
    laws: { obvious: 2, attractive: 1, easy: 2, satisfying: 1 },
    cadence: { type: "quota", perWeek: 5 },
    isFloor: false,
    order: 1,
    createdAt: t,
  },
];

export function emptyDB(): DB {
  return {
    version: DB_VERSION,
    lanes: DEFAULT_LANES.map((l) => ({ ...l })),
    commitments: SEED_COMMITMENTS.map((c) => ({ ...c })),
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

/** Floor suggestions offered during setup — the smallest version that still counts. */
export const FLOOR_SUGGESTIONS: Record<string, string[]> = {
  body: [
    "Put on shoes, walk 10 minutes",
    "One set of anything",
    "Five minutes of mobility on the floor",
  ],
  mind: [
    "Open the book to the marked page, read 5 minutes",
    "One flashcard round",
    "Read one page of the paper",
  ],
  work: [
    "Write tomorrow's single priority",
    "Write the one outcome for today, before email",
    "Open the doc and write one line",
  ],
};
