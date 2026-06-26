import type { JSX } from "react";
import type { UiSpec, CatalogType } from "../catalog/catalog";
import { Header, Kpi, KpiRow, Positions, PnLChart } from "../components/primitives";
import { OrderTicket } from "../components/OrderTicket";

// Renders a *validated* spec by walking its element tree. Only catalog types
// can produce DOM — the same set validateSpec() enforces. Props are already
// schema-checked, so rendering is total and predictable.

function node(id: string, spec: UiSpec): JSX.Element | null {
  const el = spec.elements[id];
  if (!el) return null;
  const kids = el.children.map((cid) => node(cid, spec));
  const p = el.props as Record<string, never>;

  switch (el.type as CatalogType) {
    case "Stack":
      return (
        <div className="l-stack" style={{ gap: (el.props.gap as number) ?? 16 }} key={id}>
          {kids}
        </div>
      );
    case "Split":
      return (
        <div className="l-split" style={{ gridTemplateColumns: (el.props.ratio as string) ?? "1fr 1fr" }} key={id}>
          {kids}
        </div>
      );
    case "Header":
      return <Header key={id} title={p.title} subtitle={el.props.subtitle as string | undefined} />;
    case "KpiRow":
      return <KpiRow key={id}>{kids}</KpiRow>;
    case "Kpi":
      return <Kpi key={id} source={p.source} />;
    case "Positions":
      return <Positions key={id} source={p.source} title={el.props.title as string | undefined} />;
    case "PnLChart":
      return <PnLChart key={id} source={p.source} title={el.props.title as string | undefined} />;
    case "OrderTicket":
      return <OrderTicket key={id} pair={p.pair} />;
    default:
      return null;
  }
}

export function Renderer({ spec }: { spec: UiSpec }) {
  return <div className="rendered">{node(spec.root, spec)}</div>;
}
