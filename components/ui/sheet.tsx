"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Bottom sheet on mobile, centred panel from the small breakpoint up.
 * Built on <dialog>, so focus trapping, Escape and inertness come from the platform
 * rather than from a stack of listeners.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        "w-full max-w-none border border-rule bg-surface p-0 text-ink shadow-sheet backdrop:bg-ink/40",
        "fixed bottom-0 left-0 top-auto m-0 max-h-[88dvh] rounded-t-card",
        "sm:inset-0 sm:m-auto sm:h-fit sm:rounded-card",
        wide ? "sm:max-w-2xl" : "sm:max-w-md"
      )}
    >
      {open ? (
        <div className="flex max-h-[88dvh] flex-col sm:max-h-[80dvh]">
          <header className="flex items-start justify-between gap-4 border-b border-rule px-4 py-3">
            <div className="min-w-0">
              <h2 className="display text-18 text-ink">{title}</h2>
              {description ? (
                <p className="mt-0.5 text-13 text-dim">{description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="label -mr-1 flex min-h-11 shrink-0 items-center rounded-seam px-2 hover:text-ink sm:min-h-9"
            >
              Close
            </button>
          </header>
          <div className="flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
          {footer ? (
            <footer className="border-t border-rule px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-3">
              {footer}
            </footer>
          ) : (
            <div className="pb-[env(safe-area-inset-bottom)] sm:pb-0" />
          )}
        </div>
      ) : null}
    </dialog>
  );
}
