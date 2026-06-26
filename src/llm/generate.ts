import type { UiSpec } from "../catalog/catalog";

// A rough token estimate (~4 chars/token) — good enough to make the point
// that re-emitting a full styled page costs far more than a structured spec.
export function estimateTokens(text: string): number {
  return Math.round(text.length / 4);
}

// ── GOVERNED: the LLM emits a compact, typed json-render spec ────────────────
// Structure + data bindings only. Numbers come from `source` lookups, not the
// model. xstate owns the ticket's interaction states. Same spec every run.
export const governedSpec: UiSpec = {
  root: "root",
  elements: {
    root: { type: "Stack", props: { gap: 18 }, children: ["hdr", "kpis", "split"] },
    hdr: {
      type: "Header",
      props: { title: "EUR/USD Desk", subtitle: "Live positions, P&L and quick-trade" },
      children: [],
    },
    kpis: { type: "KpiRow", props: {}, children: ["k1", "k2", "k3", "k4"] },
    k1: { type: "Kpi", props: { source: "netPnl" }, children: [] },
    k2: { type: "Kpi", props: { source: "openRisk" }, children: [] },
    k3: { type: "Kpi", props: { source: "eurusd" }, children: [] },
    k4: { type: "Kpi", props: { source: "var95" }, children: [] },
    split: { type: "Split", props: { ratio: "1.4fr 1fr" }, children: ["left", "ticket"] },
    left: { type: "Stack", props: { gap: 16 }, children: ["pnl", "pos"] },
    pnl: { type: "PnLChart", props: { source: "pnlSeries", title: "Intraday P&L" }, children: [] },
    pos: { type: "Positions", props: { source: "positions", title: "Open Positions" }, children: [] },
    ticket: { type: "OrderTicket", props: { pair: "EUR/USD" }, children: [] },
  },
};

// ── RAW: the LLM free-hands the whole page as HTML ───────────────────────────
// These are deliberately GOOD-LOOKING. The point is NOT that the model makes
// ugly UI — it makes attractive UI. The point is what you can't see at a glance:
//   • the headline numbers are the model's, and don't reconcile to the book
//   • a metric or two is simply invented
//   • the trade buttons run inline JS with no state machine behind them
//   • every regeneration is a different page (different layout AND numbers)
// You cannot certify, test, or trust any of that. Hence two variants we rotate
// through on each "Generate" to make the non-determinism visible.

const variantA = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#0b1020;color:#e7ecf6;padding:22px;border-radius:14px">
  <style>
    .rv-card{background:#141a2e;border:1px solid #232b45;border-radius:14px;padding:16px}
    .rv-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:16px}
    .rv-l{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#8b97b5}
    .rv-v{font-size:24px;font-weight:700;margin-top:6px;font-variant-numeric:tabular-nums}
    .rv-up{color:#3ddc97}.rv-dn{color:#ff6b81}
    .rv-grid{display:grid;grid-template-columns:1.5fr 1fr;gap:16px;margin-top:16px}
    .rv-tbl{width:100%;border-collapse:collapse;font-size:13px;margin-top:10px}
    .rv-tbl th{color:#8b97b5;text-align:left;font-weight:600;font-size:11px;text-transform:uppercase;padding:8px 0;border-bottom:1px solid #232b45}
    .rv-tbl td{padding:9px 0;border-bottom:1px solid #1a2138;font-variant-numeric:tabular-nums}
    .rv-num{text-align:right}
    .rv-btn{border:0;border-radius:10px;padding:11px;font-weight:600;cursor:pointer;width:100%}
    .rv-sell{background:linear-gradient(135deg,#ff6b81,#e0455f);color:#1a0509}
    .rv-pill{display:inline-flex;gap:6px;align-items:center;border:1px solid #2bd4b0;color:#2bd4b0;border-radius:999px;padding:5px 11px;font-size:12px}
  </style>
  <div style="display:flex;justify-content:space-between;align-items:center">
    <div>
      <div style="font-size:21px;font-weight:700;letter-spacing:-.01em">EUR/USD Desk — Live</div>
      <div style="color:#8b97b5;font-size:13px;margin-top:3px">Your book at a glance · 16:42 GMT</div>
    </div>
    <span class="rv-pill">● Live</span>
  </div>
  <div class="rv-kpis">
    <div class="rv-card"><div class="rv-l">Net P&L</div><div class="rv-v rv-up">+$63,400</div><div class="rv-up" style="font-size:12px;margin-top:4px">▲ 4.1% today</div></div>
    <div class="rv-card"><div class="rv-l">Open Risk (DV01)</div><div class="rv-v">$18,400</div><div class="rv-dn" style="font-size:12px;margin-top:4px">▼ 1.1%</div></div>
    <div class="rv-card"><div class="rv-l">EUR/USD</div><div class="rv-v">1.0894</div><div class="rv-up" style="font-size:12px;margin-top:4px">▲ 0.32%</div></div>
    <div class="rv-card"><div class="rv-l">Sharpe · 30d</div><div class="rv-v">2.41</div><div style="color:#8b97b5;font-size:12px;margin-top:4px">annualised</div></div>
  </div>
  <div class="rv-grid">
    <div class="rv-card">
      <div style="display:flex;justify-content:space-between;align-items:center"><b>Intraday P&L</b><span style="color:#8b97b5;font-size:12px">peak +$112k</span></div>
      <svg viewBox="0 0 400 130" preserveAspectRatio="none" style="width:100%;height:150px;margin-top:10px">
        <defs><linearGradient id="rvg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3ddc97" stop-opacity=".35"/><stop offset="1" stop-color="#3ddc97" stop-opacity="0"/></linearGradient></defs>
        <polygon points="0,130 0,110 30,95 60,100 90,70 120,80 150,48 180,60 210,30 240,42 270,18 300,28 330,12 360,20 400,8 400,130" fill="url(#rvg1)"/>
        <polyline points="0,110 30,95 60,100 90,70 120,80 150,48 180,60 210,30 240,42 270,18 300,28 330,12 360,20 400,8" fill="none" stroke="#3ddc97" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
      </svg>
    </div>
    <div class="rv-card">
      <div style="display:flex;justify-content:space-between;align-items:center"><b>Quick Trade</b><span style="color:#8b97b5;font-size:12px">EUR/USD</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">
        <button class="rv-btn" style="background:#1a2138;color:#e7ecf6">BUY</button>
        <button class="rv-btn" style="background:#1a2138;color:#e7ecf6">SELL</button>
      </div>
      <div class="rv-l" style="margin-top:14px">Quantity</div>
      <input value="5,000,000" style="width:100%;margin-top:6px;padding:10px;border-radius:10px;border:1px solid #232b45;background:#0e1424;color:#e7ecf6;box-sizing:border-box"/>
      <div class="rv-l" style="margin-top:12px">Rate</div>
      <div style="font-size:20px;font-weight:700;margin-top:4px">1.0871</div>
      <button class="rv-btn rv-sell" style="margin-top:14px" onclick="alert('Sold 5,000,000 EUR/USD @ 1.0871')">SELL 5,000,000 @ 1.0871</button>
    </div>
  </div>
  <div class="rv-card" style="margin-top:16px">
    <b>Open Positions</b>
    <table class="rv-tbl">
      <tr><th>Instrument</th><th>Side</th><th class="rv-num">Qty</th><th class="rv-num">Avg</th><th class="rv-num">Last</th><th class="rv-num">P&L</th></tr>
      <tr><td>EUR/USD</td><td class="rv-up">LONG</td><td class="rv-num">12mm</td><td class="rv-num">1.0841</td><td class="rv-num">1.0876</td><td class="rv-num rv-up">+$42,000</td></tr>
      <tr><td>GBP/USD</td><td class="rv-dn">SHORT</td><td class="rv-num">8mm</td><td class="rv-num">1.2710</td><td class="rv-num">1.2688</td><td class="rv-num rv-up">+$17,600</td></tr>
      <tr><td>USD/JPY</td><td class="rv-up">LONG</td><td class="rv-num">15mm</td><td class="rv-num">156.20</td><td class="rv-num">155.74</td><td class="rv-num rv-dn">−$44,300</td></tr>
      <tr><td>AUD/USD</td><td class="rv-up">LONG</td><td class="rv-num">6mm</td><td class="rv-num">0.6612</td><td class="rv-num">0.6634</td><td class="rv-num rv-up">+$13,200</td></tr>
      <tr><td>USD/CHF</td><td class="rv-dn">SHORT</td><td class="rv-num">9mm</td><td class="rv-num">0.8905</td><td class="rv-num">0.8881</td><td class="rv-num rv-up">+$21,600</td></tr>
      <tr style="font-weight:700"><td>Total</td><td></td><td></td><td></td><td></td><td class="rv-num rv-up">+$50,100</td></tr>
    </table>
  </div>
</div>`;

const variantB = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#0c0f1a;color:#eef2fb;padding:22px;border-radius:14px">
  <style>
    .rb-card{background:#151a2c;border:1px solid #242c46;border-radius:14px;padding:16px}
    .rb-l{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#8e9abc}
    .rb-v{font-size:23px;font-weight:700;margin-top:6px;font-variant-numeric:tabular-nums}
    .rb-up{color:#46e0a8}.rb-dn{color:#ff7088}
    .rb-wrap{display:grid;grid-template-columns:240px 1fr;gap:18px;margin-top:16px}
    .rb-rail{display:flex;flex-direction:column;gap:12px}
    .rb-pos{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}
    .rb-pcard{background:#11162600;border:1px solid #242c46;border-radius:12px;padding:13px}
    .rb-bars{display:flex;align-items:flex-end;gap:8px;height:120px;margin-top:12px}
    .rb-bar{flex:1;background:linear-gradient(180deg,#46e0a8,#1f9c74);border-radius:6px 6px 0 0}
    .rb-btn{border:0;border-radius:10px;padding:12px;font-weight:600;cursor:pointer}
    .rb-buy{background:linear-gradient(135deg,#46e0a8,#1f9c74);color:#04140d}
    .rb-tag{font-size:11px;padding:2px 8px;border-radius:6px}
  </style>
  <div style="display:flex;justify-content:space-between;align-items:flex-end">
    <div>
      <div style="font-size:21px;font-weight:700;letter-spacing:-.01em">FX Book — EUR/USD Focus</div>
      <div style="color:#8e9abc;font-size:13px;margin-top:3px">Session summary · London close</div>
    </div>
    <span style="border:1px solid #2bd4b0;color:#2bd4b0;border-radius:999px;padding:5px 12px;font-size:12px">● Streaming</span>
  </div>
  <div class="rb-wrap">
    <div class="rb-rail">
      <div class="rb-card"><div class="rb-l">Net P&L (today)</div><div class="rb-v rb-up">+$58,900</div><div class="rb-up" style="font-size:12px;margin-top:4px">▲ 3.7%</div></div>
      <div class="rb-card"><div class="rb-l">Win rate · 20d</div><div class="rb-v">73%</div><div style="color:#8e9abc;font-size:12px;margin-top:4px">142 of 195 trades</div></div>
      <div class="rb-card"><div class="rb-l">Best position</div><div class="rb-v rb-up">EUR/USD</div><div class="rb-up" style="font-size:12px;margin-top:4px">+$42,000</div></div>
      <div class="rb-card"><div class="rb-l">VaR · 95% 1d</div><div class="rb-v">$212k</div><div style="color:#8e9abc;font-size:12px;margin-top:4px">within limit</div></div>
    </div>
    <div class="rb-card">
      <div style="display:flex;justify-content:space-between;align-items:center"><b>P&L by hour</b><span style="color:#8e9abc;font-size:12px">GMT</span></div>
      <div class="rb-bars">
        <div class="rb-bar" style="height:30%"></div><div class="rb-bar" style="height:46%"></div>
        <div class="rb-bar" style="height:38%"></div><div class="rb-bar" style="height:62%"></div>
        <div class="rb-bar" style="height:55%"></div><div class="rb-bar" style="height:78%"></div>
        <div class="rb-bar" style="height:70%"></div><div class="rb-bar" style="height:92%"></div>
        <div class="rb-bar" style="height:84%"></div><div class="rb-bar" style="height:100%"></div>
      </div>
      <div class="rb-pos">
        <div class="rb-pcard"><div style="display:flex;justify-content:space-between"><b>EUR/USD</b><span class="rb-tag" style="background:#13351f;color:#46e0a8">LONG 12mm</span></div><div style="margin-top:8px;color:#8e9abc;font-size:12px">avg 1.0841 · last 1.0876</div><div class="rb-up" style="font-weight:700;margin-top:6px">+$42,000</div></div>
        <div class="rb-pcard"><div style="display:flex;justify-content:space-between"><b>USD/JPY</b><span class="rb-tag" style="background:#351313;color:#ff7088">LONG 15mm</span></div><div style="margin-top:8px;color:#8e9abc;font-size:12px">avg 156.20 · last 155.74</div><div class="rb-dn" style="font-weight:700;margin-top:6px">−$44,300</div></div>
      </div>
      <div style="display:flex;gap:10px;align-items:center;margin-top:14px">
        <input value="5,000,000" style="flex:1;padding:11px;border-radius:10px;border:1px solid #242c46;background:#0e1322;color:#eef2fb;box-sizing:border-box"/>
        <button class="rb-btn rb-buy" onclick="alert('Bought 5,000,000 EUR/USD at market')">BUY 5mm @ Market</button>
      </div>
    </div>
  </div>
</div>`;

// Two good-looking pages. Rotating them on each Generate makes the core problem
// visible: the same prompt yields a different UI — and different numbers —
// every single time. None of these headline figures reconcile to the book
// total of +$50,100, and "Sharpe 2.41" / "Win rate 73%" are invented outright.
export const rawVariants: string[] = [variantA, variantB];
