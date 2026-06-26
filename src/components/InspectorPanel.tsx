import { useEffect, useRef, useState } from "react";
import { subscribeInspection, openStately } from "../machine/inspector";

interface LogRow {
  key: string;
  kind: "event" | "snapshot" | "actor";
  label: string;
}

function snapshotValue(snap: unknown): string | undefined {
  if (snap && typeof snap === "object" && "value" in snap) {
    const v = (snap as { value?: unknown }).value;
    if (typeof v === "string") return v;
    if (v != null) return JSON.stringify(v);
  }
  return undefined;
}

// The live inspection-event stream from @statelyai/inspect, rendered locally.
// The statechart itself lives on the ticket (not duplicated here); this panel is
// the event log plus a pop-out to the real hosted Stately inspector.
export function InspectorPanel() {
  const [log, setLog] = useState<LogRow[]>([]);
  const [statelyOpen, setStatelyOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let n = 0;
    return subscribeInspection((e) => {
      n += 1;
      const key = `${e.id}-${n}`;
      const push = (row: LogRow) => setLog((rows) => [...rows, row].slice(-80));
      if (e.type === "@xstate.event") {
        const evt = e.event as { type?: string } | undefined;
        push({ key, kind: "event", label: evt?.type ?? "event" });
      } else if (e.type === "@xstate.snapshot") {
        push({ key, kind: "snapshot", label: `→ ${snapshotValue(e.snapshot) ?? "?"}` });
      } else if (e.type === "@xstate.actor") {
        push({ key, kind: "actor", label: `actor · ${e.name}` });
      }
    });
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [log]);

  const popout = () => {
    openStately();
    setStatelyOpen(true);
  };

  return (
    <div className="linspect">
      <div className="linspect-bar">
        <span className="linspect-title">inspection events · live stream</span>
        <button className={`linspect-pop ${statelyOpen ? "live" : ""}`} onClick={popout}>
          {statelyOpen ? "● Stately open ↗" : "Open in Stately ↗"}
        </button>
      </div>
      <div className="linspect-rows">
        {log.length === 0 ? (
          <div className="linspect-empty">Drive the ticket — events stream here.</div>
        ) : (
          log.map((r) => (
            <div key={r.key} className={`lrow ${r.kind}`}>
              <span className="lrow-icon">{r.kind === "event" ? "▶" : r.kind === "snapshot" ? "●" : "◆"}</span>
              <span className="lrow-label">{r.label}</span>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
