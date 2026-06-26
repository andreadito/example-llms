import { createMachine } from "xstate";

// The app's own workflow, as an xstate config: idle → generating → ready.
// "Generating" auto-advances after a short delay (simulated model latency).
// Same pattern you'd use to gate a real app: loading, error, empty, ready.

export const appMachine = createMachine({
  id: "builder",
  initial: "idle",
  states: {
    idle: { on: { GENERATE: "generating" } },
    generating: {
      after: { 900: "ready" },
      on: { CANCEL: "idle" },
    },
    ready: {
      on: { GENERATE: "generating", RESET: "idle" },
    },
  },
});
