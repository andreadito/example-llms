import { describe, it, expect } from "vitest";
import { quoteFx } from "./desk";

describe("quoteFx (the pricer — the only source of a quote)", () => {
  it("quotes BUY above mid by half the spread", () => {
    expect(quoteFx(1.0875, 2, "BUY")).toBeCloseTo(1.0876, 6);
  });
  it("quotes SELL below mid by half the spread", () => {
    expect(quoteFx(1.0875, 2, "SELL")).toBeCloseTo(1.0874, 6);
  });
});
