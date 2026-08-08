# Ballast

A load balancer for a life with three engines running.

Body, mind and work compete for one body, one day and one energy budget. Ballast decides
what today can hold, keeps a floor in every lane so nothing goes dark, and says plainly
what you are not doing today. A light day is a decision, not a failure.

No account, no server, no analytics. Everything lives in your browser.

## What it does

- **Capacity budget** — every commitment carries a load of 1–3 points; every day has a
  budget that flexes with sleep, soreness and workload. A three-tap morning check-in
  recomputes it and replans the day inside your existing commitments.
- **Floors, not streaks** — each lane has a non-negotiable minimum that is always
  scheduled. A day where only floors are hit is **held**, and renders with the same weight
  as a full day.
- **Weekly quotas, not daily chains** — the planner paces against the week and reallocates
  rather than breaking something.
- **Not today** — whatever does not fit is placed in an explicit list with a one-tap way
  back in, and the resulting overage stated. `deferred` damages no statistic, anywhere.
- **The debugger** — one question after a miss ("what was actually in the way?"), six
  diagnoses including *ran out of day* and *another lane ate it*, and fixes that each
  mutate a real record in one tap and log a `SystemChange`.
- **Progressive overload** — every set is readable back: exercise history, estimated
  one-rep max, a personal best that ranks five good reps above a heavy single, and a
  "Best" flag on a set while you are still standing over the bar.
- **Kept days** — a twelve-week calendar per lane, where a minimum sits at nearly the
  weight of a full day because it counts the same.
- **Sessions** — a gym logger with last session's numbers, rest timer and plate math; a
  study block with a friction checklist and a recall prompt; a deep work block that starts
  with one outcome and ends by asking whether it landed. All wake-lock aware and safe to
  background.
- **Balance and review** — three identity ledgers in tally marks, where the last 30 days of
  load actually went, held-day rate, and a Sunday review that ends in one redesign.

## Running it

```bash
pnpm install
pnpm dev      # http://localhost:3000 — landing page; the board is at /board
```

Requires Node 20.9+ (developed on 22).

```bash
pnpm build    # production build
pnpm lint
pnpm test     # vitest — capacity, planner and derived stats
```

`pnpm test` covers the worked Tuesday from the brief end to end: 10 base capacity → 5 after
a rough night, floors in first for three points, the gym cut to its minimum with the reason
stated, the deep work block placed in Not today, and the day labelled low-capacity rather
than triage.

## Deploying

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fyour-account%2Fballast&project-name=ballast&repository-name=ballast)

No environment variables, no backend, no auth, no database. Import the repo and deploy —
Vercel detects Next.js, runs `pnpm build`, and that is the whole setup. Node 20.9+ is
declared in `engines`.

What the deployment does configure for itself:

- **Security headers** — `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`
  and a `Permissions-Policy` denying camera, microphone, geolocation and payment, set in
  `next.config.ts`.
- **A per-deploy service worker.** The worker registers as `/sw.js?v=<commit>` using the
  commit SHA Vercel provides automatically, so each deploy gets its own cache and deletes
  the previous one on activate. Without that, a shipped build leaves the old build's chunks
  cached and a returning tab asks for files that no longer exist. `/sw.js` and the manifest
  are served `must-revalidate` so a deploy can always replace them.
- **`robots.txt` and `sitemap.xml`** — the landing page is indexed; the app screens behind
  it are disallowed, because they are one person's board held in their own browser.
- **A social card** generated at `/opengraph-image` from the design tokens.

Replace `your-account` in the deploy button above with the GitHub account you push to.

## Measured, not assumed

Run against a production build on 2026-08-08.

| | Result | Target |
|---|---|---|
| Lighthouse Accessibility | **100** | ≥ 95 |
| Lighthouse Best Practices | **100** | ≥ 95 |
| Lighthouse Performance | **92** | ≥ 95 |
| First contentful paint | 0.8 s | — |
| Cumulative layout shift | 0 | — |
| Total blocking time | 0 ms | — |
| Board route, gzip | 248 KB JS · 60 KB fonts · 7 KB CSS | ~200 KB |
| Offline after first load | verified — server killed, app still rendered | required |

Performance sits at 92 because of a 3.4 s simulated largest-contentful-paint. In the trace
itself the element paints in ~133 ms; the 3.4 s is Lighthouse projecting a slow-4G download
of the JS bundle before React can render. Every byte of state is client-side by design, so
the first meaningful paint cannot happen before the bundle lands and IndexedDB is read.
Closing that gap means server-rendering user data — which needs the backend this version
deliberately does not have. The bundle is over budget for the same reason: React, the App
Router runtime and the animation engine are most of it, and the app code is spread across
twelve routes that share one graph.

## Layout

```
app/
  page.tsx              landing page — the public entry point
  board/                the Day Board
  checkin/              three-tap morning check-in
  commitments/          list · new · [id] detail and edit
  session/[id]/         gym logger · study block · deep work block
  balance/  review/     identity ledger · weekly review
  settings/  setup/     lanes, capacity, data · first-run flow
  styleguide/           the design system, proved
  globals.css           every design token (@theme), utilities, base layer
lib/
  plan.ts               the planner — pure, and the only thing that decides the day
  capacity.ts           the capacity formula
  derive.ts             held days, votes, allocation, dark lanes, recovery
  debug.ts              the debugger's causes and the fixes they apply
  guards.ts             vague-action and collision guards
  store.ts  repo.ts     zustand over an IndexedDB repo interface
  close-out.ts          turns yesterday's unlogged plan into `missed`
components/
  board/                lanes, floor lines, tonight's setup
  session/              the three session types
  ui/                   ballast meter, throw switch, tally marks, panels, sheet
```

## Design rules worth knowing before editing

- The type scale is **12 / 13 / 15 / 18 / 24 / 34 / 48** and nothing else. Tailwind's
  default sizes are cleared in `@theme`, so an off-scale class fails to build. Same for
  radius (2px seam / 6px card / 999px knob) and shadows (`shadow-lift`, `shadow-sheet`).
- Lane hue is scoped by setting `--lane` on a container; children use `text-lane`,
  `bg-lane`, `border-lane`, `lane-tint*`.
- Hairlines, not shadows. Colour is signal, never decoration.
- Copy: second person, plain verbs, sentence case, no exclamation marks. A miss is data,
  a deferral is a decision. No streak language, no shame, no confetti.

## Not built

Cloud sync, calendar import and health-data import are out of scope for this version, as
are local notifications and deload weeks. A fourth lane is deliberately not offered —
three is what the capacity budget, the floors and the ledger are built around.
