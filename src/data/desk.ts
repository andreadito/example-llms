// The desk's real data. Every number the governed dashboard shows is resolved
// from here by binding — the LLM never authors a number, it only references a source.

export interface Position {
  instrument: string;
  side: "LONG" | "SHORT";
  qty: number;
  avg: number;
  last: number;
  pnl: number;
}

export interface Kpi {
  label: string;
  value: string;
  delta: number; // percent, signed
  spark: number[];
}

export interface DeskData {
  positions: Position[];
  pnlSeries: number[];
  kpis: Record<string, Kpi>;
  asOf: string;
}

export const desk: DeskData = {
  asOf: "16:42:07 GMT",
  positions: [
    { instrument: "EUR/USD", side: "LONG", qty: 12_000_000, avg: 1.0841, last: 1.0876, pnl: 42_000 },
    { instrument: "GBP/USD", side: "SHORT", qty: 8_000_000, avg: 1.2710, last: 1.2688, pnl: 17_600 },
    { instrument: "USD/JPY", side: "LONG", qty: 15_000_000, avg: 156.20, last: 155.74, pnl: -44_300 },
    { instrument: "AUD/USD", side: "LONG", qty: 6_000_000, avg: 0.6612, last: 0.6634, pnl: 13_200 },
    { instrument: "USD/CHF", side: "SHORT", qty: 9_000_000, avg: 0.8905, last: 0.8881, pnl: 21_600 },
  ],
  pnlSeries: [
    0, 8, 14, 9, 18, 26, 22, 31, 28, 37, 44, 39, 52, 61, 55, 68, 72, 66, 79, 88, 84, 96, 104, 112,
  ],
  kpis: {
    netPnl: { label: "Net P&L", value: "+$50,100", delta: 3.2, spark: [4, 6, 5, 8, 7, 9, 11, 10, 13] },
    openRisk: { label: "Open Risk (DV01)", value: "$18,400", delta: -1.1, spark: [9, 8, 8, 7, 7, 6, 7, 6, 6] },
    eurusd: { label: "EUR/USD", value: "1.0876", delta: 0.32, spark: [2, 3, 3, 4, 5, 4, 6, 7, 8] },
    var95: { label: "VaR 95% (1d)", value: "$212k", delta: 0.8, spark: [5, 5, 6, 6, 7, 6, 7, 7, 8] },
  },
};

// FX pricer: the only code allowed to produce a quote. mid ± half-spread.
const PIP = 0.0001;
export function quoteFx(mid: number, spreadPips: number, side: "BUY" | "SELL"): number {
  const half = (spreadPips / 2) * PIP;
  const raw = side === "BUY" ? mid + half : mid - half;
  return Math.round(raw / PIP) * PIP;
}
