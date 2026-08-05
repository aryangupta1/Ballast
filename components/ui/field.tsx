"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

const CONTROL =
  "w-full rounded-seam border border-rule-strong bg-surface px-2.5 py-2 text-15 text-ink " +
  "placeholder:text-dim focus:outline-none focus-visible:outline-2 focus-visible:outline-ink " +
  "min-h-11 sm:min-h-9";

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: (id: string) => React.ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="label block">
        {label}
      </label>
      {children(id)}
      {hint && !error ? <p className="text-13 text-dim">{hint}</p> : null}
      {error ? <p className="text-13 text-over">{error}</p> : null}
    </div>
  );
}

export function TextInput({ className, ...props }: React.ComponentPropsWithRef<"input">) {
  return <input className={cn(CONTROL, className)} {...props} />;
}

export function TextArea({ className, ...props }: React.ComponentPropsWithRef<"textarea">) {
  return <textarea className={cn(CONTROL, "min-h-20 resize-y", className)} {...props} />;
}

export function Select({ className, ...props }: React.ComponentPropsWithRef<"select">) {
  return <select className={cn(CONTROL, "appearance-none pr-8", className)} {...props} />;
}

/** Segmented control — the app's radio group. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; hint?: string }[];
  label: string;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "flex items-stretch overflow-hidden rounded-seam border border-rule-strong bg-surface",
        className
      )}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 border-r border-rule px-2 py-1.5 last:border-r-0 transition-colors duration-150 sm:min-h-9",
              active ? "bg-ink text-panel" : "text-dim hover:bg-panel hover:text-ink"
            )}
          >
            <span className="label" style={active ? { color: "inherit" } : undefined}>
              {o.label}
            </span>
            {o.hint ? (
              <span className="text-12 opacity-70" style={{ color: "inherit" }}>
                {o.hint}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** Friction gauge — 0–5, lower is better. The primary lever, ranked above any streak. */
export function FrictionGauge({
  score,
  className,
  showLabel = true,
}: {
  score: number;
  className?: string;
  showLabel?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="flex items-end gap-[2px]" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn("block w-[3px] rounded-[1px]", i < score ? "bg-ink" : "bg-rule-strong")}
            style={{ height: 6 + i * 2 }}
          />
        ))}
      </span>
      {showLabel ? (
        <span className="data text-12 text-dim">
          {score} step{score === 1 ? "" : "s"} from starting
        </span>
      ) : null}
    </span>
  );
}
