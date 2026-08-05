import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "quiet" | "lane";
type Size = "md" | "sm";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-ink text-panel border-ink hover:opacity-90",
  secondary: "bg-surface text-ink border-rule-strong hover:bg-panel",
  quiet: "bg-transparent text-dim border-transparent hover:bg-surface hover:text-ink",
  lane: "bg-lane text-panel border-lane hover:opacity-90",
};

const SIZES: Record<Size, string> = {
  md: "min-h-11 px-3 text-13 sm:min-h-9",
  sm: "min-h-11 px-2.5 text-12 sm:min-h-9",
};

/** Buttons say what happens. Hairline border, 2px seam radius, no float. */
export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
}) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-seam border font-medium transition-colors duration-150",
        "disabled:opacity-40 disabled:pointer-events-none",
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...props}
    />
  );
}
