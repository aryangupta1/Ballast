"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { LANES, LANE_COLOR, LOAD_LABEL, type LaneKey, type Load } from "@/lib/lanes";
import { Panel, PanelHeader, PanelBody, PanelStatus, LoadPips } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { ThrowSwitch } from "@/components/ui/throw-switch";
import { BallastMeter, meterStatus } from "@/components/ui/ballast-meter";
import { LaneRail, NotToday, type RailItem } from "@/components/ui/lane-rail";
import { Tally, TallyLedger } from "@/components/ui/tally";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  BallastMark,
  IconDebug,
  IconDefer,
  IconFloor,
  IconSession,
  IconThrow,
  IconTriage,
} from "@/components/icons";

/* -------------------------------------------------------------------------- */

const SECTIONS = [
  ["tokens", "Colour"],
  ["type", "Type"],
  ["form", "Form"],
  ["meter", "Ballast meter"],
  ["lanes", "Lane rails"],
  ["switch", "Throw switch"],
  ["tally", "Tally marks"],
  ["icons", "Icons"],
  ["controls", "Controls"],
  ["motion", "Motion"],
  ["copy", "Copy"],
] as const;

function Section({
  id,
  index,
  title,
  intent,
  children,
}: {
  id: string;
  index: string;
  title: string;
  intent: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-16 border-t border-rule pt-8">
      <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="data text-12 text-dim">{index}</span>
        <h2 className="display text-24 text-ink">{title}</h2>
        <p className="text-13 text-dim basis-full sm:basis-auto max-w-prose">{intent}</p>
      </div>
      {children}
    </section>
  );
}

/* --------------------------------- colour --------------------------------- */

const TOKENS: { name: string; light: string; dark: string; use: string; css: string }[] = [
  { name: "panel", light: "#DEE1E0", dark: "#15181A", use: "app ground — cool concrete", css: "var(--panel)" },
  { name: "surface", light: "#EDEFED", dark: "#1E2225", use: "cards, raised controls", css: "var(--surface)" },
  { name: "sunk", light: "#D5D9D8", dark: "#101315", use: "meter tracks, switch wells", css: "var(--sunk)" },
  { name: "ink", light: "#14181B", dark: "#E9ECEA", use: "primary text", css: "var(--ink)" },
  { name: "ink-dim", light: "#5A6165", dark: "#8C9499", use: "labels, meta", css: "var(--ink-dim)" },
  { name: "rule", light: "#C3C7C6", dark: "#2C3235", use: "hairlines, panel seams", css: "var(--rule)" },
  { name: "rule-strong", light: "#A9AEAE", dark: "#3D4548", use: "control edges", css: "var(--rule-strong)" },
  { name: "body", light: "#A2402C", dark: "#C9614A", use: "Body lane", css: "var(--lane-body)" },
  { name: "mind", light: "#2F4E8C", dark: "#5A81C4", use: "Mind lane", css: "var(--lane-mind)" },
  { name: "work", light: "#3F6144", dark: "#5E8C63", use: "Work lane", css: "var(--lane-work)" },
  { name: "over", light: "#B0791C", dark: "#D8A343", use: "over-capacity only — never decorative", css: "var(--over)" },
];

function ColourTable() {
  return (
    <Panel>
      <PanelHeader title="Tokens" meta={`${TOKENS.length} total`} />
      <div className="divide-y divide-rule">
        {TOKENS.map((t) => (
          <div
            key={t.name}
            className="grid grid-cols-[28px_1fr] items-center gap-3 px-3 py-2 sm:grid-cols-[28px_140px_1fr_auto]"
          >
            <span
              className="h-7 w-7 rounded-seam border border-rule"
              style={{ background: t.css }}
            />
            <span className="data text-13 text-ink">{t.name}</span>
            <span className="col-span-2 text-13 text-dim sm:col-span-1">{t.use}</span>
            <span className="data col-span-2 text-12 text-dim sm:col-span-1">
              {t.light} · {t.dark}
            </span>
          </div>
        ))}
      </div>
      <PanelStatus>
        Lane hues are matched in luminance — no lane reads as more important. They appear
        as 1px rules, small state fills and tally strokes, never as blocks of colour.
      </PanelStatus>
    </Panel>
  );
}

/* ---------------------------------- type ---------------------------------- */

const SCALE = [
  { px: 48, cls: "text-48", use: "one number, one screen" },
  { px: 34, cls: "text-34", use: "screen title" },
  { px: 24, cls: "text-24", use: "section head" },
  { px: 18, cls: "text-18", use: "lane label, item title" },
  { px: 15, cls: "text-15", use: "body" },
  { px: 13, cls: "text-13", use: "meta, secondary" },
  { px: 12, cls: "text-12", use: "labels, data captions" },
];

/* --------------------------------- scenes --------------------------------- */

type Scene = "full" | "held";

const SCENES: Record<
  Scene,
  {
    capacity: number;
    label: string;
    caption: string;
    rails: Record<LaneKey, { pace: string; items: RailItem[] }>;
    notToday: (RailItem & { lane: LaneKey; overageIfPulled: number })[];
  }
> = {
  full: {
    capacity: 10,
    label: "Wednesday — capacity 10",
    caption: "Everything fits. Nine points planned, one spare.",
    rails: {
      body: {
        pace: "2 of 4 · 3 days left",
        items: [
          { id: "b1", title: "Gym — lower body", load: 3, status: "planned", time: "18:15" },
        ],
      },
      mind: {
        pace: "3 of 5 · 3 days left",
        items: [
          { id: "m1", title: "Textbook, 50 minutes", load: 2, status: "planned", time: "20:00" },
        ],
      },
      work: {
        pace: "3 of 5 · 3 days left",
        items: [
          { id: "w0", title: "One outcome, before email", load: 1, status: "full", time: "08:10", isFloor: true },
          { id: "w1", title: "Deep work — pricing doc", load: 3, status: "planned", time: "09:30" },
        ],
      },
    },
    notToday: [],
  },
  held: {
    capacity: 5,
    label: "Tuesday — capacity 5",
    caption:
      "Slept rough, sore, normal day ahead: 10 base → 5 today. Floors in first, gym cut to its minimum, deep work set aside.",
    rails: {
      body: {
        pace: "1 of 4 · 5 days left",
        items: [
          {
            id: "b1",
            title: "Shoes on, 10-minute walk",
            load: 1,
            status: "minimum",
            isFloor: true,
            note: "Gym cut to its minimum — 2 points left after floors",
          },
        ],
      },
      mind: {
        pace: "3 of 5 · 5 days left",
        items: [
          { id: "m0", title: "Open the book, read 5 minutes", load: 1, status: "minimum", isFloor: true },
          { id: "m1", title: "Study block — 50 minutes", load: 2, status: "deferred" },
        ],
      },
      work: {
        pace: "3 of 5 · 5 days left",
        items: [
          { id: "w0", title: "Write tomorrow's one priority", load: 1, status: "minimum", isFloor: true },
          { id: "w1", title: "Deep work — pricing doc", load: 3, status: "deferred" },
        ],
      },
    },
    notToday: [
      { id: "w1", lane: "work", title: "Deep work — pricing doc", load: 3, status: "deferred", overageIfPulled: 1 },
      { id: "m1", lane: "mind", title: "Study block — 50 minutes", load: 2, status: "deferred", overageIfPulled: 0 },
    ],
  },
};

function sceneSegments(scene: Scene) {
  const s = SCENES[scene];
  return (Object.keys(s.rails) as LaneKey[]).map((lane) => ({
    lane,
    points: s.rails[lane].items
      .filter((i) => i.status !== "deferred")
      .reduce((sum, i) => sum + i.load, 0),
  }));
}

/* -------------------------------------------------------------------------- */

export function Styleguide() {
  const reduced = useReducedMotion();

  // meter playground
  const [load, setLoad] = useState<Record<LaneKey, number>>({ body: 3, mind: 2, work: 4 });
  const [capacity, setCapacity] = useState(10);
  const planned = load.body + load.mind + load.work;

  // lane scene
  const [scene, setScene] = useState<Scene>("held");

  // switches
  const [switches, setSwitches] = useState<Record<string, boolean>>({
    body: true,
    mind: false,
    work: false,
    plain: false,
  });

  // tally
  const [votes, setVotes] = useState<Record<LaneKey, number>>({ body: 12, mind: 7, work: 23 });

  // defer demo
  const [inPlan, setInPlan] = useState(true);

  return (
    <div className="min-h-dvh">
      {/* header strip */}
      <header className="sticky top-0 z-20 border-b border-rule bg-panel/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1180px] items-center gap-3 px-4">
          <BallastMark size={22} className="shrink-0 text-ink" />
          <span className="display text-18 text-ink">Ballast</span>
          <span className="label hidden sm:inline">Styleguide · M1</span>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/"
              className="label flex min-h-11 items-center rounded-seam px-2 hover:text-ink sm:min-h-9"
            >
              Home
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1180px] px-4 pb-24">
        {/* masthead */}
        <div className="grid gap-6 py-10 lg:grid-cols-[1fr_320px] lg:items-end">
          <div>
            <h1 className="display text-34 text-ink sm:text-48">Dispatch Board</h1>
            <p className="mt-3 max-w-prose text-15 text-dim">
              A control room deciding where finite power goes. Dense, ruled, legible at a
              glance — every element reads as a real control with a real state. Three lanes
              running in parallel is both the data model and the visual identity.
            </p>
          </div>
          <Panel>
            <PanelHeader title="Not in this system" />
            <PanelBody className="space-y-1 p-3 text-13 text-dim">
              <p>Cream + serif + terracotta. Acid-green on near-black.</p>
              <p>Gradients, mesh, glass, glow. Everything rounded-2xl on soft shadows.</p>
              <p>Inter everywhere. Emoji as icons. Centred pill hero.</p>
            </PanelBody>
          </Panel>
        </div>

        <div className="lg:grid lg:grid-cols-[160px_1fr] lg:gap-10">
          {/* contents */}
          <nav className="hidden lg:block">
            <div className="sticky top-20">
              <p className="label mb-2">Contents</p>
              <ol className="space-y-1">
                {SECTIONS.map(([id, title], i) => (
                  <li key={id} className="flex gap-2">
                    <span className="data text-12 text-dim">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <a href={`#${id}`} className="text-13 text-dim hover:text-ink">
                      {title}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>

          <main className="space-y-10">
            {/* 01 colour ------------------------------------------------- */}
            <Section
              id="tokens"
              index="01"
              title="Colour"
              intent="Three lane hues are functional — they encode the model. Dark mode is designed separately, not inverted."
            >
              <ColourTable />
            </Section>

            {/* 02 type ---------------------------------------------------- */}
            <Section
              id="type"
              index="02"
              title="Type"
              intent="Bricolage Grotesque for display, Instrument Sans for body, Geist Mono with tabular numerals for every number in the app."
            >
              <div className="grid gap-4 lg:grid-cols-3">
                <Panel>
                  <PanelHeader title="Display" meta="Bricolage 700" />
                  <PanelBody>
                    <p className="display text-34 text-ink">Body Mind Work</p>
                    <p className="mt-2 text-13 text-dim">
                      Lane labels and screen headers only. Tight tracking, never centred.
                    </p>
                  </PanelBody>
                </Panel>
                <Panel>
                  <PanelHeader title="Body" meta="Instrument 400/500" />
                  <PanelBody>
                    <p className="text-15 text-ink">
                      After I close the laptop at 18:00, I put on shoes and drive to the gym.
                    </p>
                    <p className="mt-2 text-13 text-dim">
                      Sentence case, plain verbs, no exclamation marks.
                    </p>
                  </PanelBody>
                </Panel>
                <Panel>
                  <PanelHeader title="Data" meta="Geist Mono · tnum" />
                  <PanelBody>
                    <div className="data space-y-0.5 text-18 text-ink text-right">
                      <p>1,108 pts</p>
                      <p>92.4%</p>
                      <p>110.0 kg</p>
                      <p>00:49:31</p>
                    </div>
                    <p className="mt-2 text-13 text-dim">
                      Right-aligned in columns. Digits never reflow.
                    </p>
                  </PanelBody>
                </Panel>
              </div>

              <Panel className="mt-4">
                <PanelHeader title="Scale" meta="12 / 13 / 15 / 18 / 24 / 34 / 48" />
                <div className="divide-y divide-rule">
                  {SCALE.map((s) => (
                    <div
                      key={s.px}
                      className="flex items-baseline gap-4 px-3 py-2.5 overflow-hidden"
                    >
                      <span className="data w-10 shrink-0 text-12 text-dim">{s.px}</span>
                      <span
                        className={cn(
                          "truncate text-ink",
                          s.cls,
                          s.px >= 24 && "display"
                        )}
                      >
                        Held, not broken
                      </span>
                      <span className="label ml-auto hidden shrink-0 sm:inline">{s.use}</span>
                    </div>
                  ))}
                  <div className="flex items-center gap-4 px-3 py-2.5">
                    <span className="data w-10 shrink-0 text-12 text-dim">12</span>
                    <span className="label">Uppercase label · 0.08em</span>
                    <span className="label ml-auto hidden sm:inline">every field</span>
                  </div>
                </div>
                <PanelStatus>
                  The scale is enforced in the token layer — Tailwind&apos;s default sizes are
                  cleared, so an off-scale class fails to build.
                </PanelStatus>
              </Panel>
            </Section>

            {/* 03 form ---------------------------------------------------- */}
            <Section
              id="form"
              index="03"
              title="Form"
              intent="Hairlines instead of shadows. 2px seams, 6px cards, 999px only on knobs. 8px baseline grid."
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <Panel>
                  <PanelHeader title="Radius" />
                  <PanelBody className="flex items-end gap-4">
                    {[
                      ["rounded-seam", "2px", "h-12 w-12"],
                      ["rounded-card", "6px", "h-12 w-12"],
                      ["rounded-knob", "999px", "h-6 w-12"],
                    ].map(([cls, px, size]) => (
                      <div key={cls} className="text-center">
                        <div className={cn("border border-rule-strong bg-sunk", cls, size)} />
                        <p className="data mt-1.5 text-12 text-dim">{px}</p>
                      </div>
                    ))}
                  </PanelBody>
                  <PanelStatus>Nothing softer exists in the token set.</PanelStatus>
                </Panel>

                <Panel>
                  <PanelHeader title="Elevation" />
                  <PanelBody className="space-y-3">
                    <div className="rounded-card border border-rule bg-surface px-3 py-2 text-13">
                      Hairline — the default
                    </div>
                    <div className="rounded-card border border-rule bg-surface px-3 py-2 text-13 shadow-lift">
                      Lift — sheets, dragging, active toggle
                    </div>
                  </PanelBody>
                  <PanelStatus>Two levels. There is no third.</PanelStatus>
                </Panel>

                <Panel>
                  <PanelHeader title="Grid" meta="8px" />
                  <PanelBody>
                    <div
                      className="h-24 w-full rounded-seam border border-rule"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(to bottom, var(--rule) 0 1px, transparent 1px 8px)",
                      }}
                    />
                  </PanelBody>
                  <PanelStatus>Spacing steps in multiples of 8. Numbers right-aligned.</PanelStatus>
                </Panel>
              </div>
            </Section>

            {/* 04 meter --------------------------------------------------- */}
            <Section
              id="meter"
              index="04"
              title="Ballast meter"
              intent="Planned load against today's capacity, tinted by lane. The capacity line is a hard notch; load past it is overrun, with the arithmetic spelled out."
            >
              <Panel>
                <PanelHeader title="Live" meta={`capacity ${capacity}`} />
                <PanelBody>
                  <BallastMeter
                    segments={[
                      { lane: "work", points: load.work },
                      { lane: "mind", points: load.mind },
                      { lane: "body", points: load.body },
                    ]}
                    capacity={capacity}
                  />
                </PanelBody>
                <div className="border-t border-rule px-4 py-3">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                    {LANES.map((lane) => (
                      <div
                        key={lane.key}
                        className="flex items-center gap-2"
                        style={{ ["--lane" as string]: LANE_COLOR[lane.key] } as React.CSSProperties}
                      >
                        <span className="label w-10">{lane.label}</span>
                        <Button
                          size="sm"
                          aria-label={`Remove a point from ${lane.label}`}
                          onClick={() =>
                            setLoad((l) => ({ ...l, [lane.key]: Math.max(0, l[lane.key] - 1) }))
                          }
                        >
                          −
                        </Button>
                        <span className="data w-4 text-center text-13">{load[lane.key]}</span>
                        <Button
                          size="sm"
                          aria-label={`Add a point to ${lane.label}`}
                          onClick={() =>
                            setLoad((l) => ({ ...l, [lane.key]: Math.min(9, l[lane.key] + 1) }))
                          }
                        >
                          +
                        </Button>
                      </div>
                    ))}
                    <label className="flex flex-1 items-center gap-3 min-w-[200px]">
                      <span className="label shrink-0">Capacity</span>
                      <input
                        type="range"
                        min={3}
                        max={14}
                        value={capacity}
                        onChange={(e) => setCapacity(Number(e.target.value))}
                        className="h-11 flex-1 accent-[var(--ink)]"
                      />
                      <span className="data w-5 text-right text-13">{capacity}</span>
                    </label>
                  </div>
                </div>
                <PanelStatus className={planned > capacity ? "text-over" : undefined}>
                  {meterStatus(planned, capacity)}
                </PanelStatus>
              </Panel>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {[
                  { title: "Under", segs: [3, 2, 1], cap: 10 },
                  { title: "Exactly full", segs: [3, 3, 4], cap: 10 },
                  { title: "Overrun", segs: [3, 2, 4], cap: 5 },
                ].map((s) => {
                  const total = s.segs.reduce((a, b) => a + b, 0);
                  return (
                    <Panel key={s.title}>
                      <PanelHeader title={s.title} meta={`${total} / ${s.cap}`} />
                      <PanelBody className="p-3">
                        <BallastMeter
                          compact
                          capacity={s.cap}
                          segments={[
                            { lane: "work", points: s.segs[0] },
                            { lane: "mind", points: s.segs[1] },
                            { lane: "body", points: s.segs[2] },
                          ]}
                        />
                      </PanelBody>
                      <PanelStatus className={total > s.cap ? "text-over" : undefined}>
                        {meterStatus(total, s.cap)}
                      </PanelStatus>
                    </Panel>
                  );
                })}
              </div>

              <p className="mt-3 text-13 text-dim max-w-prose">
                The same mark, at 24px, is the app&apos;s logo:{" "}
                <BallastMark size={20} className="inline-block align-text-bottom text-ink" />
              </p>
            </Section>

            {/* 05 lanes --------------------------------------------------- */}
            <Section
              id="lanes"
              index="05"
              title="Lane rails"
              intent="Three parallel ruled lanes, each with a floor line. Items above the line are full; items sitting on the line are held. A day of floors only is still a complete day."
            >
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Button
                  variant={scene === "full" ? "primary" : "secondary"}
                  onClick={() => setScene("full")}
                >
                  Full day
                </Button>
                <Button
                  variant={scene === "held" ? "primary" : "secondary"}
                  onClick={() => setScene("held")}
                >
                  Held day
                </Button>
                <p className="text-13 text-dim">
                  Same visual weight, different label. That is the whole framing decision.
                </p>
              </div>

              <div className="grid gap-4 lg:grid-cols-[1fr_320px] lg:items-start">
                <Panel>
                  <PanelHeader
                    title={SCENES[scene].label}
                    meta={scene === "held" ? "held" : "planned"}
                  >
                    <span
                      className={cn(
                        "label rounded-seam border px-1.5 py-0.5",
                        scene === "held"
                          ? "border-rule-strong text-ink"
                          : "border-rule text-dim"
                      )}
                    >
                      {scene === "held" ? "Low capacity" : "Standard"}
                    </span>
                  </PanelHeader>
                  <div className="border-b border-rule px-4 py-3">
                    <BallastMeter
                      segments={sceneSegments(scene)}
                      capacity={SCENES[scene].capacity}
                    />
                  </div>
                  {LANES.map((lane) => (
                    <LaneRail
                      key={lane.key}
                      lane={lane.key}
                      label={lane.label}
                      identity={lane.identity}
                      floor={lane.floor}
                      pace={SCENES[scene].rails[lane.key].pace}
                      items={SCENES[scene].rails[lane.key].items}
                    />
                  ))}
                  <PanelStatus>{SCENES[scene].caption}</PanelStatus>
                </Panel>

                <Panel>
                  <PanelHeader title="Not today" meta={`${SCENES[scene].notToday.length}`} />
                  <NotToday items={SCENES[scene].notToday} />
                  <PanelStatus>
                    Deferred is a decision. It never touches a statistic.
                  </PanelStatus>
                </Panel>
              </div>

              <Panel className="mt-4">
                <PanelHeader title="Item states" />
                <PanelBody className="flex flex-wrap items-end gap-6">
                  {(
                    [
                      ["planned", "Planned", 2],
                      ["full", "Done, full", 3],
                      ["minimum", "Done, minimum", 1],
                      ["missed", "Missed", 2],
                      ["deferred", "Not today", 3],
                    ] as const
                  ).map(([status, label, l]) => (
                    <div key={status} className="space-y-2">
                      <div
                        className="relative pb-3"
                        style={{ ["--lane" as string]: LANE_COLOR["mind"] } as React.CSSProperties}
                      >
                        <div
                          className={cn(
                            "relative flex w-[150px] flex-col justify-between rounded-seam border px-2 py-1",
                            status === "full" || status === "minimum"
                              ? "lane-tint-strong border-lane/50"
                              : status === "missed"
                                ? "border-dashed border-rule-strong bg-surface"
                                : status === "deferred"
                                  ? "border-rule bg-panel opacity-60"
                                  : "lane-tint-weak border-rule"
                          )}
                          style={{ height: status === "minimum" ? 24 : 56 }}
                        >
                          <span
                            className={cn(
                              "absolute inset-y-0 left-0 w-0.5",
                              status === "deferred"
                                ? "bg-rule-strong"
                                : status === "full" || status === "minimum"
                                  ? "bg-lane"
                                  : "bg-lane/40"
                            )}
                          />
                          <span className="truncate text-13">Study block</span>
                          {status !== "minimum" && (
                            <span className="flex items-end justify-between">
                              <span className="data text-12 text-dim">20:00</span>
                              <LoadPips load={l as Load} />
                            </span>
                          )}
                        </div>
                        <span className="absolute inset-x-0 bottom-0 h-px bg-lane opacity-70" />
                      </div>
                      <p className="label">{label}</p>
                    </div>
                  ))}
                </PanelBody>
                <PanelStatus>
                  Height above the floor line encodes size. Fill encodes done. Nothing
                  encodes worth.
                </PanelStatus>
              </Panel>
            </Section>

            {/* 06 switch -------------------------------------------------- */}
            <Section
              id="switch"
              index="06"
              title="Throw switch"
              intent="Completion is a two-position physical control, not a checkbox — the most-repeated interaction in the app, so it gets engraved detents, a gripped knob and one spring throw."
            >
              <Panel>
                <PanelHeader title="States" meta="spring 520 / 30" />
                <PanelBody className="flex flex-wrap items-center gap-x-10 gap-y-6">
                  {LANES.map((lane) => (
                    <div key={lane.key} className="flex items-center gap-3">
                      <ThrowSwitch
                        lane={lane.key}
                        checked={switches[lane.key]}
                        onChange={(v) => setSwitches((s) => ({ ...s, [lane.key]: v }))}
                        label={`Complete ${lane.label} floor`}
                      />
                      <div>
                        <p className="label">{lane.label}</p>
                        <p className="data text-12 text-dim">
                          {switches[lane.key] ? "thrown" : "open"}
                        </p>
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center gap-3">
                    <ThrowSwitch
                      size="sm"
                      checked={switches.plain}
                      onChange={(v) => setSwitches((s) => ({ ...s, plain: v }))}
                      label="Small switch"
                    />
                    <p className="label">Small</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <ThrowSwitch disabled checked={false} onChange={() => {}} label="Disabled" />
                    <p className="label">Disabled</p>
                  </div>
                </PanelBody>
                <PanelStatus>
                  Keyboard: focus and press space. 44px hit area on every size.
                </PanelStatus>
              </Panel>
            </Section>

            {/* 07 tally --------------------------------------------------- */}
            <Section
              id="tally"
              index="07"
              title="Tally marks"
              intent="Identity votes as hand-cut 5-bar strokes on ruled ledger paper. A count of times you showed up — not a ring, not a bar, not a streak."
            >
              <div className="grid gap-4 sm:grid-cols-3">
                {LANES.map((lane) => (
                  <TallyLedger
                    key={lane.key}
                    lane={lane.key}
                    count={votes[lane.key]}
                    label={lane.identity}
                    sublabel={`${votes[lane.key]} votes cast`}
                  />
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {LANES.map((lane) => (
                  <Button
                    key={lane.key}
                    onClick={() =>
                      setVotes((v) => ({ ...v, [lane.key]: v[lane.key] + 1 }))
                    }
                  >
                    Cast a {lane.label.toLowerCase()} vote
                  </Button>
                ))}
                <Button
                  variant="quiet"
                  onClick={() => setVotes({ body: 12, mind: 7, work: 23 })}
                >
                  Reset
                </Button>
                <p className="text-13 text-dim">
                  Each new stroke draws on in 180ms. Existing strokes never redraw.
                </p>
              </div>
              <div className="mt-4">
                <p className="label mb-2">Weight at small size</p>
                <Tally count={9} lane="work" animate={false} />
              </div>
            </Section>

            {/* 08 icons --------------------------------------------------- */}
            <Section
              id="icons"
              index="08"
              title="Icons"
              intent="The six most-used icons are hand-drawn on a 24px grid with butt caps and mitre joins, so the set does not read as stock. Lucide fills the long tail."
            >
              <Panel>
                <PanelHeader title="Hand-drawn" meta="6 + mark" />
                <div className="grid grid-cols-2 divide-x divide-y divide-rule sm:grid-cols-4 lg:grid-cols-7">
                  {[
                    [IconThrow, "Complete"],
                    [IconDefer, "Not today"],
                    [IconTriage, "Triage"],
                    [IconDebug, "Debug"],
                    [IconSession, "Session"],
                    [IconFloor, "Floor"],
                    [BallastMark, "Mark"],
                  ].map(([Cmp, label]) => {
                    const C = Cmp as React.ComponentType<{ size?: number; className?: string }>;
                    return (
                      <div
                        key={label as string}
                        className="flex flex-col items-center gap-2 px-3 py-5 text-ink"
                      >
                        <C size={24} />
                        <span className="label">{label as string}</span>
                      </div>
                    );
                  })}
                </div>
              </Panel>
            </Section>

            {/* 09 controls ------------------------------------------------ */}
            <Section
              id="controls"
              index="09"
              title="Controls"
              intent="Buttons say what happens. No verbs of encouragement, no exclamation marks."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Panel>
                  <PanelHeader title="Buttons" />
                  <PanelBody className="flex flex-wrap items-center gap-2">
                    <Button variant="primary">Set the trap</Button>
                    <Button>Shrink it</Button>
                    <Button>
                      <IconDebug size={14} />
                      Debug this
                    </Button>
                    <Button>
                      <IconDefer size={14} />
                      Not today
                    </Button>
                    <div
                      style={{ ["--lane" as string]: LANE_COLOR["body"] } as React.CSSProperties}
                    >
                      <Button variant="lane">
                        <IconSession size={14} />
                        Start session
                      </Button>
                    </div>
                    <Button variant="quiet">
                      <IconTriage size={14} />
                      Triage the day
                    </Button>
                  </PanelBody>
                  <PanelStatus>44px tall on mobile, 36px from the small breakpoint up.</PanelStatus>
                </Panel>

                <Panel>
                  <PanelHeader title="Load ratings" />
                  <div className="divide-y divide-rule">
                    {([1, 2, 3] as Load[]).map((l) => (
                      <div
                        key={l}
                        className="flex items-center gap-3 px-3 py-2.5"
                        style={{ ["--lane" as string]: LANE_COLOR["work"] } as React.CSSProperties}
                      >
                        <LoadPips load={l} />
                        <span className="data text-13">{l}</span>
                        <span className="text-13 text-ink">{LOAD_LABEL[l]}</span>
                        <span className="ml-auto text-13 text-dim">
                          {l === 1
                            ? "Doable when wrecked"
                            : l === 2
                              ? "A normal 50-minute block"
                              : "A hard lift, a 90-minute deep block"}
                        </span>
                      </div>
                    ))}
                  </div>
                </Panel>
              </div>
            </Section>

            {/* 10 motion -------------------------------------------------- */}
            <Section
              id="motion"
              index="10"
              title="Motion"
              intent="Four moments animate. Nothing else — no page transitions, no scroll reveals, no ambient motion. All of it respects reduced motion."
            >
              <Panel>
                <PanelHeader title="The whole inventory" meta={reduced ? "reduced motion on" : "4 moments"} />
                <div className="divide-y divide-rule">
                  {[
                    ["Switch throw", "spring 520 / 30", "Section 06"],
                    ["Meter change", "260ms cubic-bezier(.32,.72,0,1), segments re-flow, no bounce", "Section 04"],
                    ["Tally stroke", "draw-on 180ms, single stroke", "Section 07"],
                    ["Moved to Not today", "slide down and desaturate, 200ms — placed, not discarded", "below"],
                  ].map(([name, spec, where]) => (
                    <div key={name} className="flex flex-wrap items-baseline gap-x-4 px-3 py-2.5">
                      <span className="text-13 text-ink w-40">{name}</span>
                      <span className="data text-12 text-dim flex-1">{spec}</span>
                      <span className="label">{where}</span>
                    </div>
                  ))}
                </div>
                <PanelBody className="border-t border-rule">
                  <div
                    className="grid gap-3 sm:grid-cols-2"
                    style={{ ["--lane" as string]: LANE_COLOR["mind"] } as React.CSSProperties}
                  >
                    <div className="rounded-card border border-rule bg-panel p-3">
                      <p className="label mb-2">In the plan</p>
                      <AnimatePresence initial={false}>
                        {inPlan && (
                          <motion.div
                            key="item"
                            layout
                            initial={false}
                            exit={{ y: 16, opacity: 0, filter: "saturate(0.2)" }}
                            transition={{ duration: reduced ? 0 : 0.2, ease: [0.32, 0.72, 0, 1] }}
                            className="lane-tint-weak flex items-center justify-between rounded-seam border border-rule px-2 py-2"
                          >
                            <span className="text-13">Study block — 50 minutes</span>
                            <LoadPips load={2} />
                          </motion.div>
                        )}
                      </AnimatePresence>
                      {!inPlan && <p className="text-13 text-dim">Nothing left here.</p>}
                    </div>
                    <div className="rounded-card border border-rule bg-panel p-3">
                      <p className="label mb-2">Not today</p>
                      <AnimatePresence initial={false}>
                        {!inPlan && (
                          <motion.div
                            key="item-out"
                            initial={{ y: -12, opacity: 0, filter: "saturate(0.2)" }}
                            animate={{ y: 0, opacity: 1, filter: "saturate(0.35)" }}
                            transition={{ duration: reduced ? 0 : 0.2, ease: [0.32, 0.72, 0, 1] }}
                            className="flex items-center justify-between rounded-seam border border-rule bg-surface px-2 py-2"
                          >
                            <span className="text-13 text-dim">Study block — 50 minutes</span>
                            <LoadPips load={2} />
                          </motion.div>
                        )}
                      </AnimatePresence>
                      {inPlan && <p className="text-13 text-dim">Nothing set aside.</p>}
                    </div>
                  </div>
                  <div className="mt-3">
                    <Button onClick={() => setInPlan((v) => !v)}>
                      {inPlan ? "Not today" : "Pull it back in"}
                    </Button>
                  </div>
                </PanelBody>
              </Panel>
            </Section>

            {/* 11 copy ---------------------------------------------------- */}
            <Section
              id="copy"
              index="11"
              title="Copy"
              intent="Second person, plain verbs, sentence case. Name the mechanism, not the feeling. A miss is data; a deferral is a decision."
            >
              <div className="grid gap-4 lg:grid-cols-2">
                <Panel>
                  <PanelHeader title="Sample commitments" meta="real and specific" />
                  <div className="divide-y divide-rule">
                    {[
                      ["work", "After I park at the office, I write the one outcome for today before opening email.", 1],
                      ["body", "After I close the laptop at 18:00, I put on shoes and drive to the gym — minimum: shoes on, 10-minute walk.", 3],
                      ["mind", "After dinner, I open the textbook to the marked page and study for 50 minutes — minimum: 5 minutes.", 2],
                    ].map(([lane, text, l]) => (
                      <div
                        key={lane as string}
                        className="flex gap-3 px-3 py-2.5"
                        style={{ ["--lane" as string]: LANE_COLOR[lane as LaneKey] } as React.CSSProperties}
                      >
                        <span className="mt-1 h-4 w-0.5 shrink-0 bg-lane" />
                        <p className="text-13 text-ink">{text as string}</p>
                        <span className="ml-auto shrink-0 pt-1">
                          <LoadPips load={l as Load} />
                        </span>
                      </div>
                    ))}
                  </div>
                </Panel>

                <Panel>
                  <PanelHeader title="Arithmetic, stated plainly" />
                  <div className="divide-y divide-rule text-13">
                    {[
                      "12 points planned, 10 available. Something moves — pick it.",
                      "Gym 2 of 4, three days left.",
                      "10 base → 6 today. Slept rough, sore.",
                      "Body has been dark for 6 days. Work took 43 of your last 50 points.",
                      "Missed once. Floor only tomorrow.",
                      "Three things. That's the whole day.",
                      "Two steps from starting.",
                    ].map((line) => (
                      <p key={line} className="px-3 py-2 text-ink">
                        {line}
                      </p>
                    ))}
                  </div>
                  <PanelStatus>
                    No shame copy, no streak worship, no motivational quotes, no confetti.
                  </PanelStatus>
                </Panel>
              </div>

              <Panel className="mt-4">
                <PanelHeader title="Empty states instruct" />
                <PanelBody>
                  <div className="rounded-card border border-dashed border-rule-strong bg-panel px-4 py-8 text-center">
                    <p className="display text-18 text-ink">Nothing here yet</p>
                    <p className="mx-auto mt-1 max-w-md text-13 text-dim">
                      A commitment is a sentence: after something you already do, you do one
                      specific thing, with a minimum version for bad days.
                    </p>
                    <Button variant="primary" className="mt-4">
                      Write the first one
                    </Button>
                  </div>
                </PanelBody>
              </Panel>
            </Section>

            <footer className="border-t border-rule pt-6 text-13 text-dim">
              <p>
                M1 — foundation and styleguide. Next: the data layer, then the capacity and
                planner functions with the Tuesday scenario as a unit test.
              </p>
            </footer>
          </main>
        </div>
      </div>
    </div>
  );
}
