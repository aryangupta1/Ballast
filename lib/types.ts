export type LaneKey = "body" | "mind" | "work";
export type Law = "obvious" | "attractive" | "easy" | "satisfying";
export type Load = 1 | 2 | 3;
export type LogStatus = "full" | "minimum" | "deferred" | "missed";
export type DebugCause = Law | "capacity" | "collision";

export interface Lane {
  key: LaneKey;
  label: string;
  identity: string;
  floor: string;
  weeklyQuota: number;
  /** 0 = Sunday */
  activeDays: number[];
  darkAlarmDays: number;
}

export interface Anchor {
  type: "routine" | "time" | "commitment";
  routineLabel?: string;
  time?: string;
  parentId?: string;
}

export type Cadence =
  | { type: "quota"; perWeek: number }
  | { type: "days"; days: number[] };

export interface Commitment {
  id: string;
  lane: LaneKey;
  action: string;
  /** mandatory — the version that still counts on a bad day */
  minimumVersion: string;
  load: Load;
  durationMin: number;
  anchor: Anchor;
  location?: string;
  bundleReward?: string;
  prepSteps: string[];
  /** 0–5, lower is better */
  frictionScore: number;
  laws: Record<Law, 0 | 1 | 2 | 3>;
  cadence: Cadence;
  isFloor: boolean;
  order: number;
  createdAt: string;
  archivedAt?: string;
  /** debugger fixes for the satisfying axis */
  showTally?: boolean;
  marker?: string;
}

export interface CheckIn {
  /** YYYY-MM-DD local */
  date: string;
  sleep: "rough" | "ok" | "good";
  body: "sore" | "normal" | "fresh";
  dayAhead: "crushed" | "normal" | "open";
  capacity: number;
  triage: boolean;
}

export interface LogEntry {
  id: string;
  commitmentId: string;
  lane: LaneKey;
  date: string;
  status: LogStatus;
  loadSpent: number;
  sessionSeconds?: number;
  note?: string;
  createdAt: string;
}

export interface GymSet {
  id: string;
  logId: string;
  exercise: string;
  setIndex: number;
  reps: number;
  weight?: number;
  unit: "kg" | "lb";
}

/** Every debugger fix ever applied. */
export interface SystemChange {
  id: string;
  commitmentId: string;
  cause: DebugCause;
  fixApplied: string;
  date: string;
}

export interface Review {
  id: string;
  weekOf: string;
  redesignFocus: string;
  createdAt: string;
}

export interface Settings {
  baseWeekday: number;
  baseWeekend: number;
  wakeTime: string;
  sleepTime: string;
  /** display order within a day */
  ordering: "cognitive-first" | "physical-first";
  onboarded: boolean;
}

export interface DB {
  version: number;
  lanes: Lane[];
  commitments: Commitment[];
  checkIns: CheckIn[];
  logs: LogEntry[];
  gymSets: GymSet[];
  systemChanges: SystemChange[];
  reviews: Review[];
  settings: Settings;
  /** date -> commitment ids the user pulled back into the plan */
  pullIns: Record<string, string[]>;
  /** date -> commitment ids the user pushed out of the plan */
  pushOuts: Record<string, string[]>;
  /** last date whose plan has been closed out into `missed` logs */
  closedThrough: string | null;
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}
