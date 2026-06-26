import { useMachine } from "@xstate/react";
import { ticketMachine } from "../machine/ticketMachine";
import { inspect } from "../machine/inspector";
import { StateChart } from "./StateChart";
import { quoteFx } from "../data/desk";

const MID: Record<string, number> = { "EUR/USD": 1.0875 };

export function OrderTicket({ pair }: { pair: string }) {
  // The live actor feeds the local inspector stream AND the Stately pop-out.
  const [state, send] = useMachine(ticketMachine, { inspect });
  const { side, qty, rate } = state.context;
  const status = state.value as string;

  const onQuote = () => {
    send({ type: "QUOTE" });
    const mid = MID[pair] ?? 1.0;
    const r = quoteFx(mid, 2, side === "BUY" ? "BUY" : "SELL");
    // Simulated pricing round-trip; the rate comes from the pricer, not the LLM.
    setTimeout(() => send({ type: "QUOTED", rate: r }), 450);
  };

  const stateTone =
    status === "Filled" ? "pos" : status === "Quoted" ? "accent" : "muted";

  return (
    <div className="c-card ticket">
      <div className="ticket-head">
        <span className="ticket-pair mono">{pair}</span>
        <span className={`ticket-state ${stateTone}`}>{status}</span>
      </div>

      <div className="ticket-sides">
        <button
          className={`seg ${side === "BUY" ? "active buy" : ""}`}
          disabled={status === "Quoting" || status === "Filled"}
          onClick={() => send({ type: "SET_SIDE", side: "BUY" })}
        >
          BUY
        </button>
        <button
          className={`seg ${side === "SELL" ? "active sell" : ""}`}
          disabled={status === "Quoting" || status === "Filled"}
          onClick={() => send({ type: "SET_SIDE", side: "SELL" })}
        >
          SELL
        </button>
      </div>

      <label className="ticket-qty">
        <span>Quantity (EUR)</span>
        <input className="mono" value={qty.toLocaleString()} readOnly />
      </label>

      <div className="ticket-rate">
        <span>Rate</span>
        <b className="mono">{rate ? rate.toFixed(4) : status === "Quoting" ? "…" : "—"}</b>
      </div>

      <div className="ticket-actions">
        {/* Each button only appears when the machine allows that event.
            "Fill" is structurally impossible before a quote exists. */}
        {(status === "Idle" || status === "Quoted") && (
          <button className="btn ghost" onClick={onQuote}>
            {status === "Quoted" ? "Re-quote" : "Get quote"}
          </button>
        )}
        {status === "Quoting" && (
          <button className="btn ghost" disabled>
            Quoting…
          </button>
        )}
        {status === "Quoted" && (
          <button className={`btn ${side === "BUY" ? "buy" : "sell"}`} onClick={() => send({ type: "FILL" })}>
            {side} {(qty / 1_000_000).toFixed(0)}mm @ {rate?.toFixed(4)}
          </button>
        )}
        {status === "Filled" && (
          <button className="btn ok" onClick={() => send({ type: "RESET" })}>
            ✓ Filled — new ticket
          </button>
        )}
      </div>

      <StateChart current={status} />
    </div>
  );
}
