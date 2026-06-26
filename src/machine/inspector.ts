import { createBrowserInspector, createInspector, type StatelyInspectionEvent } from "@statelyai/inspect";
import type { InspectionEvent } from "xstate";

export type { StatelyInspectionEvent };

// ── Local stream (fully offline) ────────────────────────────────────────────
// A custom adapter receives @statelyai/inspect's inspection events and fans them
// out to React — we render the inspector UI ourselves. No external website.
type Listener = (event: StatelyInspectionEvent) => void;
const listeners = new Set<Listener>();

export function subscribeInspection(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export const localInspector = createInspector(
  {
    start: () => {},
    stop: () => {},
    send: (event) => {
      listeners.forEach((l) => l(event));
    },
  },
  { autoStart: true },
);

// ── Real Stately inspector (hosted UI, on-demand pop-out) ───────────────────
// The genuine Stately visualizer only runs on stately.ai. We open it as a pop-out
// window on demand; events are buffered until then. Needs network.
export const statelyInspector = createBrowserInspector({ autoStart: false });
let statelyStarted = false;
export function openStately(): void {
  if (!statelyStarted) {
    statelyInspector.start();
    statelyStarted = true;
  }
}

// Feed every inspection event to BOTH: the offline local stream and the Stately
// inspector (which buffers until its window is opened).
export function inspect(event: InspectionEvent): void {
  localInspector.inspect.next?.(event);
  statelyInspector.inspect.next?.(event);
}
