export type LaneKey = "body" | "mind" | "work";
export type Load = 1 | 2 | 3;

export interface LaneMeta {
  key: LaneKey;
  label: string;
  identity: string;
  floor: string;
  /** css var reference — assign to `--lane` on a container */
  color: string;
}

/** Three is the designed load. A fourth lane is a settings-level warning, not a default. */
export const LANES: LaneMeta[] = [
  {
    key: "body",
    label: "Body",
    identity: "Someone who trains",
    floor: "Put on shoes, walk 10 minutes",
    color: "var(--lane-body)",
  },
  {
    key: "mind",
    label: "Mind",
    identity: "Someone who studies",
    floor: "Open the book to the marked page, read 5 minutes",
    color: "var(--lane-mind)",
  },
  {
    key: "work",
    label: "Work",
    identity: "Someone who ships",
    floor: "Write tomorrow's single priority",
    color: "var(--lane-work)",
  },
];

export const LANE_COLOR: Record<LaneKey, string> = {
  body: "var(--lane-body)",
  mind: "var(--lane-mind)",
  work: "var(--lane-work)",
};

export const LOAD_LABEL: Record<Load, string> = {
  1: "Light",
  2: "Standard",
  3: "Heavy",
};

/** Style object that scopes a lane hue to a subtree. */
export function laneStyle(lane: LaneKey): React.CSSProperties {
  return { ["--lane" as string]: LANE_COLOR[lane] } as React.CSSProperties;
}
