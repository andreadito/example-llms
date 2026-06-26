import { describe, it, expect } from "vitest";
import { validateSpec, type UiSpec } from "./catalog";
import { governedSpec } from "../llm/generate";

describe("validateSpec (the json-render guardrail)", () => {
  it("accepts the governed spec the demo ships", () => {
    expect(validateSpec(governedSpec).ok).toBe(true);
  });

  it("rejects an off-catalog component", () => {
    const bad: UiSpec = {
      root: "x",
      elements: { x: { type: "FancyTradingViewChart", props: {}, children: [] } },
    };
    const r = validateSpec(bad);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues[0].message).toMatch(/unknown component/);
  });

  it("rejects a known component with wrong prop types", () => {
    const bad: UiSpec = {
      root: "k",
      elements: { k: { type: "Kpi", props: { source: 42 }, children: [] } },
    };
    expect(validateSpec(bad).ok).toBe(false);
  });
});
