import Link from "next/link";
import { Panel, PanelHeader, PanelStatus } from "@/components/ui/panel";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <Panel>
        <PanelHeader title="No such screen" />
        <div className="px-4 py-8">
          <p className="display text-24 text-ink">That route does not exist.</p>
          <p className="mt-2 text-13 text-dim">
            Nothing was lost — your data is on this device, not behind that link.
          </p>
          <Link
            href="/board"
            className="mt-4 inline-flex min-h-11 items-center rounded-seam border border-ink bg-ink px-3 text-13 font-medium text-panel sm:min-h-9"
          >
            Back to the board
          </Link>
        </div>
        <PanelStatus>Board · Commitments · Balance · Review · Settings</PanelStatus>
      </Panel>
    </div>
  );
}
