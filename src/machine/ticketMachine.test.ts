import { describe, it, expect } from "vitest";
import { createActor } from "xstate";
import { ticketMachine } from "./ticketMachine";

describe("ticketMachine (xstate owns the interaction states)", () => {
  it("walks Idle → Quoting → Quoted → Filled", () => {
    const a = createActor(ticketMachine).start();
    expect(a.getSnapshot().value).toBe("Idle");
    a.send({ type: "QUOTE" });
    expect(a.getSnapshot().value).toBe("Quoting");
    a.send({ type: "QUOTED", rate: 1.0876 });
    expect(a.getSnapshot().value).toBe("Quoted");
    expect(a.getSnapshot().context.rate).toBeCloseTo(1.0876, 6);
    a.send({ type: "FILL" });
    expect(a.getSnapshot().value).toBe("Filled");
    a.stop();
  });

  it("makes FILL impossible before a quote exists", () => {
    const a = createActor(ticketMachine).start();
    a.send({ type: "FILL" }); // illegal from Idle
    expect(a.getSnapshot().value).toBe("Idle");
    a.stop();
  });
});
