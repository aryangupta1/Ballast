"use client";

import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { useHydrated } from "@/lib/use-hydrated";

const OPTIONS = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

/** Segmented control. Hydration-safe: renders the frame before the theme is known. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const mounted = useHydrated();

  return (
    <div
      className={cn(
        "flex items-stretch overflow-hidden rounded-seam border border-rule-strong bg-surface",
        className
      )}
      role="group"
      aria-label="Theme"
    >
      {OPTIONS.map((opt) => {
        const active = mounted && theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => setTheme(opt.value)}
            className={cn(
              "label flex min-h-11 items-center px-3 transition-colors duration-150 border-r border-rule last:border-r-0 sm:min-h-9",
              active ? "bg-ink text-panel" : "text-dim hover:bg-panel"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
