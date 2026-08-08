import type { Metadata } from "next";
import Link from "next/link";

import { BoardPreview } from "@/components/landing/board-preview";
import { Reveal } from "@/components/landing/reveal";
import {
  BallastMark,
  IconDebug,
  IconDefer,
  IconFloor,
  IconLedger,
  IconSession,
  IconTriage,
} from "@/components/icons";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";
import { Tally } from "@/components/ui/tally";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LANE_COLOR } from "@/lib/lanes";

export const metadata: Metadata = {
  title: "Ballast — a load balancer for three engines",
  description:
    "Training, studying and working compete for one body and one day. Ballast decides what today can hold, keeps a floor in every lane, and says plainly what you are not doing.",
};

const MECHANISMS = [
  {
    Icon: IconTriage,
    title: "A capacity budget",
    body: "Every commitment carries a load of one to three points. Every day has a budget that flexes with sleep, soreness and workload. You cannot plan fourteen points into a ten-point day without the app saying so.",
    aside: "10 base → 5 today",
  },
  {
    Icon: IconFloor,
    title: "Floors, not streaks",
    body: "Each lane has a minimum that is always scheduled, whatever the day looks like. A day where only the floors are hit is held — rendered at the same weight as a full one, because it counts the same.",
    aside: "Held, not broken",
  },
  {
    Icon: IconDefer,
    title: "Weekly quotas, not daily chains",
    body: "Four sessions a week, not a chain to protect. Miss Tuesday and the planner reallocates instead of breaking something. Whatever will not fit goes to Not today, with a one-tap way back in.",
    aside: "2 of 4 · 3 days left",
  },
  {
    Icon: IconDebug,
    title: "Design over force",
    body: "When something misses, one question: what was actually in the way? Six answers, including ran out of day and another lane ate it. Every fix changes a real record in one tap — no advice, no encouragement.",
    aside: "Moved to 07:00",
  },
  {
    Icon: IconLedger,
    title: "Identity, in tally marks",
    body: "Three identities accruing in parallel, cut as five-bar strokes on ruled paper. Alongside them, where the last thirty days of load actually went — so a lane quietly eating the month is undeniable, and early.",
    aside: "Someone who trains",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Check in",
    body: "Three taps: sleep, body, day ahead. Capacity recomputes and the day replans inside the commitments you already made. Skip it and the day assumes your base.",
  },
  {
    n: "02",
    title: "The board decides",
    body: "Floors go in first. Then whatever is furthest behind its weekly pace, until the budget runs out. The rest is set aside explicitly, with the arithmetic stated.",
  },
  {
    n: "03",
    title: "Hold the floors",
    body: "On the days that fall apart, one tap collapses the board to three things. Hitting only those still holds the day, and each lane still casts its vote.",
  },
];

const REFUSALS = [
  "No streaks to protect, and nothing that breaks",
  "No red, no shame, no “you let it slip”",
  "No confetti, no XP, no levels, no leaderboards",
  "No motivational quotes",
  "No feature that assumes you have spare time",
  "No treating a quiet lane during a crunch as a personal failure",
];

const ANSWERS = [
  {
    q: "Where does my data live?",
    a: "In your browser, and nowhere else. There is no account, no server and no analytics. Export the whole thing to a JSON file whenever you want it.",
  },
  {
    q: "Does it work offline?",
    a: "Yes, after the first load. Verified by killing the server and reloading — the board still came up.",
  },
  {
    q: "What does it cost?",
    a: "Nothing. There is no plan to choose, because there is nothing to host and no one to bill.",
  },
  {
    q: "What happens if I miss a week?",
    a: "Nothing breaks, because there was never a chain. Deferring damages no statistic anywhere. If a lane goes dark for days the app tells you which lane took the points — as information, not a verdict.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh">
      {/* ------------------------------- header ------------------------------ */}
      <header className="sticky top-0 z-30 border-b border-rule bg-panel/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1100px] items-center gap-3 px-4">
          <BallastMark size={22} className="shrink-0 text-ink" />
          <span className="display text-18 text-ink">Ballast</span>
          <span className="label hidden sm:inline">Load balancer</span>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle className="hidden sm:flex" />
            <Link
              href="/board"
              className="flex min-h-11 items-center rounded-seam border border-ink bg-ink px-3 text-13 font-medium text-panel hover:opacity-90 sm:min-h-9"
            >
              Open the board
            </Link>
          </div>
        </div>
      </header>

      <main id="content">
      {/* -------------------------------- hero ------------------------------- */}
      <section className="border-b border-rule">
        <div className="mx-auto max-w-[1100px] px-4 py-14 sm:py-20">
          <Reveal>
            <p className="label">Body · Mind · Work</p>
            <h1 className="display mt-4 max-w-4xl text-34 text-ink sm:text-48">
              Three engines, one day, one energy budget. Something has to give — the only
              question is whether you pick it.
            </h1>
            <p className="mt-5 max-w-prose text-15 text-dim">
              Ballast is built for one person carrying training, study and work at the same
              time. It decides what today can actually hold, protects a floor in every lane
              so nothing goes fully dark, and tells you plainly what you are not doing — so a
              light day reads as a decision rather than a failure.
            </p>
          </Reveal>

          <Reveal delay={80} className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/setup"
              className="flex min-h-11 items-center rounded-seam border border-ink bg-ink px-4 text-13 font-medium text-panel hover:opacity-90"
            >
              Set it up — three minutes
            </Link>
            <Link
              href="/board"
              className="flex min-h-11 items-center rounded-seam border border-rule-strong bg-surface px-4 text-13 font-medium text-ink hover:bg-panel"
            >
              Open the board
            </Link>
            <span className="data text-12 text-dim">
              No account · nothing leaves this browser
            </span>
          </Reveal>

          <Reveal delay={140} className="mt-10">
            <BoardPreview />
            <p className="mt-2 text-12 text-dim">
              A real Tuesday: ten base capacity down to five after a rough night. This is the
              app, not a picture of it.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------ the problem --------------------------- */}
      <section className="border-b border-rule">
        <div className="mx-auto max-w-[1100px] px-4 py-14 sm:py-20">
          <Reveal>
            <p className="label">The actual failure mode</p>
            <h2 className="display mt-3 max-w-3xl text-24 text-ink sm:text-34">
              You are not undisciplined. You are overcommitted, with nothing deciding what
              gives.
            </h2>
          </Reveal>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              {
                lane: "body" as const,
                title: "The gym takes the morning",
                body: "…that deep work wanted. Two good systems, one 6am.",
              },
              {
                lane: "mind" as const,
                title: "A hard study block eats the energy",
                body: "…the evening session needed. Nothing was wasted; it was spent.",
              },
              {
                lane: "work" as const,
                title: "A deadline flattens two weeks",
                body: "…and both other lanes go to zero. Then all three feel like failures at once.",
              },
            ].map((item, i) => (
              <Reveal key={item.title} delay={i * 70}>
                <Panel
                  className="h-full"
                  style={{ ["--lane" as string]: LANE_COLOR[item.lane] } as React.CSSProperties}
                >
                  <span aria-hidden className="block h-0.5 w-full bg-lane" />
                  <div className="px-4 py-4">
                    <p className="text-15 text-ink">{item.title}</p>
                    <p className="mt-1.5 text-13 text-dim">{item.body}</p>
                  </div>
                </Panel>
              </Reveal>
            ))}
          </div>

          <Reveal delay={220} className="mt-6">
            <p className="max-w-prose text-15 text-dim">
              A single-habit tracker assumes the only competition is between doing the thing
              and doing nothing. For three lanes, the real competition is between your own
              goals — and nothing in a habit app arbitrates that.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ----------------------------- mechanisms ---------------------------- */}
      <section className="border-b border-rule">
        <div className="mx-auto max-w-[1100px] px-4 py-14 sm:py-20">
          <Reveal>
            <p className="label">How it holds</p>
            <h2 className="display mt-3 max-w-3xl text-24 text-ink sm:text-34">
              Five mechanisms, no motivation.
            </h2>
          </Reveal>

          <div className="mt-8 divide-y divide-rule border-y border-rule">
            {MECHANISMS.map((m, i) => (
              <Reveal key={m.title} delay={i * 60} as="div">
                <div className="grid items-start gap-3 py-6 sm:grid-cols-[40px_1fr_180px] sm:gap-6">
                  <m.Icon size={24} className="text-ink" />
                  <div>
                    <h3 className="display text-18 text-ink">{m.title}</h3>
                    <p className="mt-1.5 max-w-prose text-15 text-dim">{m.body}</p>
                  </div>
                  <span className="data text-12 text-dim sm:text-right">{m.aside}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------------- steps ------------------------------ */}
      <section className="border-b border-rule">
        <div className="mx-auto max-w-[1100px] px-4 py-14 sm:py-20">
          <Reveal>
            <p className="label">A day, end to end</p>
            <h2 className="display mt-3 text-24 text-ink sm:text-34">
              Three taps in, three things out.
            </h2>
          </Reveal>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 80}>
                <Panel className="h-full">
                  <PanelHeader title={s.title} meta={s.n} />
                  <div className="px-4 py-4">
                    <p className="text-13 text-dim">{s.body}</p>
                  </div>
                </Panel>
              </Reveal>
            ))}
          </div>

          <Reveal delay={260} className="mt-6">
            <Panel>
              <PanelHeader title="Identity, accruing" meta="three at once" />
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4 px-4 py-5">
                {(["body", "mind", "work"] as const).map((lane, i) => (
                  <span key={lane} className="flex items-center gap-3">
                    <Tally count={[12, 7, 23][i]} lane={lane} animate={false} />
                    <span className="label">
                      {["Someone who trains", "Someone who studies", "Someone who ships"][i]}
                    </span>
                  </span>
                ))}
              </div>
              <PanelStatus>
                A minimum casts the same vote as a full session. That is the whole point.
              </PanelStatus>
            </Panel>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------ refusals ----------------------------- */}
      <section className="border-b border-rule">
        <div className="mx-auto max-w-[1100px] px-4 py-14 sm:py-20">
          <Reveal>
            <p className="label">Deliberately absent</p>
            <h2 className="display mt-3 max-w-3xl text-24 text-ink sm:text-34">
              What this refuses to do.
            </h2>
            <p className="mt-4 max-w-prose text-15 text-dim">
              Streaks are actively harmful across three lanes: the only way to protect one is
              to starve another. So there are none, along with everything else built to make
              you feel watched.
            </p>
          </Reveal>

          <ul className="mt-8 grid gap-x-8 border-t border-rule sm:grid-cols-2">
            {REFUSALS.map((r, i) => (
              <Reveal key={r} delay={i * 50} as="li">
                <span className="flex items-baseline gap-3 border-b border-rule py-3.5">
                  <span aria-hidden className="data text-12 text-dim">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-15 text-ink">{r}</span>
                </span>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* ------------------------------- answers ----------------------------- */}
      <section className="border-b border-rule">
        <div className="mx-auto max-w-[1100px] px-4 py-14 sm:py-20">
          <Reveal>
            <p className="label">Answers</p>
            <h2 className="display mt-3 text-24 text-ink sm:text-34">
              The things worth knowing first.
            </h2>
          </Reveal>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {ANSWERS.map((a, i) => (
              <Reveal key={a.q} delay={i * 60}>
                <Panel className="h-full">
                  <PanelHeader title={a.q} />
                  <div className="px-4 py-4">
                    <p className="text-13 text-dim">{a.a}</p>
                  </div>
                </Panel>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------------- cta ------------------------------- */}
      <section>
        <div className="mx-auto max-w-[1100px] px-4 py-16 sm:py-24">
          <Reveal>
            <Panel>
              <PanelHeader title="Start" meta="under 3 minutes" />
              <div className="px-5 py-10 sm:px-8 sm:py-14">
                <h2 className="display max-w-3xl text-24 text-ink sm:text-34">
                  Name three lanes, write a floor for each, and one real commitment. The board
                  does the arbitration from there.
                </h2>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href="/setup"
                    className="flex min-h-11 items-center rounded-seam border border-ink bg-ink px-4 text-13 font-medium text-panel hover:opacity-90"
                  >
                    Set it up
                  </Link>
                  <Link
                    href="/board"
                    className="flex min-h-11 items-center gap-2 rounded-seam border border-rule-strong bg-surface px-4 text-13 font-medium text-ink hover:bg-panel"
                  >
                    <IconSession size={14} />
                    Straight to the board
                  </Link>
                </div>
              </div>
              <PanelStatus>
                Nothing is seeded. The app arrives empty, and everything in it is yours.
              </PanelStatus>
            </Panel>
          </Reveal>
        </div>
      </section>
      </main>

      {/* -------------------------------- footer ----------------------------- */}
      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-6">
          <span className="flex items-center gap-2">
            <BallastMark size={18} className="text-ink" />
            <span className="display text-15 text-ink">Ballast</span>
          </span>
          <Link href="/board" className="flex min-h-11 items-center text-13 text-dim hover:text-ink">
            Board
          </Link>
          <Link href="/setup" className="flex min-h-11 items-center text-13 text-dim hover:text-ink">
            Setup
          </Link>
          <Link href="/styleguide" className="flex min-h-11 items-center text-13 text-dim hover:text-ink">
            Styleguide
          </Link>
          <span className="ml-auto">
            <ThemeToggle />
          </span>
        </div>
      </footer>
    </div>
  );
}
