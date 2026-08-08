"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { LazyMotion } from "motion/react";
import {
  BallastMark,
  IconBoard,
  IconLedger,
  IconList,
  IconSettings,
  IconWeek,
} from "@/components/icons";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { ToastViewport } from "@/components/ui/toast";
import { useBallast } from "@/lib/store";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/board", label: "Board", Icon: IconBoard },
  { href: "/commitments", label: "Commitments", Icon: IconList },
  { href: "/balance", label: "Balance", Icon: IconLedger },
  { href: "/review", label: "Review", Icon: IconWeek },
] as const;

/** Routes that own the whole screen. */
const BARE = ["/session/", "/setup", "/checkin", "/styleguide"];
const FULL_PAGE = ["/"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hydrate = useBallast((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const bare = FULL_PAGE.includes(pathname) || BARE.some((p) => pathname.startsWith(p));

  if (bare) {
    return (
      <Shell>
        {children}
        <ToastViewport />
      </Shell>
    );
  }

  const isActive = (href: string) =>
    href === "/board" ? pathname === "/board" : pathname.startsWith(href);

  return (
    <Shell>
    <div className="lg:flex">
      {/* desktop rail */}
      <nav className="sticky top-0 hidden h-dvh w-[200px] shrink-0 flex-col border-r border-rule px-3 py-4 lg:flex">
        <Link href="/" className="mb-6 flex items-center gap-2 px-2">
          <BallastMark size={22} className="text-ink" />
          <span className="display text-18 text-ink">Ballast</span>
        </Link>
        <ul className="space-y-0.5">
          {NAV.map(({ href, label, Icon }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className={cn(
                  "flex min-h-9 items-center gap-2.5 rounded-seam px-2 text-13",
                  isActive(href)
                    ? "bg-surface text-ink"
                    : "text-dim hover:bg-surface hover:text-ink"
                )}
              >
                <Icon size={16} />
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-auto space-y-3">
          <Link
            href="/settings"
            aria-current={isActive("/settings") ? "page" : undefined}
            className={cn(
              "flex min-h-9 items-center gap-2.5 rounded-seam px-2 text-13",
              isActive("/settings")
                ? "bg-surface text-ink"
                : "text-dim hover:bg-surface hover:text-ink"
            )}
          >
            <IconSettings size={16} />
            Settings
          </Link>
          <ThemeToggle className="w-full" />
        </div>
      </nav>

      {/* the one main landmark — the bare routes each carry their own */}
      <main
        id="content"
        className="min-w-0 flex-1 pb-[calc(env(safe-area-inset-bottom)+64px)] lg:pb-0"
      >
        {children}
      </main>

      {/* mobile tabs — the primary action is never in a top corner */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-panel/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="grid grid-cols-4">
          {NAV.map(({ href, label, Icon }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center gap-1",
                  isActive(href) ? "text-ink" : "text-dim"
                )}
              >
                <Icon size={20} />
                <span className="label" style={{ color: "inherit" }}>
                  {label}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <ToastViewport />
    </div>
    </Shell>
  );
}

/**
 * Only the DOM animation features are pulled in — no drag, no layout projection — and
 * they are reached through a dynamic import so the bundler can split what it can.
 * Measured honestly: this trims a few KB rather than the full 46KB motion weighs, because
 * `m` and AnimatePresence are imported statically by components on the first screen and
 * drag most of the runtime in with them. Strict mode makes an accidental `motion.*`
 * import fail loudly instead of quietly pulling the rest back in.
 */
const loadMotionFeatures = () =>
  import("@/lib/motion-features").then((mod) => mod.domAnimation);

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      {children}
    </LazyMotion>
  );
}

/** Page header strip used by every non-bare route. */
export function PageHeader({
  title,
  meta,
  children,
}: {
  title: string;
  meta?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-rule bg-panel/95 px-4 backdrop-blur-sm">
      <div className="mx-auto flex min-h-14 max-w-[1100px] flex-wrap items-center gap-x-3 gap-y-1 py-2">
        <h1 className="display text-18 text-ink">{title}</h1>
        {meta ? <span className="data text-12 text-dim">{meta}</span> : null}
        <div className="ml-auto flex items-center gap-2">{children}</div>
      </div>
    </header>
  );
}
