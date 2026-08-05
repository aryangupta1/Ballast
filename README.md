# Ballast

A load balancer for a life with three engines running.

Body, mind and work compete for one body, one day and one energy budget. Ballast decides
what today can hold, keeps a floor in every lane so nothing goes dark, and says plainly
what you are not doing today. A light day is a decision, not a failure.

## Status — M1 of 11

**M1 — Foundation and styleguide** is complete: design tokens, fonts, theme switching, and
`/styleguide`, which renders every token, type step, the ballast meter, the lane rails with
floor lines, the throw switch and the tally marks.

Queued: data layer (M2), capacity and planner as tested pure functions (M3), Day Board (M4),
commitments (M5), check-in and triage (M6), the debugger (M7), sessions (M8), environment
(M9), balance and review (M10), responsive/a11y/perf (M11).

## Running it

```bash
pnpm install
pnpm dev      # http://localhost:3000
```

Requires Node 20.9+ (developed on 22).

```bash
pnpm build    # production build
pnpm lint
pnpm test     # vitest — lib/plan and lib/capacity land in M3
```

## Deploying

No environment variables, no backend, no auth. A fresh clone deploys to Vercel as-is.

## Layout

```
app/
  page.tsx            holding page — build order
  styleguide/         M1 deliverable: the design system, proved
  globals.css         all design tokens (@theme), utilities, base layer
components/
  icons.tsx           six hand-drawn icons + the ballast mark
  ui/
    ballast-meter.tsx planned load vs capacity, with the capacity notch
    lane-rail.tsx     a lane and its floor line; Not today
    throw-switch.tsx  completion as a two-position physical control
    tally.tsx         identity votes as 5-bar tally strokes
    panel.tsx         panel / header / body / status, load pips
    button.tsx        button variants
lib/
  lanes.ts            the three lanes and their hues
  utils.ts            cn() with the custom type scale registered
  use-hydrated.ts     SSR-safe mount flag
```

## Design rules worth knowing before editing

- The type scale is **12 / 13 / 15 / 18 / 24 / 34 / 48** and nothing else. Tailwind's default
  sizes are cleared in `@theme`, so an off-scale class fails to build. Same for radius
  (2px seam / 6px card / 999px knob) and shadows (`shadow-lift`, `shadow-sheet`).
- Lane hue is scoped by setting `--lane` on a container; children use `text-lane`,
  `bg-lane`, `border-lane`, `lane-tint*`.
- Hairlines, not shadows. Colour is signal, never decoration.
- Copy: second person, plain verbs, sentence case, no exclamation marks. A miss is data,
  a deferral is a decision. No streak language, no shame, no confetti.
