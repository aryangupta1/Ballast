import Link from "next/link";
import { BallastMark } from "@/components/icons";
import { Panel, PanelHeader, PanelBody, PanelStatus } from "@/components/ui/panel";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LANES } from "@/lib/lanes";

const MILESTONES: [string, string, boolean][] = [
  ["M1", "Foundation, tokens, styleguide", true],
  ["M2", "Data layer and seed", false],
  ["M3", "Capacity and planner, unit-tested", false],
  ["M4", "Day Board", false],
  ["M5", "Commitments and the builder guards", false],
  ["M6", "Check-in and triage", false],
  ["M7", "The debugger", false],
];

export default function Home() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-rule">
        <div className="mx-auto flex h-14 max-w-[1180px] items-center gap-3 px-4">
          <BallastMark size={22} className="shrink-0 text-ink" />
          <span className="display text-18 text-ink">Ballast</span>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1180px] px-4 py-12">
        <h1 className="display max-w-3xl text-34 text-ink sm:text-48">
          A load balancer for a life with three engines running.
        </h1>
        <p className="mt-4 max-w-prose text-15 text-dim">
          Body, mind and work compete for one body, one day and one energy budget. Ballast
          decides what today can hold, keeps a floor in every lane so nothing goes dark, and
          says plainly what you are not doing today.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {LANES.map((lane) => (
            <Panel
              key={lane.key}
              className="flex flex-col"
              style={{ ["--lane" as string]: `var(--lane-${lane.key})` } as React.CSSProperties}
            >
              <PanelHeader title={lane.label} />
              <PanelBody className="flex-1 p-3">
                <p className="display text-18 text-ink">{lane.identity}</p>
                <p className="mt-1 text-13 text-dim">Floor — {lane.floor}</p>
              </PanelBody>
              <span aria-hidden className="block h-0.5 w-full bg-lane" />
            </Panel>
          ))}
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-[1fr_360px] lg:items-start">
          <Panel>
            <PanelHeader title="Build order" meta="M1 of 11" />
            <div className="divide-y divide-rule">
              {MILESTONES.map(([id, title, done]) => (
                <div key={id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="data text-12 text-dim w-6">{id}</span>
                  <span className="text-13 text-ink">{title}</span>
                  <span className="label ml-auto">{done ? "done" : "queued"}</span>
                </div>
              ))}
            </div>
            <PanelStatus>
              The board, the planner and the debugger land in later milestones. The design
              system is proved first, so it is not fixed across forty components later.
            </PanelStatus>
          </Panel>

          <Panel>
            <PanelHeader title="M1 deliverable" />
            <PanelBody>
              <p className="text-13 text-dim">
                Every token, type step, the ballast meter, the lane rails with floor lines,
                the throw switch and the tally marks — in one route, in both themes.
              </p>
              <Link
                href="/styleguide"
                className="mt-4 inline-flex min-h-11 items-center rounded-seam border border-ink bg-ink px-3 text-13 font-medium text-panel hover:opacity-90 sm:min-h-9"
              >
                Open the styleguide
              </Link>
            </PanelBody>
          </Panel>
        </div>
      </main>
    </div>
  );
}
