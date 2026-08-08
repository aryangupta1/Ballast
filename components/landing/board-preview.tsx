"use client";

import { BallastMeter } from "@/components/ui/ballast-meter";
import { LaneRail, type RailItem } from "@/components/ui/lane-rail";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";

/**
 * The hero visual is the real board, not a picture of one — the same meter, the same
 * lane rails, the same floor lines the app renders. A screenshot would go stale; this
 * cannot.
 */

const RAILS: {
  lane: "body" | "mind" | "work";
  label: string;
  identity: string;
  floor: string;
  pace: string;
  items: RailItem[];
}[] = [
  {
    lane: "body",
    label: "Body",
    identity: "Someone who trains",
    floor: "Put on shoes, walk 10 minutes",
    pace: "1 of 4 · 5 days left",
    items: [
      {
        id: "b1",
        title: "Shoes on, 10-minute walk",
        load: 1,
        status: "minimum",
        isFloor: true,
        note: "Gym cut to its minimum — 2 points left in the day",
      },
    ],
  },
  {
    lane: "mind",
    label: "Mind",
    identity: "Someone who studies",
    floor: "Open the book to the marked page, read 5 minutes",
    pace: "3 of 5 · 5 days left",
    items: [
      {
        id: "m0",
        title: "Open the book, read 5 minutes",
        load: 1,
        status: "minimum",
        isFloor: true,
      },
      { id: "m1", title: "Study block — 50 minutes", load: 2, status: "planned", time: "20:00" },
    ],
  },
  {
    lane: "work",
    label: "Work",
    identity: "Someone who ships",
    floor: "Write the one outcome for today",
    pace: "3 of 5 · 5 days left",
    items: [
      {
        id: "w0",
        title: "Write the one outcome, before email",
        load: 1,
        status: "full",
        isFloor: true,
        time: "08:10",
      },
      { id: "w1", title: "Deep work — pricing doc", load: 3, status: "deferred" },
    ],
  },
];

export function BoardPreview() {
  return (
    <Panel className="shadow-lift">
      <PanelHeader title="Tuesday — capacity 5" meta="held">
        <span className="label rounded-seam border border-rule-strong px-1.5 py-0.5 text-ink">
          Low capacity
        </span>
      </PanelHeader>

      <div className="border-b border-rule px-4 py-3">
        <BallastMeter
          capacity={5}
          segments={[
            { lane: "work", points: 1 },
            { lane: "mind", points: 3 },
            { lane: "body", points: 1 },
          ]}
        />
      </div>

      {RAILS.map((rail) => (
        <LaneRail
          key={rail.lane}
          lane={rail.lane}
          label={rail.label}
          identity={rail.identity}
          floor={rail.floor}
          pace={rail.pace}
          items={rail.items}
        />
      ))}

      <PanelStatus>
        Slept rough, sore, normal day ahead: 10 base → 5 today. Floors in first, the gym cut
        to its minimum, the deep work block set aside.
      </PanelStatus>
    </Panel>
  );
}
