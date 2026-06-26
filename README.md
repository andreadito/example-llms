# Front Office UI Engineering Labs — Predictable Trading UIs with LLMs

A 15-minute talk demo. Imagine an app with an LLM inside: a trader *describes* the desk tool they
need and the UI builds itself. The question is **how** the model builds it.

**Same prompt, two engines:**

- **Raw LLM → HTML** — the model free-hands the page. It looks *great* — that's the trap. The
  headline numbers are the model's and don't reconcile to the book, a metric or two is invented,
  the trade buttons run inline `onclick` with no state behind them, and every regeneration is a
  different page. None of it can be tested, reviewed, or certified.
- **json-render + xstate** — the model emits a compact, typed **JSON spec** against a whitelisted
  component catalog. Your **renderer** draws vetted components, the **data layer** owns every
  number, and **xstate** owns the interaction states. Predictable by construction.

> The thesis: **the LLM proposes the UI; deterministic code owns the truth — components, data, and
> state.** Orchestrator, not author.

## Run the demo

```bash
npm install
npm run dev      # open the printed URL (usually http://localhost:5173)
```

On screen: a prompt bar, a **Raw LLM → HTML / json-render + xstate** toggle, and **Generate**.
In **Raw** mode, hit Generate twice — you get a *different, equally polished* page each time
(non-determinism), and the headline P&L (+$63,400 / +$58,900) never matches the book total of
+$50,100. Click **“Show what the LLM produced”** to compare the HTML page (≈1,000–1,400 tokens)
against the JSON spec (≈430 tokens), and toggle the **State machine · xstate** tab to show the
config the model emitted to manage state. In **governed** mode, drive the order ticket:
**Get quote → Quoted → Fill → Filled** — and notice Fill simply doesn't exist before a quote.

### Live state visualization — local view + real Stately pop-out

Important: `@statelyai/inspect` does **not** ship a local visualizer. Its built-in inspectors render
Stately's **hosted** UI at `stately.ai`. What the package exposes locally is its standardized
**inspection event stream**. So there are two views, both fed from the same live actor
(`src/machine/inspector.ts` sends every event to both):

- **Inline statechart** (`src/components/StateChart.tsx`) — *our own* component, always on in the
  ticket, fully offline. Built from the live `ticketConfig` (can't drift); highlights the current
  state and lights up only the transitions legal right now. This is a **custom render**, not
  Stately's UI.
- **Local inspector panel** (`src/components/InspectorPanel.tsx`) — in governed mode, click **“Live
  state inspector (xstate, local)”**. It shows the raw **inspection-event log** streamed via
  `createInspector(adapter)` — offline, no external site. The statechart is *not* repeated here (it
  lives on the ticket).
- **Open in Stately ↗** (button in that panel) — opens the **genuine Stately inspector**
  (`createBrowserInspector`) in a pop-out window: their real visualizer, animating live. This one
  **needs network** (`stately.ai`). Events are buffered until you click, so it opens already showing
  the current state.

So: the custom view is local and always available; the Stately pop-out gives you the real hosted UI
when you have network and want it.

```bash
npm test         # unit tests: catalog validation, the machines, the pricer
```

## Run the slides

Open `slides/index.html` in a browser, or:

```bash
python3 -m http.server 5050 -d slides   # http://localhost:5050
```

> Slides load Reveal.js from a CDN. For an **offline venue**, download reveal.js locally and
> repoint the three CDN URLs first.

## How it works

| Concern | Owned by | File |
|---------|----------|------|
| What components exist | **zod catalog** (the json-render pattern) | `src/catalog/catalog.ts` |
| Turning a spec into UI | **renderer** → vetted React components | `src/render/Renderer.tsx`, `src/components/*` |
| Every number on screen | **data layer** (never the model) | `src/data/desk.ts` |
| Interaction states | **xstate** machines | `src/machine/ticketMachine.ts`, `src/machine/appMachine.ts` |
| The "LLM" output | scripted, offline | `src/llm/generate.ts` |

### The contrast, concretely

- **Raw mode** rotates through `rawVariants` in `src/llm/generate.ts`, rendered with
  `dangerouslySetInnerHTML`. These are deliberately *attractive* dashboards — the argument isn't
  that the model makes ugly UI, it's what you can't see at a glance: the headline P&L is the
  model's and doesn't reconcile to the +$50,100 book total; "Sharpe 2.41" / "Win rate 73%" are
  invented; the trade buttons run inline JS with no state machine; and each run is a different
  page. None of that is testable or certifiable — and the inline-JS surface is an XSS risk on top.
- **Governed mode** validates `governedSpec` against the catalog (`validateSpec`) and renders it
  with vetted components. Anything off-catalog or mistyped is rejected before it can draw, every
  number is a `source` binding into `src/data/desk.ts`, and the spec is byte-for-byte identical
  every run.

## A note on json-render and the live LLM

`src/catalog/catalog.ts` implements the json-render model — a whitelisted catalog of components,
each with a zod prop-schema, validated before render — kept dependency-free so the demo is
bulletproof offline. To use the real package: `npm i @json-render/core @json-render/react`, move
the catalog into `defineCatalog(z, {...})`, and render with its React renderer; the
`componentSchemas` drop straight in.

The "LLM" is scripted in `src/llm/generate.ts` for a reproducible, offline stage demo. Swap in a
real Claude call that returns the same `UiSpec` shape (governed) and the renderer, catalog, data,
and machines are unchanged.
