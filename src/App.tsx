import { useEffect, useMemo, useState } from "react";
import { useMachine } from "@xstate/react";
import { appMachine } from "./machine/appMachine";
import { Renderer } from "./render/Renderer";
import { validateSpec } from "./catalog/catalog";
import { governedSpec, rawVariants, estimateTokens } from "./llm/generate";
import { ticketConfigJson } from "./machine/ticketMachine";
import { InspectorPanel } from "./components/InspectorPanel";

type Mode = "raw" | "governed";

const PROMPT = "Build a EUR/USD trading dashboard with my open positions, live P&L, and a quick-trade ticket.";

export function App() {
  const [state, send] = useMachine(appMachine);
  const [mode, setMode] = useState<Mode>("governed");
  const [govTab, setGovTab] = useState<"ui" | "state">("ui");
  const [rawRun, setRawRun] = useState(0); // increments each raw generation
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [side, setSide] = useState<null | "source" | "inspector">(null);

  const toggleSide = (s: "source" | "inspector") => setSide((cur) => (cur === s ? null : s));

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const phase = state.value as "idle" | "generating" | "ready";

  const rawIdx = rawRun % rawVariants.length;
  const currentRaw = rawVariants[rawIdx];

  const specJson = useMemo(() => JSON.stringify(governedSpec, null, 2), []);
  const govTokens = useMemo(() => estimateTokens(specJson), [specJson]);
  const govStateTokens = useMemo(() => estimateTokens(ticketConfigJson), []);
  const rawTokens = useMemo(() => estimateTokens(currentRaw), [currentRaw]);
  const validation = useMemo(() => validateSpec(governedSpec), []);

  const generate = (m: Mode) => {
    if (m === "raw") {
      setRawRun((r) => r + 1);
      if (side === "inspector") setSide("source"); // inspector is governed-only
    }
    setMode(m);
    send({ type: "GENERATE" });
  };

  return (
    <div className="shell">
      <header className="brand">
        <div className="brand-mark">
          <span className="logo">◆</span> Front Office UI Engineering Labs
        </div>
        <div className="brand-right">
          <span className="tech">xstate · json-render · zod</span>
          <button
            className="theme-toggle"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            aria-label="Toggle light or dark mode"
          >
            {theme === "dark" ? "☀ Light" : "☾ Dark"}
          </button>
        </div>
      </header>

      <div className="promptbar">
        <div className="promptfield">
          <span className="prompt-caret">▍</span>
          <span className="prompt-text">{PROMPT}</span>
        </div>
        <div className="modeswitch" role="tablist">
          <button className={`mode ${mode === "raw" ? "active raw" : ""}`} onClick={() => generate("raw")}>
            Raw LLM → HTML
          </button>
          <button className={`mode ${mode === "governed" ? "active gov" : ""}`} onClick={() => generate("governed")}>
            json-render + xstate
          </button>
        </div>
        <button className="generate" onClick={() => generate(mode)}>
          {phase === "generating" ? "Generating…" : "↻ Generate"}
        </button>
      </div>

      <MetaStrip mode={mode} phase={phase} rawTokens={rawTokens} govTokens={govTokens} />

      {phase === "ready" && (
        <div className="side-controls">
          <span className="side-controls-label">Inspect →</span>
          <button className={`side-btn ${side === "source" ? "on" : ""}`} onClick={() => toggleSide("source")}>
            {side === "source" ? "▣ " : "▢ "}What the LLM produced
          </button>
          {mode === "governed" && (
            <button className={`side-btn ${side === "inspector" ? "on" : ""}`} onClick={() => toggleSide("inspector")}>
              {side === "inspector" ? "▣ " : "▢ "}State inspector
            </button>
          )}
        </div>
      )}

      <div className={`workspace ${side ? "docked" : ""}`}>
        <main className="stage">
          {phase === "idle" && (
            <div className="empty">
              <p>Pick a mode and hit <b>Generate</b>.</p>
              <p className="muted">Same prompt, same book — watch the numbers, the buttons, and what changes between runs.</p>
            </div>
          )}

          {phase === "generating" && <Skeleton mode={mode} />}

          {phase === "ready" && mode === "governed" && (
            <div className="canvas">
              {validation.ok ? (
                <Renderer spec={governedSpec} />
              ) : (
                <div className="reject">Spec rejected: {validation.issues[0]?.message}</div>
              )}
            </div>
          )}

          {phase === "ready" && mode === "raw" && (
            <div className="canvas raw-canvas">
              <div className="raw-warn">
                Generated HTML · run #{rawRun} — looks shippable, but the headline P&amp;L is the model’s, the
                trade button has no state, and run #{rawRun + 1} will be a different page.
              </div>
              <div key={rawIdx} className="raw-frame" dangerouslySetInnerHTML={{ __html: currentRaw }} />
            </div>
          )}
        </main>

        {side === "source" && (
          <aside className="dock">
            <div className="dock-head">
              <span>{mode === "governed" ? "What the LLM produced" : `Raw HTML · run #${rawRun}`}</span>
              <button className="dock-close" onClick={() => setSide(null)} aria-label="Close">
                ×
              </button>
            </div>
            <div className="dock-sub">
              {mode === "governed" ? (
                <div className="arttabs">
                  <button className={govTab === "ui" ? "on" : ""} onClick={() => setGovTab("ui")}>
                    UI spec · json-render
                  </button>
                  <button className={govTab === "state" ? "on" : ""} onClick={() => setGovTab("state")}>
                    State machine · xstate
                  </button>
                </div>
              ) : (
                <span className="muted">free-form markup</span>
              )}
              <span className={`tok ${mode === "governed" ? "good" : "bad"}`}>
                ≈ {mode === "governed" ? (govTab === "ui" ? govTokens : govStateTokens) : rawTokens} tokens
              </span>
            </div>
            {mode === "governed" && (
              <div className="art-note">
                {govTab === "ui"
                  ? "What to draw — a flat, typed spec referencing your catalog and data sources."
                  : "How it behaves — the legal states and transitions. FILL only exists from Quoted."}
              </div>
            )}
            <pre className={`code dock-code ${mode === "governed" ? "governed" : "raw"}`}>
              <code>{mode === "governed" ? (govTab === "ui" ? specJson : ticketConfigJson) : currentRaw}</code>
            </pre>
          </aside>
        )}

        {side === "inspector" && mode === "governed" && (
          <aside className="dock">
            <div className="dock-head">
              <span>State inspector · live actor</span>
              <button className="dock-close" onClick={() => setSide(null)} aria-label="Close">
                ×
              </button>
            </div>
            <div className="dock-note muted">@statelyai/inspect · local stream + Stately pop-out</div>
            <InspectorPanel />
          </aside>
        )}
      </div>
    </div>
  );
}

function MetaStrip({
  mode,
  phase,
  rawTokens,
  govTokens,
}: {
  mode: Mode;
  phase: string;
  rawTokens: number;
  govTokens: number;
}) {
  const gov = mode === "governed";
  const rows = gov
    ? [
        { k: "Output", v: `JSON spec · ≈${govTokens} tokens`, good: true },
        { k: "Determinism", v: "✓ same spec → same UI", good: true },
        { k: "Numbers", v: "✓ bound to the data layer", good: true },
        { k: "State", v: "✓ xstate · illegal actions impossible", good: true },
      ]
    : [
        { k: "Output", v: `HTML page · ≈${rawTokens} tokens`, good: false },
        { k: "Determinism", v: "✕ different layout & numbers each run", good: false },
        { k: "Numbers", v: "✕ model-authored · headline ≠ your book", good: false },
        { k: "State", v: "✕ inline onclick · trade fires with no quote", good: false },
      ];
  return (
    <div className={`metastrip ${gov ? "gov" : "raw"} ${phase === "ready" ? "show" : "dim"}`}>
      {rows.map((r) => (
        <div className="meta" key={r.k}>
          <span className="meta-k">{r.k}</span>
          <span className={`meta-v ${r.good ? "pos" : "neg"}`}>{r.v}</span>
        </div>
      ))}
    </div>
  );
}

function Skeleton({ mode }: { mode: Mode }) {
  return (
    <div className="canvas">
      <div className="sk-row">
        <div className="sk sk-kpi" /> <div className="sk sk-kpi" /> <div className="sk sk-kpi" /> <div className="sk sk-kpi" />
      </div>
      <div className="sk-split">
        <div className="sk sk-chart" />
        <div className="sk sk-ticket" />
      </div>
      <p className="muted gen-note">
        {mode === "governed" ? "Composing from catalog → validating spec → binding data…" : "Asking the model to write the whole page…"}
      </p>
    </div>
  );
}
