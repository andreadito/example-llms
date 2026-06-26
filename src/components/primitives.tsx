import type { ReactNode } from "react";
import { desk, type Kpi as KpiData, type Position } from "../data/desk";

const fmtSigned = (n: number) =>
  (n >= 0 ? "+" : "−") + "$" + Math.abs(n).toLocaleString();

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="c-header">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="c-header-live">
        <span className="dot" /> LIVE · {desk.asOf}
      </div>
    </div>
  );
}

function Spark({ data, tone }: { data: number[]; tone: "pos" | "neg" }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const span = max - min || 1;
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * 100},${28 - ((v - min) / span) * 24}`)
    .join(" ");
  return (
    <svg className={`spark ${tone}`} viewBox="0 0 100 28" preserveAspectRatio="none">
      <polyline points={pts} />
    </svg>
  );
}

export function Kpi({ source }: { source: string }) {
  const k: KpiData | undefined = desk.kpis[source];
  if (!k) return <div className="c-kpi error">unknown source “{source}”</div>;
  const tone = k.delta >= 0 ? "pos" : "neg";
  return (
    <div className="c-kpi">
      <span className="c-kpi-label">{k.label}</span>
      <span className="c-kpi-value">{k.value}</span>
      <div className="c-kpi-foot">
        <span className={`chip ${tone}`}>
          {k.delta >= 0 ? "▲" : "▼"} {Math.abs(k.delta).toFixed(2)}%
        </span>
        <Spark data={k.spark} tone={tone} />
      </div>
    </div>
  );
}

export function KpiRow({ children }: { children: ReactNode }) {
  return <div className="c-kpirow">{children}</div>;
}

export function Positions({ source, title }: { source: string; title?: string }) {
  const rows: Position[] = source === "positions" ? desk.positions : [];
  return (
    <div className="c-card">
      {title && <div className="c-card-title">{title}</div>}
      <table className="c-table">
        <thead>
          <tr>
            <th>Instrument</th>
            <th>Side</th>
            <th className="num">Qty</th>
            <th className="num">Avg</th>
            <th className="num">Last</th>
            <th className="num">P&L</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.instrument}>
              <td className="mono">{p.instrument}</td>
              <td>
                <span className={`side ${p.side === "LONG" ? "pos" : "neg"}`}>{p.side}</span>
              </td>
              <td className="num mono">{(p.qty / 1_000_000).toFixed(0)}mm</td>
              <td className="num mono">{p.avg.toFixed(4)}</td>
              <td className="num mono">{p.last.toFixed(4)}</td>
              <td className={`num mono ${p.pnl >= 0 ? "pos" : "neg"}`}>{fmtSigned(p.pnl)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PnLChart({ source, title }: { source: string; title?: string }) {
  const data = source === "pnlSeries" ? desk.pnlSeries : [];
  const max = Math.max(...data, 1);
  const w = 100;
  const h = 40;
  const line = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - (v / max) * h}`).join(" ");
  const area = `0,${h} ${line} ${w},${h}`;
  return (
    <div className="c-card">
      {title && <div className="c-card-title">{title}</div>}
      <svg className="c-chart" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="pnlfill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#pnlfill)" />
        <polyline points={line} className="c-chart-line" />
      </svg>
      <div className="c-chart-foot">
        <span>Peak +$112k</span>
        <span className="pos mono">▲ today</span>
      </div>
    </div>
  );
}
