# Predictable Trading UIs for Front Office with LLMs — Demo & Talk Design

**Date:** 2026-06-26
**Author:** Andrea Dito
**Format:** 15-minute talk with a live, side-by-side browser demo and a Reveal.js deck.

## Thesis

Letting an LLM build a trading platform end-to-end is unsafe, because you have **no way to
validate the three things that matter on a Front Office desk**:

1. **Numbers** — the LLM will confidently return a *plausible but wrong* price/notional.
2. **State** — the LLM will happily emit an *illegal* lifecycle action (e.g. fill an expired quote).
3. **UI** — the LLM will render *off-catalog* components nobody reviewed, signed off, or risk-approved.

The fix is not "stop using LLMs." It is: **use the LLM as an orchestrator, not an author.**
The LLM proposes *intent*; deterministic systems own *truth*:

- **Deterministic pricer** owns the numbers — the LLM never does arithmetic.
- **xstate** owns the lifecycle — only legal state transitions are possible.
- **json-render** owns the UI surface — only a whitelisted, schema-validated component catalog can render.

One-line takeaway for the audience: **"LLM as orchestrator, not author."**

## Audience & goal

Front Office (FX/credit) plus technologists at a bank. The goal is to change one belief:
"just let Claude build the whole thing" → "wrap the LLM in deterministic guardrails it cannot
bypass." Success = a skeptic leaves able to name the three validation gates and why a raw LLM
fails them.

## Narrative: side-by-side, naive vs governed

A single screen, one request bar at the top, two panels below.

- **LEFT — "Vibe-coded" (raw LLM):** the scripted LLM response is rendered directly as UI and
  numbers, with no gates. On the failure scenarios it shows a wrong price, an illegal "Fill"
  action on an expired quote, and an unapproved component. It *looks* legitimate — that is the
  point.
- **RIGHT — Governed:** the same scripted LLM response flows through four labeled gates. Bad
  outputs are **visibly rejected** with a red banner naming the violation; good outputs render a
  clean, validated RFQ ticket.

A "Next scenario" control cycles through the scripted exchanges live so the contrast repeats
across cases.

## The governed pipeline (architecture)

```
User request ("Quote 5mm EUR/USD spot, client ABC")
        │
        ▼
  [LLM] proposes INTENT as JSON          ← scripted responses (incl. deliberately bad ones)
        │
        ▼
  Gate 1 — Schema (zod):  is the intent well-formed?      → reject malformed
        │
        ▼
  Gate 2 — Pricer:  deterministic engine computes the number.
        │            LLM's number is DISPLAYED but never trusted;
        │            cross-check |llm_price - engine_price| > tol  ⇒ flag/block
        ▼
  Gate 3 — xstate RFQ machine:  is this event legal in the current state?
        │            New → Quoted → (Filled | Expired | Rejected)
        ▼
  Gate 4 — json-render catalog:  render ONLY whitelisted, zod-typed components
        │
        ▼
   Predictable, validated RFQ ticket UI
```

Each gate is an on-screen checkpoint in the governed panel that lights **green (pass)** or
**red (blocked, with reason)**, so the audience literally watches validation happen.

### Why each library

- **xstate (v5)** — the RFQ lifecycle is a finite state machine. Transitions not defined in the
  machine are impossible by construction. The LLM sends an *event* (`FILL`, `EXPIRE`…); the
  machine, not the LLM, decides whether it is allowed in the current state.
- **json-render (`@json-render/core` + `@json-render/react`)** — the UI is a flat, ID-referenced
  JSON spec that may only reference components in a `defineCatalog(...)` whitelist, each with a
  **zod** prop schema. Off-catalog types or mistyped props fail validation before render. The LLM
  cannot introduce an unreviewed widget.
- **Deterministic pricer** — a pure, unit-tested function. It is the *only* code allowed to
  produce a number. This is the concrete answer to "how do you validate the numbers?"

## What we build

### Stack
- React + Vite + TypeScript
- `xstate` v5
- `@json-render/core`, `@json-render/react`
- `zod`
- A scripted "LLM" module — **no network calls** — with a clearly-marked seam where a real Claude
  API call would go (so the audience sees it's a swap-in, not a fake).

### Asset class
- **FX spot** (e.g. EUR/USD). `notional = qty × rate`; quote = `mid ± spread`. Clean, universally
  understood numbers; easy to show an inverted quote or a wrong-precision pip.
- Credit (bond/CDS) is **out of scope for code**, shown on a slide as "same pattern, swap the
  pricer."

### Modules
- `src/llm/scenarios.ts` — scripted exchanges. At least four:
  1. **Happy path** — correct intent, correct number, legal transition, on-catalog UI → renders.
  2. **Wrong number** — LLM returns an inverted/mis-priced quote → Gate 2 blocks.
  3. **Illegal transition** — LLM tries to `FILL` an `Expired` quote → Gate 3 blocks.
  4. **Off-catalog UI** — LLM emits an unknown component / bad props → Gate 4 (catalog) blocks.
     (Gate 1 validates the *intent* JSON; Gate 4 validates the *UI* spec against the catalog.)
- `src/pricing/pricer.ts` — pure FX spot pricer + cross-check helper. Unit-tested.
- `src/machine/rfqMachine.ts` — xstate RFQ lifecycle machine.
- `src/ui/catalog.ts` — json-render catalog (whitelisted, zod-typed components: ticket Card,
  PriceField, QtyField, ActionButton, StatusBadge…).
- `src/panels/NaivePanel.tsx` — renders raw LLM output, no gates.
- `src/panels/GovernedPanel.tsx` — runs the four gates, renders the gate strip + validated ticket.
- `src/App.tsx` — request bar, two-panel layout, scenario cycler.

### Tests
- Unit tests for the pricer (the "numbers are validated by code you can read" claim must be true).
- A test per gate proving the bad scenario is rejected (so the demo's blocks are real, not staged).

## Slides (Reveal.js, in-repo, ~12 slides / ~15 min)

1. Title — Predictable Trading UIs for Front Office with LLMs
2. The temptation — "just let Claude build the RFQ desk"
3. Three things you cannot validate from raw LLM output: **numbers, state, UI**
4. Demo intro — what to watch for
5. **[switch to the running app]**
6. What you just saw — the three blocks, recapped
7. **xstate** — legal transitions only (RFQ lifecycle diagram)
8. **json-render** — whitelisted, schema-validated UI catalog
9. **Deterministic pricer** — the LLM never does math
10. Generalising the pattern — credit, rates, any desk; swap the pricer
11. "LLM as orchestrator, not author" — the architecture in one slide
12. Takeaways + repo link

The deck lives in `slides/` in the same repo and can deep-link to / embed the running app.

## Out of scope (state explicitly on a slide)

- Real LLM/network calls (scripted for reproducibility on stage; seam shown for the real call).
- More than one asset class in code.
- Order routing / execution / persistence / auth.
- Production styling and accessibility polish beyond what reads well on a projector.

## Success criteria

- The side-by-side runs locally with zero network, reproducibly, from one command.
- Each of the three failure scenarios visibly passes on the left and is blocked on the right,
  with a human-readable reason.
- The pricer and gate rejections are covered by passing unit tests.
- The deck runs in-browser from the same repo and closes on "orchestrator, not author."
