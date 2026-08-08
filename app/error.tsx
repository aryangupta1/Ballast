"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";

const CHUNK_ERROR =
  /Failed to load chunk|ChunkLoadError|Loading chunk .* failed|Importing a module script failed|error loading dynamically imported module/i;

/** One attempt only — a reload loop is worse than an error screen. */
const RECOVERY_FLAG = "ballast:chunk-recovery";

export default function ErrorScreen({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // decided once, during render, so the effect only performs the recovery
  const [recovering] = useState(() => {
    if (!CHUNK_ERROR.test(error.message)) return false;
    try {
      if (sessionStorage.getItem(RECOVERY_FLAG) === "1") return false;
      sessionStorage.setItem(RECOVERY_FLAG, "1");
    } catch {
      return false; // private mode — fall through to the manual buttons
    }
    return true;
  });

  useEffect(() => {
    if (!recovering) return;
    void (async () => {
      // a new build renames every chunk, so anything the worker cached is now a dead end
      try {
        if (typeof caches !== "undefined") {
          for (const key of await caches.keys()) await caches.delete(key);
        }
        const registration = await navigator.serviceWorker?.getRegistration();
        await registration?.update();
      } catch {
        /* clearing is best effort */
      }
      window.location.reload();
    })();
  }, [recovering]);

  useEffect(() => {
    // a clean render means the recovery worked; let it try again next time
    return () => {
      try {
        sessionStorage.removeItem(RECOVERY_FLAG);
      } catch {
        /* ignore */
      }
    };
  }, []);

  if (recovering) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Panel>
          <PanelHeader title="Updating" />
          <div className="px-4 py-6">
            <p className="text-15 text-ink">
              A newer version of the app shipped while this tab was open. Clearing the old
              files and reloading.
            </p>
          </div>
        </Panel>
      </div>
    );
  }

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
              href="/board"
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
