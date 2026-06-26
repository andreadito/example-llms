import { setup, assign } from "xstate";

// The order ticket's interaction states. In the governed flow the LLM emits
// this as a second artifact alongside the json-render UI spec: a declarative
// xstate config that defines exactly which events are legal in which state.
// Buttons can only fire events the current state allows, so the UI can never
// reach an illegal state (e.g. "Fill" before there's a quote).

export interface TicketContext {
  pair: string;
  side: "BUY" | "SELL";
  qty: number;
  rate: number | null;
}

export type TicketEvent =
  | { type: "SET_SIDE"; side: "BUY" | "SELL" }
  | { type: "QUOTE" }
  | { type: "QUOTED"; rate: number }
  | { type: "FILL" }
  | { type: "RESET" };

type SetSide = Extract<TicketEvent, { type: "SET_SIDE" }>;
type Quoted = Extract<TicketEvent, { type: "QUOTED" }>;

// The machine config as a plain, serialisable object — actions referenced by
// name. This is the exact value we both run AND display in the demo inspector.
export const ticketConfig = {
  id: "orderTicket",
  initial: "Idle",
  context: { pair: "EUR/USD", side: "BUY", qty: 5_000_000, rate: null },
  states: {
    Idle: {
      on: {
        SET_SIDE: { actions: "setSide" },
        QUOTE: { target: "Quoting" },
      },
    },
    Quoting: {
      on: {
        QUOTED: { target: "Quoted", actions: "setRate" },
      },
    },
    Quoted: {
      on: {
        FILL: { target: "Filled" },
        QUOTE: { target: "Quoting" },
        SET_SIDE: { target: "Idle", actions: "resetForSide" },
      },
    },
    Filled: {
      on: { RESET: { target: "Idle", actions: "clearRate" } },
    },
  },
} as const;

export const ticketMachine = setup({
  types: {} as { context: TicketContext; events: TicketEvent },
  actions: {
    setSide: assign({ side: ({ event }) => (event as SetSide).side }),
    setRate: assign({ rate: ({ event }) => (event as Quoted).rate }),
    resetForSide: assign({ side: ({ event }) => (event as SetSide).side, rate: () => null }),
    clearRate: assign({ rate: () => null }),
  },
}).createMachine(ticketConfig);

// Pretty-printed config for display in the "what the LLM produced" inspector.
export const ticketConfigJson = JSON.stringify(ticketConfig, null, 2);
