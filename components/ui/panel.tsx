import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Every screen reads as a panel: labelled header strip, ruled body, status line.
 * Hairlines do the work — no shadow, no float.
 */

export function Panel({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <section
      className={cn(
        "border border-rule bg-surface rounded-card overflow-hidden",
        className
      )}
      {...props}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  meta,
  className,
  children,
}: {
  title: ReactNode;
  meta?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <header
      className={cn(
        "flex h-9 items-center justify-between gap-4 border-b border-rule px-3",
        className
      )}
    >
      <span className="label truncate">{title}</span>
      <div className="flex items-center gap-3">
        {meta ? <span className="data text-12 text-dim">{meta}</span> : null}
        {children}
      </div>
    </header>
  );
}

export function PanelBody({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("p-4", className)} {...props}>
      {children}
    </div>
  );
}

export function PanelStatus({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <footer
      className={cn(
        "flex min-h-8 items-center gap-2 border-t border-rule px-3 py-1.5 text-13 text-dim",
        className
      )}
    >
      {children}
    </footer>
  );
}

/** 12px uppercase field label. */
export function Label({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <span className={cn("label", className)}>{children}</span>;
}

/** Load rating as pips: ▮▮▯ */
export function LoadPips({ load, className }: { load: 1 | 2 | 3; className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-[2px] align-middle", className)}
      aria-label={`load ${load} of 3`}
    >
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn(
            "block h-2.5 w-[3px]",
            i <= load ? "bg-lane" : "bg-rule-strong"
          )}
        />
      ))}
    </span>
  );
}
