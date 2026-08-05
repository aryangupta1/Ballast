"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";

export default function ErrorScreen({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <Panel>
        <PanelHeader title="That screen stopped" />
        <div className="px-4 py-6">
          <p className="text-15 text-ink">
            Something in this screen threw. Your data is untouched — it lives in this browser,
            not in the screen that broke.
          </p>
          <p className="data mt-2 text-12 text-dim">{error.message}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="primary" onClick={reset}>
              Try it again
            </Button>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-seam border border-rule-strong bg-surface px-3 text-13 font-medium text-ink hover:bg-panel sm:min-h-9"
            >
              Back to the board
            </Link>
          </div>
        </div>
        <PanelStatus>
          If it keeps happening, export your data from Settings before anything else.
        </PanelStatus>
      </Panel>
    </div>
  );
}
