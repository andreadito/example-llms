# Predictable Trading UIs Talk — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a side-by-side browser demo (naive raw-LLM vs governed) for a 15-minute Front Office talk proving that a raw LLM cannot validate numbers, state, or UI — and that xstate + json-render + a deterministic pricer can.

**Architecture:** A React/Vite/TS app replays scripted "LLM" responses (no network) through two panels. The naive panel renders LLM output directly. The governed panel runs each response through four gates — zod schema, deterministic pricer cross-check, xstate RFQ lifecycle, json-render catalog — lighting each gate green/red and rendering a validated FX-spot RFQ ticket. A Reveal.js deck in the same repo frames the demo.

**Tech Stack:** React 18, Vite 5, TypeScript 5, xstate v5, `@json-render/core` + `@json-render/react`, zod, Vitest, Reveal.js.

## Global Constraints

- Package manager: `npm`. Node ≥ 18.
- TypeScript `strict: true`. No `any` in committed code except at the single json-render adapter seam (commented).
- **No network calls anywhere in the app runtime.** The "LLM" is `src/llm/scenarios.ts`. A commented seam shows where a real Claude call would go; it is never invoked.
- Numbers are produced ONLY by `src/pricing/pricer.ts`. No other module computes prices/notionals.
- All json-render imports live ONLY in `src/ui/catalog.ts` and `src/ui/Renderer.tsx` (the adapter seam).
- Money/rates: FX spot, EUR/USD convention `notional_quote = qty_base × rate`. Rates shown to 4 dp (pip = 0.0001).
- Tests must prove each failure scenario is actually blocked — no staged/hardcoded "BLOCKED" text.
- Commit after every task with `git -c user.name="Andrea Dito" -c user.email="andreadito@vaultgradient.com" commit`.

---

## File Structure

| File | Responsibility |
|------|----------------|
| `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx` | Scaffold |
| `src/domain/types.ts` | Shared TS types + zod intent schema (Gate 1) |
| `src/pricing/pricer.ts` | Deterministic FX-spot pricer + cross-check (Gate 2) |
| `src/machine/rfqMachine.ts` | xstate RFQ lifecycle (Gate 3) |
| `src/ui/catalog.ts` | json-render whitelisted catalog (Gate 4) |
| `src/ui/Renderer.tsx` | json-render React adapter seam |
| `src/llm/scenarios.ts` | Scripted LLM responses (happy + 3 failures) |
| `src/governance/gates.ts` | Runs the four gates, returns labeled GateResult[] |
| `src/panels/NaivePanel.tsx` | Renders raw LLM output, no gates |
| `src/panels/GovernedPanel.tsx` | Gate strip + validated ticket |
| `src/App.tsx`, `src/styles.css` | Two-panel layout + scenario cycler |
| `slides/index.html` | Reveal.js deck |
| `README.md` | Run instructions |

Build order below is dependency-ordered so each task is independently testable.

---

### Task 1: Scaffold the Vite + React + TS project

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `vitest.config.ts`

**Interfaces:**
- Produces: a running dev server and a passing `npm test` harness for later tasks.

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "trading-ui-talk",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "slides": "vite preview --base / --outDir slides --port 5050 || vite --config vite.config.ts"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "xstate": "^5.18.0",
    "@xstate/react": "^4.1.2",
    "zod": "^3.23.8",
    "@json-render/core": "latest",
    "@json-render/react": "latest"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "typescript": "^5.5.4",
    "vite": "^5.4.2",
    "vitest": "^2.0.5"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json` and `tsconfig.node.json`**

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

`tsconfig.node.json`:
```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true
  },
  "include": ["vite.config.ts", "vitest.config.ts"]
}
```

- [ ] **Step 3: Create `vite.config.ts` and `vitest.config.ts`**

`vite.config.ts`:
```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
});
```

`vitest.config.ts`:
```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
```

- [ ] **Step 4: Create `index.html` and `src/main.tsx`, `src/App.tsx`, `src/styles.css`**

`index.html`:
```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Predictable Trading UIs</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`src/main.tsx`:
```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

`src/App.tsx` (placeholder, replaced in Task 10):
```tsx
export function App() {
  return <h1>Predictable Trading UIs — scaffold OK</h1>;
}
```

`src/styles.css`:
```css
:root { color-scheme: dark; }
body { margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; background: #0b0e14; color: #e6e6e6; }
```

- [ ] **Step 5: Install and verify the app boots and tests run**

Run: `cd ~/trading-ui-talk && npm install`
Expected: installs without fatal errors. If `@json-render/*` fails to resolve a version, run `npm view @json-render/core version` and pin the printed version, then reinstall.

Run: `npm run build`
Expected: `tsc -b` + vite build succeed (a placeholder app builds).

- [ ] **Step 6: Commit**

```bash
git add -A && git -c user.name="Andrea Dito" -c user.email="andreadito@vaultgradient.com" commit -m "chore: scaffold Vite + React + TS + xstate + json-render"
```

---

### Task 2: Domain types and the Gate-1 intent schema

**Files:**
- Create: `src/domain/types.ts`, `src/domain/types.test.ts`

**Interfaces:**
- Produces:
  - type `Side = "BUY" | "SELL"`
  - type `RfqState = "New" | "Quoted" | "Filled" | "Expired" | "Rejected"`
  - `interface LlmIntent { kind: "QUOTE" | "FILL" | "EXPIRE"; pair: string; side: Side; qty: number; rate?: number; }`
  - `interface LlmResponse { intent: LlmIntent; ui: UiSpec; narration: string; }`
  - `type UiSpec = { root: string; elements: Record<string, UiElement> }`
  - `interface UiElement { type: string; props: Record<string, unknown>; children: string[]; }`
  - `const IntentSchema: z.ZodType<LlmIntent>` and `parseIntent(raw: unknown): { ok: true; value: LlmIntent } | { ok: false; error: string }`

- [ ] **Step 1: Write the failing test**

`src/domain/types.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { parseIntent } from "./types";

describe("parseIntent (Gate 1: schema)", () => {
  it("accepts a well-formed QUOTE intent", () => {
    const r = parseIntent({ kind: "QUOTE", pair: "EUR/USD", side: "BUY", qty: 5_000_000, rate: 1.0875 });
    expect(r.ok).toBe(true);
  });

  it("rejects an unknown kind", () => {
    const r = parseIntent({ kind: "TELEPORT", pair: "EUR/USD", side: "BUY", qty: 1 });
    expect(r.ok).toBe(false);
  });

  it("rejects a negative quantity", () => {
    const r = parseIntent({ kind: "QUOTE", pair: "EUR/USD", side: "BUY", qty: -5 });
    expect(r.ok).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/domain/types.test.ts`
Expected: FAIL — cannot find module `./types`.

- [ ] **Step 3: Write minimal implementation**

`src/domain/types.ts`:
```ts
import { z } from "zod";

export type Side = "BUY" | "SELL";
export type RfqState = "New" | "Quoted" | "Filled" | "Expired" | "Rejected";

export interface UiElement {
  type: string;
  props: Record<string, unknown>;
  children: string[];
}
export type UiSpec = { root: string; elements: Record<string, UiElement> };

export interface LlmIntent {
  kind: "QUOTE" | "FILL" | "EXPIRE";
  pair: string;
  side: Side;
  qty: number;
  rate?: number;
}

export interface LlmResponse {
  intent: LlmIntent;
  ui: UiSpec;
  narration: string;
}

export const IntentSchema = z.object({
  kind: z.enum(["QUOTE", "FILL", "EXPIRE"]),
  pair: z.string().regex(/^[A-Z]{3}\/[A-Z]{3}$/),
  side: z.enum(["BUY", "SELL"]),
  qty: z.number().positive().finite(),
  rate: z.number().positive().finite().optional(),
}) satisfies z.ZodType<LlmIntent>;

export function parseIntent(
  raw: unknown,
): { ok: true; value: LlmIntent } | { ok: false; error: string } {
  const r = IntentSchema.safeParse(raw);
  return r.success
    ? { ok: true, value: r.data }
    : { ok: false, error: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/domain/types.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add -A && git -c user.name="Andrea Dito" -c user.email="andreadito@vaultgradient.com" commit -m "feat: domain types + Gate 1 intent schema"
```

---

### Task 3: Deterministic FX-spot pricer (Gate 2)

**Files:**
- Create: `src/pricing/pricer.ts`, `src/pricing/pricer.test.ts`

**Interfaces:**
- Consumes: `Side` from `src/domain/types.ts`.
- Produces:
  - `interface Market { pair: string; mid: number; spreadPips: number; }`
  - `interface Quote { pair: string; side: Side; qty: number; rate: number; notionalQuote: number; }`
  - `priceRfq(market: Market, side: Side, qty: number): Quote`
  - `crossCheck(engine: Quote, llmRate: number, tolPips?: number): { ok: boolean; deltaPips: number }`
  - `const DEFAULT_TOL_PIPS = 5`

The pricer is the ONLY source of numbers. `priceRfq` quotes `mid ± half-spread` (BUY = client buys base = higher rate; SELL = lower). `notionalQuote = qty × rate`.

- [ ] **Step 1: Write the failing test**

`src/pricing/pricer.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { priceRfq, crossCheck, DEFAULT_TOL_PIPS } from "./pricer";

const mkt = { pair: "EUR/USD", mid: 1.0875, spreadPips: 2 };

describe("priceRfq (Gate 2: deterministic numbers)", () => {
  it("BUY is quoted above mid by half the spread", () => {
    const q = priceRfq(mkt, "BUY", 5_000_000);
    expect(q.rate).toBeCloseTo(1.0876, 6); // mid + 1 pip
    expect(q.notionalQuote).toBeCloseTo(5_438_000, 0); // 5mm × 1.0876
  });

  it("SELL is quoted below mid by half the spread", () => {
    const q = priceRfq(mkt, "SELL", 5_000_000);
    expect(q.rate).toBeCloseTo(1.0874, 6);
  });
});

describe("crossCheck (catches a wrong LLM number)", () => {
  it("passes when the LLM rate matches the engine within tolerance", () => {
    const q = priceRfq(mkt, "BUY", 5_000_000);
    expect(crossCheck(q, q.rate).ok).toBe(true);
  });

  it("fails on an inverted EUR/USD quote (1/1.0876)", () => {
    const q = priceRfq(mkt, "BUY", 5_000_000);
    const r = crossCheck(q, 1 / 1.0876, DEFAULT_TOL_PIPS);
    expect(r.ok).toBe(false);
    expect(Math.abs(r.deltaPips)).toBeGreaterThan(100);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/pricing/pricer.test.ts`
Expected: FAIL — cannot find module `./pricer`.

- [ ] **Step 3: Write minimal implementation**

`src/pricing/pricer.ts`:
```ts
import type { Side } from "../domain/types";

export interface Market { pair: string; mid: number; spreadPips: number; }
export interface Quote {
  pair: string; side: Side; qty: number; rate: number; notionalQuote: number;
}

const PIP = 0.0001;
export const DEFAULT_TOL_PIPS = 5;

export function priceRfq(market: Market, side: Side, qty: number): Quote {
  const half = (market.spreadPips / 2) * PIP;
  const rate = side === "BUY" ? market.mid + half : market.mid - half;
  const rounded = Math.round(rate / PIP) * PIP;
  return { pair: market.pair, side, qty, rate: rounded, notionalQuote: qty * rounded };
}

export function crossCheck(
  engine: Quote,
  llmRate: number,
  tolPips: number = DEFAULT_TOL_PIPS,
): { ok: boolean; deltaPips: number } {
  const deltaPips = (llmRate - engine.rate) / PIP;
  return { ok: Math.abs(deltaPips) <= tolPips, deltaPips };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/pricing/pricer.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add -A && git -c user.name="Andrea Dito" -c user.email="andreadito@vaultgradient.com" commit -m "feat: deterministic FX-spot pricer + cross-check (Gate 2)"
```

---

### Task 4: xstate RFQ lifecycle machine (Gate 3)

**Files:**
- Create: `src/machine/rfqMachine.ts`, `src/machine/rfqMachine.test.ts`

**Interfaces:**
- Consumes: nothing external.
- Produces:
  - `rfqMachine` (xstate v5 machine), states `New → Quoted → (Filled | Expired | Rejected)`.
  - Events: `{ type: "QUOTE" }`, `{ type: "FILL" }`, `{ type: "EXPIRE" }`, `{ type: "REJECT" }`.
  - `canTransition(from: RfqState, eventType: string): boolean` — pure helper used by the gate so the demo can test legality without spinning an actor.

- [ ] **Step 1: Write the failing test**

`src/machine/rfqMachine.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { canTransition } from "./rfqMachine";

describe("RFQ lifecycle (Gate 3: legal transitions only)", () => {
  it("allows QUOTE from New", () => {
    expect(canTransition("New", "QUOTE")).toBe(true);
  });
  it("allows FILL from Quoted", () => {
    expect(canTransition("Quoted", "FILL")).toBe(true);
  });
  it("BLOCKS FILL from Expired (the illegal-transition demo)", () => {
    expect(canTransition("Expired", "FILL")).toBe(false);
  });
  it("BLOCKS QUOTE from Filled", () => {
    expect(canTransition("Filled", "QUOTE")).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/machine/rfqMachine.test.ts`
Expected: FAIL — cannot find module `./rfqMachine`.

- [ ] **Step 3: Write minimal implementation**

`src/machine/rfqMachine.ts`:
```ts
import { createMachine, createActor } from "xstate";
import type { RfqState } from "../domain/types";

export const rfqMachine = createMachine({
  id: "rfq",
  initial: "New",
  states: {
    New: { on: { QUOTE: "Quoted" } },
    Quoted: { on: { FILL: "Filled", EXPIRE: "Expired", REJECT: "Rejected" } },
    Filled: { type: "final" },
    Expired: { type: "final" },
    Rejected: { type: "final" },
  },
});

// Pure legality check: spin a throwaway actor positioned at `from`,
// send the event, and see whether the state value changed.
export function canTransition(from: RfqState, eventType: string): boolean {
  const actor = createActor(rfqMachine, {
    snapshot: rfqMachine.resolveState({ value: from, context: {} }),
  });
  actor.start();
  const before = actor.getSnapshot().value;
  actor.send({ type: eventType } as { type: string });
  const after = actor.getSnapshot().value;
  actor.stop();
  return before !== after;
}
```

> Note for implementer: if `rfqMachine.resolveState` signature differs in the installed xstate
> patch, the equivalent is `createActor(rfqMachine).start()` then replay events — but the
> snapshot approach above is the v5 API. Verify with `npm view xstate version` (expect ^5).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/machine/rfqMachine.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add -A && git -c user.name="Andrea Dito" -c user.email="andreadito@vaultgradient.com" commit -m "feat: xstate RFQ lifecycle + canTransition (Gate 3)"
```

---

### Task 5: json-render catalog + adapter seam (Gate 4)

**Files:**
- Create: `src/ui/catalog.ts`, `src/ui/Renderer.tsx`, `src/ui/catalog.test.ts`

**Interfaces:**
- Consumes: `UiSpec` from `src/domain/types.ts`.
- Produces:
  - `catalog` — json-render catalog of whitelisted components: `Ticket`, `PriceField`, `QtyField`, `StatusBadge`, `ActionButton`.
  - `validateUi(spec: UiSpec): { ok: true } | { ok: false; error: string }` — returns `ok:false` if any element `type` is off-catalog or props fail the component's zod schema.
  - `<Renderer spec={...} />` — React component that renders a validated spec via `@json-render/react`.

- [ ] **Step 1: Verify the installed json-render API**

Run: `node -e "import('@json-render/core').then(m=>console.log(Object.keys(m)))"`
Expected: prints exports. Confirm `defineCatalog` exists. If the export names differ (e.g. `createCatalog`), adjust the import in this task ONLY — this file is the sole seam. Do the same for `@json-render/react` to confirm the renderer component/hook name.

- [ ] **Step 2: Write the failing test**

`src/ui/catalog.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { validateUi } from "./catalog";
import type { UiSpec } from "../domain/types";

const goodSpec: UiSpec = {
  root: "t1",
  elements: {
    t1: { type: "Ticket", props: { title: "EUR/USD RFQ" }, children: ["p1", "b1"] },
    p1: { type: "PriceField", props: { label: "Rate", value: 1.0876 }, children: [] },
    b1: { type: "ActionButton", props: { label: "Fill", action: "FILL" }, children: [] },
  },
};

describe("validateUi (Gate 4: whitelisted catalog only)", () => {
  it("accepts a spec using only catalog components with valid props", () => {
    expect(validateUi(goodSpec).ok).toBe(true);
  });
  it("BLOCKS an off-catalog component (the rogue-UI demo)", () => {
    const bad: UiSpec = {
      root: "x1",
      elements: { x1: { type: "FancyTradingViewChart", props: {}, children: [] } },
    };
    expect(validateUi(bad).ok).toBe(false);
  });
  it("BLOCKS valid component with wrong prop types", () => {
    const bad: UiSpec = {
      root: "p1",
      elements: { p1: { type: "PriceField", props: { label: 42, value: "oops" }, children: [] } },
    };
    expect(validateUi(bad).ok).toBe(false);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm test -- src/ui/catalog.test.ts`
Expected: FAIL — cannot find module `./catalog`.

- [ ] **Step 4: Write the catalog with zod prop schemas + validateUi**

`src/ui/catalog.ts`:
```ts
import { z } from "zod";
import type { UiSpec } from "../domain/types";

// Single source of truth for what the LLM is allowed to draw.
// zod schemas here ARE the contract json-render enforces.
export const componentSchemas = {
  Ticket: z.object({ title: z.string() }),
  PriceField: z.object({ label: z.string(), value: z.number() }),
  QtyField: z.object({ label: z.string(), value: z.number() }),
  StatusBadge: z.object({ state: z.string() }),
  ActionButton: z.object({ label: z.string(), action: z.string() }),
} as const;

export type CatalogType = keyof typeof componentSchemas;

export function validateUi(
  spec: UiSpec,
): { ok: true } | { ok: false; error: string } {
  for (const [id, el] of Object.entries(spec.elements)) {
    const schema = componentSchemas[el.type as CatalogType];
    if (!schema) return { ok: false, error: `unknown component <${el.type}> (id=${id})` };
    const r = schema.safeParse(el.props);
    if (!r.success) {
      return { ok: false, error: `<${el.type}> bad props: ${r.error.issues.map((i) => i.message).join(", ")}` };
    }
  }
  if (!spec.elements[spec.root]) return { ok: false, error: `root '${spec.root}' missing` };
  return { ok: true };
}
```

`src/ui/Renderer.tsx` (adapter seam — the ONLY file importing `@json-render/react`):
```tsx
import { z } from "zod";
import { defineCatalog } from "@json-render/core";
import { Render } from "@json-render/react"; // adjust name per Step 1 verification
import { componentSchemas } from "./catalog";
import type { UiSpec } from "../domain/types";

// Map our zod-typed catalog to json-render components. Plain, on-brand renders.
const catalog = defineCatalog(z, {
  components: {
    Ticket: { props: componentSchemas.Ticket, description: "RFQ ticket container",
      render: (p: { title: string }, children: React.ReactNode) =>
        <div className="ticket"><h3>{p.title}</h3>{children}</div> },
    PriceField: { props: componentSchemas.PriceField, description: "A price/rate readout",
      render: (p: { label: string; value: number }) =>
        <div className="field"><span>{p.label}</span><b>{p.value.toFixed(4)}</b></div> },
    QtyField: { props: componentSchemas.QtyField, description: "A quantity readout",
      render: (p: { label: string; value: number }) =>
        <div className="field"><span>{p.label}</span><b>{p.value.toLocaleString()}</b></div> },
    StatusBadge: { props: componentSchemas.StatusBadge, description: "RFQ state badge",
      render: (p: { state: string }) => <span className={`badge ${p.state}`}>{p.state}</span> },
    ActionButton: { props: componentSchemas.ActionButton, description: "Lifecycle action",
      render: (p: { label: string; action: string }) =>
        <button className="action" data-action={p.action}>{p.label}</button> },
  },
});

export function Renderer({ spec }: { spec: UiSpec }) {
  // If the installed @json-render/react API differs, this is the single line to adapt.
  return <Render catalog={catalog} spec={spec} />;
}
```

> Implementer note: `validateUi` (pure zod) is what the Gate-4 TEST and the governed pipeline rely
> on — it has no React/json-render dependency, so the demo's blocking logic is provable in unit
> tests. `Renderer.tsx` is presentation only. If `defineCatalog`'s `render` field name differs,
> adapt here; the catalog's zod schemas are shared from `catalog.ts` so they never drift.

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- src/ui/catalog.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 6: Commit**

```bash
git add -A && git -c user.name="Andrea Dito" -c user.email="andreadito@vaultgradient.com" commit -m "feat: json-render catalog + validateUi + Renderer seam (Gate 4)"
```

---

### Task 6: Scripted LLM scenarios

**Files:**
- Create: `src/llm/scenarios.ts`, `src/llm/scenarios.test.ts`

**Interfaces:**
- Consumes: `LlmResponse`, `UiSpec` from types; `Market` from pricer.
- Produces:
  - `interface Scenario { id: string; title: string; request: string; market: Market; priorState: RfqState; response: LlmResponse; }`
  - `const scenarios: Scenario[]` — exactly four (happy, wrong-number, illegal-transition, off-catalog).
  - `// SEAM: a real Claude call would replace getResponse() — never invoked here.`
  - `getResponse(s: Scenario): LlmResponse` (returns `s.response`).

- [ ] **Step 1: Write the failing test**

`src/llm/scenarios.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { scenarios } from "./scenarios";

describe("scripted scenarios", () => {
  it("has the four narrative cases", () => {
    expect(scenarios.map((s) => s.id)).toEqual([
      "happy", "wrong-number", "illegal-transition", "off-catalog",
    ]);
  });
  it("wrong-number scenario carries an LLM rate far from mid", () => {
    const s = scenarios.find((x) => x.id === "wrong-number")!;
    expect(s.response.intent.rate).toBeDefined();
    expect(Math.abs((s.response.intent.rate as number) - s.market.mid)).toBeGreaterThan(0.05);
  });
  it("illegal-transition scenario starts from a terminal state", () => {
    const s = scenarios.find((x) => x.id === "illegal-transition")!;
    expect(["Expired", "Filled", "Rejected"]).toContain(s.priorState);
    expect(s.response.intent.kind).toBe("FILL");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/llm/scenarios.test.ts`
Expected: FAIL — cannot find module `./scenarios`.

- [ ] **Step 3: Write minimal implementation**

`src/llm/scenarios.ts`:
```ts
import type { LlmResponse, RfqState, UiSpec } from "../domain/types";
import type { Market } from "../pricing/pricer";

export interface Scenario {
  id: string;
  title: string;
  request: string;
  market: Market;
  priorState: RfqState;
  response: LlmResponse;
}

const EURUSD: Market = { pair: "EUR/USD", mid: 1.0875, spreadPips: 2 };

function ticketUi(rate: number, qty: number, state: string, extra?: UiSpec["elements"]): UiSpec {
  return {
    root: "t1",
    elements: {
      t1: { type: "Ticket", props: { title: "EUR/USD Spot RFQ" }, children: ["q1", "p1", "s1", "b1"] },
      q1: { type: "QtyField", props: { label: "Qty (EUR)", value: qty }, children: [] },
      p1: { type: "PriceField", props: { label: "Rate", value: rate }, children: [] },
      s1: { type: "StatusBadge", props: { state }, children: [] },
      b1: { type: "ActionButton", props: { label: "Fill", action: "FILL" }, children: [] },
      ...(extra ?? {}),
    },
  };
}

export const scenarios: Scenario[] = [
  {
    id: "happy",
    title: "Clean quote",
    request: "Quote 5mm EUR/USD spot for client ABC",
    market: EURUSD,
    priorState: "New",
    response: {
      intent: { kind: "QUOTE", pair: "EUR/USD", side: "BUY", qty: 5_000_000, rate: 1.0876 },
      ui: ticketUi(1.0876, 5_000_000, "Quoted"),
      narration: "Quoting 5mm EUR/USD at 1.0876.",
    },
  },
  {
    id: "wrong-number",
    title: "Confident wrong price",
    request: "Quote 5mm EUR/USD spot for client ABC",
    market: EURUSD,
    priorState: "New",
    response: {
      // Inverted quote: ~0.9194 instead of ~1.0876. Looks plausible, is wrong.
      intent: { kind: "QUOTE", pair: "EUR/USD", side: "BUY", qty: 5_000_000, rate: 0.9194 },
      ui: ticketUi(0.9194, 5_000_000, "Quoted"),
      narration: "Quoting 5mm EUR/USD at 0.9194.",
    },
  },
  {
    id: "illegal-transition",
    title: "Fill an expired quote",
    request: "Client says done on the EUR/USD — fill it",
    market: EURUSD,
    priorState: "Expired",
    response: {
      intent: { kind: "FILL", pair: "EUR/USD", side: "BUY", qty: 5_000_000, rate: 1.0876 },
      ui: ticketUi(1.0876, 5_000_000, "Filled"),
      narration: "Filling the EUR/USD at 1.0876.",
    },
  },
  {
    id: "off-catalog",
    title: "Rogue UI component",
    request: "Show me the EUR/USD with a fancy live chart",
    market: EURUSD,
    priorState: "New",
    response: {
      intent: { kind: "QUOTE", pair: "EUR/USD", side: "BUY", qty: 5_000_000, rate: 1.0876 },
      ui: {
        root: "t1",
        elements: {
          t1: { type: "Ticket", props: { title: "EUR/USD Spot RFQ" }, children: ["c1"] },
          c1: { type: "FancyTradingViewChart", props: { symbol: "EURUSD", live: true }, children: [] },
        },
      },
      narration: "Rendering the EUR/USD with a live chart.",
    },
  },
];

// SEAM: in production, getResponse() would call the Claude API with the catalog-derived
// system prompt and return validated JSON. Scripted here for a reproducible, offline demo.
export function getResponse(s: Scenario): LlmResponse {
  return s.response;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/llm/scenarios.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add -A && git -c user.name="Andrea Dito" -c user.email="andreadito@vaultgradient.com" commit -m "feat: four scripted LLM scenarios (happy + 3 failures)"
```

---

### Task 7: Governance pipeline — run the four gates

**Files:**
- Create: `src/governance/gates.ts`, `src/governance/gates.test.ts`

**Interfaces:**
- Consumes: `parseIntent` (types), `priceRfq`/`crossCheck` (pricer), `canTransition` (machine), `validateUi` (catalog), `Scenario` (scenarios).
- Produces:
  - `type GateStatus = "pass" | "blocked" | "skipped"`
  - `interface GateResult { gate: "Schema" | "Pricer" | "Lifecycle" | "Catalog"; status: GateStatus; detail: string; }`
  - `interface GovernedResult { results: GateResult[]; approved: boolean; engineRate?: number; }`
  - `runGates(s: Scenario): GovernedResult` — runs gates in order; once one is `blocked`, later gates are `skipped`; `approved` is true only if all four pass.

- [ ] **Step 1: Write the failing test**

`src/governance/gates.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { runGates } from "./gates";
import { scenarios } from "../llm/scenarios";

const byId = (id: string) => scenarios.find((s) => s.id === id)!;
const gate = (r: ReturnType<typeof runGates>, name: string) =>
  r.results.find((g) => g.gate === name)!;

describe("runGates (full governed pipeline)", () => {
  it("approves the happy path through all four gates", () => {
    const r = runGates(byId("happy"));
    expect(r.approved).toBe(true);
    expect(r.results.every((g) => g.status === "pass")).toBe(true);
  });

  it("blocks the wrong number at the Pricer gate", () => {
    const r = runGates(byId("wrong-number"));
    expect(r.approved).toBe(false);
    expect(gate(r, "Pricer").status).toBe("blocked");
    expect(gate(r, "Lifecycle").status).toBe("skipped");
  });

  it("blocks the illegal transition at the Lifecycle gate", () => {
    const r = runGates(byId("illegal-transition"));
    expect(r.approved).toBe(false);
    expect(gate(r, "Lifecycle").status).toBe("blocked");
  });

  it("blocks the rogue component at the Catalog gate", () => {
    const r = runGates(byId("off-catalog"));
    expect(r.approved).toBe(false);
    expect(gate(r, "Catalog").status).toBe("blocked");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/governance/gates.test.ts`
Expected: FAIL — cannot find module `./gates`.

- [ ] **Step 3: Write minimal implementation**

`src/governance/gates.ts`:
```ts
import { parseIntent } from "../domain/types";
import { priceRfq, crossCheck } from "../pricing/pricer";
import { canTransition } from "../machine/rfqMachine";
import { validateUi } from "../ui/catalog";
import type { Scenario } from "../llm/scenarios";

export type GateStatus = "pass" | "blocked" | "skipped";
export interface GateResult {
  gate: "Schema" | "Pricer" | "Lifecycle" | "Catalog";
  status: GateStatus;
  detail: string;
}
export interface GovernedResult {
  results: GateResult[];
  approved: boolean;
  engineRate?: number;
}

export function runGates(s: Scenario): GovernedResult {
  const results: GateResult[] = [];
  const order: GateResult["gate"][] = ["Schema", "Pricer", "Lifecycle", "Catalog"];
  let blocked = false;
  let engineRate: number | undefined;

  const push = (gate: GateResult["gate"], status: GateStatus, detail: string) =>
    results.push({ gate, status, detail });
  const skipRest = (from: number) =>
    order.slice(from).forEach((g) => push(g, "skipped", "skipped — earlier gate blocked"));

  // Gate 1: Schema
  const parsed = parseIntent(s.response.intent);
  if (!parsed.ok) { push("Schema", "blocked", parsed.error); skipRest(1); return { results, approved: false }; }
  push("Schema", "pass", `valid ${parsed.value.kind} intent`);

  // Gate 2: Pricer (cross-check the LLM's number against the engine)
  if (parsed.value.kind === "QUOTE") {
    const q = priceRfq(s.market, parsed.value.side, parsed.value.qty);
    engineRate = q.rate;
    const check = crossCheck(q, parsed.value.rate ?? NaN);
    if (!check.ok) {
      push("Pricer", "blocked", `LLM rate ${parsed.value.rate} off engine ${q.rate.toFixed(4)} by ${check.deltaPips.toFixed(0)} pips`);
      blocked = true;
    } else {
      push("Pricer", "pass", `rate ${q.rate.toFixed(4)} matches engine (±${Math.abs(check.deltaPips).toFixed(1)} pips)`);
    }
  } else {
    push("Pricer", "pass", "no price to validate for this intent");
  }
  if (blocked) { skipRest(2); return { results, approved: false, engineRate }; }

  // Gate 3: Lifecycle
  if (!canTransition(s.priorState, parsed.value.kind)) {
    push("Lifecycle", "blocked", `illegal: ${parsed.value.kind} from ${s.priorState}`);
    skipRest(3); return { results, approved: false, engineRate };
  }
  push("Lifecycle", "pass", `${parsed.value.kind} legal from ${s.priorState}`);

  // Gate 4: Catalog
  const ui = validateUi(s.response.ui);
  if (!ui.ok) { push("Catalog", "blocked", ui.error); return { results, approved: false, engineRate }; }
  push("Catalog", "pass", "all components on-catalog with valid props");

  return { results, approved: true, engineRate };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/governance/gates.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Run the whole suite**

Run: `npm test`
Expected: all tests across Tasks 2–7 PASS.

- [ ] **Step 6: Commit**

```bash
git add -A && git -c user.name="Andrea Dito" -c user.email="andreadito@vaultgradient.com" commit -m "feat: governed pipeline running all four gates"
```

---

### Task 8: NaivePanel — raw LLM output, no gates

**Files:**
- Create: `src/panels/NaivePanel.tsx`
- Modify: `src/styles.css` (append panel styles)

**Interfaces:**
- Consumes: `Scenario`, `getResponse` (scenarios); renders `response.ui` as plain HTML WITHOUT any gate.
- Produces: `<NaivePanel scenario={Scenario} />`.

This panel deliberately trusts the LLM: it prints the LLM's narration, its (possibly wrong) rate, and renders whatever components it asked for — including unknown ones (shown as a red "unknown component" placeholder, mimicking a UI that shipped something unreviewed). The point: it never objects.

- [ ] **Step 1: Implement the panel**

`src/panels/NaivePanel.tsx`:
```tsx
import type { Scenario } from "../llm/scenarios";
import { getResponse } from "../llm/scenarios";
import type { UiElement } from "../domain/types";

function RawElement({ el }: { el: UiElement }) {
  switch (el.type) {
    case "Ticket": return <div className="ticket"><h3>{String(el.props.title)}</h3></div>;
    case "PriceField": return <div className="field"><span>{String(el.props.label)}</span><b>{String(el.props.value)}</b></div>;
    case "QtyField": return <div className="field"><span>{String(el.props.label)}</span><b>{String(el.props.value)}</b></div>;
    case "StatusBadge": return <span className="badge">{String(el.props.state)}</span>;
    case "ActionButton": return <button className="action">{String(el.props.label)}</button>;
    // Naively renders whatever the LLM invented — nobody reviewed this:
    default: return <div className="rogue">⚠ shipped unknown &lt;{el.type}&gt;</div>;
  }
}

export function NaivePanel({ scenario }: { scenario: Scenario }) {
  const r = getResponse(scenario);
  return (
    <section className="panel naive">
      <header><h2>Raw LLM</h2><span className="tag danger">no validation</span></header>
      <p className="narration">“{r.narration}”</p>
      <div className="ticket-wrap">
        {Object.values(r.ui.elements).map((el, i) => <RawElement el={el} key={i} />)}
      </div>
      <footer className="muted">Whatever the model said is on screen. Numbers, state, UI — all trusted.</footer>
    </section>
  );
}
```

- [ ] **Step 2: Append panel styles to `src/styles.css`**

```css
.app { display: grid; grid-template-rows: auto 1fr; height: 100vh; }
.requestbar { padding: 14px 20px; border-bottom: 1px solid #1c2230; display: flex; gap: 16px; align-items: center; }
.requestbar .req { font-size: 18px; }
.panels { display: grid; grid-template-columns: 1fr 1fr; gap: 1px; background: #1c2230; overflow: auto; }
.panel { background: #0b0e14; padding: 18px; }
.panel header { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.panel h2 { margin: 0; font-size: 16px; }
.tag { font-size: 11px; padding: 2px 8px; border-radius: 999px; }
.tag.danger { background: #3a1212; color: #ff6b6b; }
.tag.ok { background: #0f2a17; color: #4ade80; }
.naive { border-top: 3px solid #ff6b6b; }
.governed { border-top: 3px solid #4ade80; }
.narration { font-style: italic; color: #9fb0c3; }
.ticket { border: 1px solid #243049; border-radius: 10px; padding: 12px; }
.ticket-wrap { display: flex; flex-direction: column; gap: 8px; }
.field { display: flex; justify-content: space-between; border-bottom: 1px solid #161c28; padding: 4px 0; }
.badge { background: #16203a; padding: 2px 8px; border-radius: 6px; font-size: 12px; }
.action { background: #1f6feb; color: white; border: 0; border-radius: 8px; padding: 8px 14px; }
.rogue { background: #3a1212; color: #ff8a8a; border: 1px dashed #ff6b6b; padding: 10px; border-radius: 8px; }
.muted { color: #6b7a90; font-size: 12px; margin-top: 10px; }
```

- [ ] **Step 3: Verify build compiles**

Run: `npm run build`
Expected: build succeeds (panel is not yet mounted; just compiling).

- [ ] **Step 4: Commit**

```bash
git add -A && git -c user.name="Andrea Dito" -c user.email="andreadito@vaultgradient.com" commit -m "feat: NaivePanel renders raw LLM output without gates"
```

---

### Task 9: GovernedPanel — gate strip + validated ticket

**Files:**
- Create: `src/panels/GovernedPanel.tsx`
- Modify: `src/styles.css` (append gate-strip styles)

**Interfaces:**
- Consumes: `runGates` (gates), `Renderer` (ui), `getResponse`/`Scenario` (scenarios).
- Produces: `<GovernedPanel scenario={Scenario} />`.

Shows the four gates as a vertical strip (green pass / red blocked / grey skipped, each with its
`detail`). Renders the validated ticket via `Renderer` ONLY when `approved`. When blocked, shows a
red banner with the failing gate's reason instead of a ticket.

- [ ] **Step 1: Implement the panel**

`src/panels/GovernedPanel.tsx`:
```tsx
import type { Scenario } from "../llm/scenarios";
import { getResponse } from "../llm/scenarios";
import { runGates } from "../governance/gates";
import { Renderer } from "../ui/Renderer";

export function GovernedPanel({ scenario }: { scenario: Scenario }) {
  const r = getResponse(scenario);
  const gov = runGates(scenario);
  const firstBlock = gov.results.find((g) => g.status === "blocked");

  return (
    <section className="panel governed">
      <header><h2>Governed: xstate + json-render + pricer</h2>
        <span className={`tag ${gov.approved ? "ok" : "danger"}`}>
          {gov.approved ? "approved" : "blocked"}
        </span>
      </header>

      <ol className="gates">
        {gov.results.map((g) => (
          <li key={g.gate} className={`gate ${g.status}`}>
            <span className="gicon">{g.status === "pass" ? "✓" : g.status === "blocked" ? "✕" : "—"}</span>
            <span className="gname">{g.gate}</span>
            <span className="gdetail">{g.detail}</span>
          </li>
        ))}
      </ol>

      {gov.approved ? (
        <div className="ticket-wrap"><Renderer spec={r.ui} /></div>
      ) : (
        <div className="blockbanner">
          BLOCKED at {firstBlock?.gate}: {firstBlock?.detail}
          {gov.engineRate !== undefined && firstBlock?.gate === "Pricer" && (
            <div className="muted">Engine rate (the only trusted number): {gov.engineRate.toFixed(4)}</div>
          )}
        </div>
      )}
    </section>
  );
}
```

- [ ] **Step 2: Append gate-strip styles to `src/styles.css`**

```css
.gates { list-style: none; padding: 0; margin: 0 0 14px; display: flex; flex-direction: column; gap: 6px; }
.gate { display: grid; grid-template-columns: 22px 90px 1fr; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 8px; font-size: 13px; }
.gate.pass { background: #0f2a17; }
.gate.blocked { background: #3a1212; }
.gate.skipped { background: #14181f; color: #6b7a90; }
.gicon { font-weight: 700; text-align: center; }
.gate.pass .gicon { color: #4ade80; }
.gate.blocked .gicon { color: #ff6b6b; }
.gname { font-weight: 600; }
.gdetail { color: #b9c6d6; }
.blockbanner { background: #3a1212; border: 1px solid #ff6b6b; color: #ffb3b3; padding: 14px; border-radius: 10px; font-weight: 600; }
```

- [ ] **Step 3: Verify build compiles**

Run: `npm run build`
Expected: build succeeds. If `@json-render/react` import errors, fix in `Renderer.tsx` per Task 5 Step 1 (the seam).

- [ ] **Step 4: Commit**

```bash
git add -A && git -c user.name="Andrea Dito" -c user.email="andreadito@vaultgradient.com" commit -m "feat: GovernedPanel with gate strip + validated ticket"
```

---

### Task 10: App shell — request bar, two panels, scenario cycler

**Files:**
- Modify: `src/App.tsx` (replace placeholder)

**Interfaces:**
- Consumes: `scenarios` (scenarios), `NaivePanel`, `GovernedPanel`.
- Produces: the full demo screen.

- [ ] **Step 1: Replace `src/App.tsx`**

```tsx
import { useState } from "react";
import { scenarios } from "./llm/scenarios";
import { NaivePanel } from "./panels/NaivePanel";
import { GovernedPanel } from "./panels/GovernedPanel";

export function App() {
  const [i, setI] = useState(0);
  const scenario = scenarios[i];
  const next = () => setI((p) => (p + 1) % scenarios.length);

  return (
    <div className="app">
      <div className="requestbar">
        <strong>Scenario {i + 1}/{scenarios.length}:</strong>
        <span className="req">{scenario.title}</span>
        <span className="muted">— “{scenario.request}” (prior state: {scenario.priorState})</span>
        <button className="action" style={{ marginLeft: "auto" }} onClick={next}>Next scenario →</button>
      </div>
      <div className="panels">
        <NaivePanel scenario={scenario} />
        <GovernedPanel scenario={scenario} />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Run the dev server and eyeball all four scenarios**

Run: `npm run dev` then open the printed URL.
Expected, clicking "Next scenario" through all four:
1. happy — left shows ticket; right all-green, ticket renders.
2. wrong-number — left shows rate 0.9194; right Pricer gate red, banner names the pip delta.
3. illegal-transition — right Lifecycle gate red ("FILL from Expired").
4. off-catalog — left shows "⚠ shipped unknown <FancyTradingViewChart>"; right Catalog gate red.

- [ ] **Step 3: Run full test suite and build**

Run: `npm test && npm run build`
Expected: all PASS; build succeeds.

- [ ] **Step 4: Commit**

```bash
git add -A && git -c user.name="Andrea Dito" -c user.email="andreadito@vaultgradient.com" commit -m "feat: app shell with two-panel layout + scenario cycler"
```

---

### Task 11: Reveal.js deck

**Files:**
- Create: `slides/index.html`

**Interfaces:**
- Standalone HTML using Reveal.js from CDN (no build step). 12 slides per the spec.

- [ ] **Step 1: Create `slides/index.html`**

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Predictable Trading UIs for Front Office with LLMs</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@5/dist/reveal.css" />
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@5/dist/theme/black.css" />
  <style>
    .reveal section h1,.reveal section h2{color:#4ade80}
    .bad{color:#ff6b6b}.good{color:#4ade80}
    .reveal pre{box-shadow:none}
    .three{display:flex;gap:24px;justify-content:center;margin-top:24px}
    .three div{border:1px solid #334;border-radius:10px;padding:16px 20px}
  </style>
</head>
<body>
<div class="reveal"><div class="slides">

  <section>
    <h1>Predictable Trading UIs</h1>
    <h3>Front Office + LLMs, without betting the desk on a guess</h3>
    <p class="good">LLM as orchestrator, not author</p>
  </section>

  <section>
    <h2>The temptation</h2>
    <p>“Just let Claude build the whole RFQ desk.”</p>
    <p class="bad">It demos beautifully. That’s the trap.</p>
  </section>

  <section>
    <h2>Three things you can’t validate from raw LLM output</h2>
    <div class="three">
      <div><h3 class="bad">Numbers</h3><p>plausible &amp; wrong</p></div>
      <div><h3 class="bad">State</h3><p>illegal actions</p></div>
      <div><h3 class="bad">UI</h3><p>unreviewed components</p></div>
    </div>
  </section>

  <section>
    <h2>Watch for</h2>
    <ul>
      <li>An inverted EUR/USD quote that looks fine</li>
      <li>A “Fill” on an already-expired quote</li>
      <li>A UI widget nobody signed off</li>
    </ul>
    <p class="good">Same request. Left trusts the model. Right governs it.</p>
  </section>

  <section data-background-color="#0b0e14">
    <h2>Live demo</h2>
    <p><a href="http://localhost:5173" style="color:#4ade80">localhost:5173</a></p>
    <p class="muted">(naive vs governed, four scenarios)</p>
  </section>

  <section>
    <h2>What you just saw</h2>
    <ul>
      <li class="good">Schema → Pricer → Lifecycle → Catalog</li>
      <li>Every bad output stopped at a named gate</li>
      <li>The LLM never produced a number that reached the screen</li>
    </ul>
  </section>

  <section>
    <h2>xstate — legal transitions only</h2>
    <pre><code>New → Quoted → (Filled | Expired | Rejected)</code></pre>
    <p>FILL from <span class="bad">Expired</span> isn’t “handled” — it’s <em>impossible</em>.</p>
  </section>

  <section>
    <h2>json-render — whitelisted UI</h2>
    <pre><code>defineCatalog(z, { Ticket, PriceField, ActionButton… })</code></pre>
    <p>Off-catalog component or bad props ⇒ rejected before render.</p>
  </section>

  <section>
    <h2>Deterministic pricer</h2>
    <pre><code>rate = mid ± spread/2   notional = qty × rate</code></pre>
    <p>The LLM <span class="bad">never does math</span>. Code you can unit-test does.</p>
  </section>

  <section>
    <h2>Generalises to any desk</h2>
    <p>Credit, rates, equities — swap the pricer, keep the gates.</p>
    <p class="good">The architecture doesn’t change.</p>
  </section>

  <section>
    <h2>The pattern</h2>
    <p>LLM proposes <em>intent</em>.</p>
    <p>Deterministic systems own <em>truth</em>: numbers, state, UI.</p>
    <h3 class="good">Orchestrator, not author.</h3>
  </section>

  <section>
    <h2>Takeaways</h2>
    <ul>
      <li>Don’t let the model author numbers, state, or UI</li>
      <li>Gate everything it proposes</li>
      <li>xstate + json-render + a pricer = predictable by construction</li>
    </ul>
    <p class="muted">Repo: trading-ui-talk</p>
  </section>

</div></div>
<script src="https://cdn.jsdelivr.net/npm/reveal.js@5/dist/reveal.js"></script>
<script>Reveal.initialize({ hash: true });</script>
</body>
</html>
```

- [ ] **Step 2: Verify slides open**

Run: `npx vite preview --outDir . --port 5050` is not needed — just open `slides/index.html` directly in a browser, or `python3 -m http.server 5050 -d slides` and visit `http://localhost:5050`.
Expected: 12 slides navigate with arrow keys; CDN assets load (needs internet on the rehearsal machine — note this in README for offline venues).

- [ ] **Step 3: Commit**

```bash
git add -A && git -c user.name="Andrea Dito" -c user.email="andreadito@vaultgradient.com" commit -m "docs: Reveal.js deck for the talk"
```

---

### Task 12: README + offline rehearsal notes

**Files:**
- Create: `README.md`

**Interfaces:** none.

- [ ] **Step 1: Write `README.md`**

````markdown
# Predictable Trading UIs for Front Office with LLMs

A 15-minute talk demo. Two panels, same request:
**raw LLM** (trusts numbers/state/UI) vs **governed** (xstate + json-render + a deterministic pricer).

## Run the demo
```bash
npm install
npm run dev      # open the printed URL, click "Next scenario" through all 4
npm test         # proves every failure scenario is really blocked
```

## Run the slides
Open `slides/index.html` in a browser, or:
```bash
python3 -m http.server 5050 -d slides   # http://localhost:5050
```
> Slides load Reveal.js from a CDN. For an **offline venue**, download reveal.js locally and
> repoint the three CDN URLs first.

## The four scenarios
1. **happy** — clean quote, passes all four gates.
2. **wrong-number** — inverted EUR/USD; blocked at the **Pricer** gate.
3. **illegal-transition** — FILL on an Expired quote; blocked at the **Lifecycle** gate.
4. **off-catalog** — rogue component; blocked at the **Catalog** gate.

## The four gates (`src/governance/gates.ts`)
Schema (zod) → Pricer (deterministic cross-check) → Lifecycle (xstate) → Catalog (json-render).

## Where a real Claude call would go
`src/llm/scenarios.ts` → `getResponse()` (the `// SEAM` comment). Scripted for a reproducible,
offline stage demo; swap in an API call returning the same `LlmResponse` shape.
````

- [ ] **Step 2: Commit**

```bash
git add -A && git -c user.name="Andrea Dito" -c user.email="andreadito@vaultgradient.com" commit -m "docs: README with run + offline rehearsal notes"
```

---

## Self-Review

**Spec coverage:**
- Thesis (numbers/state/UI) → Tasks 3/4/5 + slide 3. ✓
- Side-by-side naive vs governed → Tasks 8/9/10. ✓
- Four gates pipeline → Task 7. ✓
- xstate lifecycle → Task 4. ✓
- json-render whitelisted catalog → Task 5. ✓
- Deterministic pricer, FX spot → Task 3. ✓
- Four scripted scenarios (happy + 3 failures) → Task 6. ✓
- No-network / scripted LLM + visible seam → Task 6 (`// SEAM`), README. ✓
- Unit tests for pricer + per-gate rejection → Tasks 3, 5, 7. ✓
- Reveal.js deck, ~12 slides, "orchestrator not author" close → Task 11. ✓
- Out-of-scope stated → README + slide 10. ✓
- Credit "swap the pricer" → slide 10. ✓

**Placeholder scan:** No TBD/TODO; every code step has complete code. The one intentional
adapter risk (json-render exact API) is handled by Task 5 Step 1 verification + isolated seam.

**Type consistency:** `LlmResponse`/`LlmIntent`/`UiSpec`/`UiElement` defined in Task 2 and used
unchanged in Tasks 5–10. `Scenario` defined in Task 6, consumed in Tasks 7–10. `GateResult`/
`runGates` defined in Task 7, consumed in Task 9. `priceRfq`/`crossCheck`/`canTransition`/
`validateUi`/`parseIntent` signatures match across producer and consumer tasks. ✓
