import { ticketConfig } from "../machine/ticketMachine";

// A self-contained statechart, rendered from the SAME ticketConfig the machine
// runs on (so it can never drift). It highlights the live state and lights up
// only the transitions that are legal *right now* — making "Fill exists only
// from Quoted" visible. No external tool, no network.

interface Edge {
  from: string;
  to: string;
  event: string;
}

const STATES = Object.keys(ticketConfig.states);

function buildEdges(): Edge[] {
  const out: Edge[] = [];
  const states = ticketConfig.states as Record<string, { on?: Record<string, unknown> }>;
  for (const from of STATES) {
    const on = states[from].on ?? {};
    for (const [event, t] of Object.entries(on)) {
      let to = from; // an entry with only actions (no target) is a self-transition
      if (typeof t === "string") to = t;
      else if (t && typeof t === "object" && "target" in (t as object)) {
        const tgt = (t as { target?: string }).target;
        if (tgt) to = tgt;
      }
      out.push({ from, to, event });
    }
  }
  return out;
}

// Self-transitions (e.g. SET_SIDE on Idle) are omitted to keep the chart clean;
// the meaningful lifecycle is forward + branch transitions.
const EDGES = buildEdges().filter((e) => e.from !== e.to);

// ── geometry (vertical flow) ────────────────────────────────────────────────
const CX = 98;
const TOP = 30;
const GAP = 78;
const NW = 112;
const NH = 34;
const W = 290;
const H = TOP + (STATES.length - 1) * GAP + 30;
const cy = (i: number) => TOP + i * GAP;
const idx = (s: string) => STATES.indexOf(s);

interface PathSpec {
  d: string;
  lx: number;
  ly: number;
  anchor: "start" | "middle" | "end";
}

function edgePath(e: Edge): PathSpec {
  const fi = idx(e.from);
  const ti = idx(e.to);
  const fy = cy(fi);
  const ty = cy(ti);

  if (ti === fi) {
    // self-loop on the left
    const lx = CX - NW / 2;
    return {
      d: `M${lx},${fy - 8} C${lx - 30},${fy - 16} ${lx - 30},${fy + 16} ${lx},${fy + 8}`,
      lx: lx - 34,
      ly: fy + 3,
      anchor: "end",
    };
  }
  if (ti === fi + 1) {
    // forward, straight down between adjacent nodes
    return {
      d: `M${CX},${fy + NH / 2} L${CX},${ty - NH / 2}`,
      lx: CX + 12,
      ly: (fy + ty) / 2 + 3,
      anchor: "start",
    };
  }
  // any other jump → arc on the right
  const sx = CX + NW / 2;
  const depth = 26 + Math.abs(fi - ti) * 22;
  return {
    d: `M${sx},${fy} C${sx + depth},${fy} ${sx + depth},${ty} ${sx},${ty}`,
    lx: sx + depth + 6,
    ly: (fy + ty) / 2 + 3,
    anchor: "start",
  };
}

export function StateChart({ current }: { current: string }) {
  return (
    <div className="sc-wrap">
      <div className="sc-head">
        <span>Order state · live</span>
        <span className="sc-legend">
          <i className="dot" /> legal now
        </span>
      </div>
      <svg className="sc-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Order ticket state machine">
        <defs>
          <marker id="ah-muted" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" style={{ fill: "var(--muted)" }} />
          </marker>
          <marker id="ah-accent" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" style={{ fill: "var(--accent)" }} />
          </marker>
        </defs>

        {EDGES.map((e, i) => {
          const p = edgePath(e);
          const legal = e.from === current;
          return (
            <g key={i}>
              <path
                className={`sc-edge ${legal ? "legal" : ""}`}
                d={p.d}
                markerEnd={`url(#${legal ? "ah-accent" : "ah-muted"})`}
              />
              <text className={`sc-elabel ${legal ? "legal" : ""}`} x={p.lx} y={p.ly} textAnchor={p.anchor}>
                {e.event}
              </text>
            </g>
          );
        })}

        {STATES.map((s, i) => {
          const on = s === current;
          return (
            <g key={s} className={`sc-node ${on ? "on" : ""}`}>
              <rect x={CX - NW / 2} y={cy(i) - NH / 2} width={NW} height={NH} rx={9} />
              <text x={CX} y={cy(i) + 4} textAnchor="middle">
                {s}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
