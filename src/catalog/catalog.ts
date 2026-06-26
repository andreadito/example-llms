import { z } from "zod";

// ── The json-render catalog ────────────────────────────────────────────────
// This is the ONLY vocabulary the LLM is allowed to use to compose a UI.
// Each component has a zod prop-schema; anything off-catalog or mistyped is
// rejected before it can render. The LLM emits structure + data bindings —
// never raw markup, never raw numbers.

export const componentSchemas = {
  Stack: z.object({ gap: z.number().optional() }),
  Split: z.object({ ratio: z.string().optional() }),
  Header: z.object({ title: z.string(), subtitle: z.string().optional() }),
  KpiRow: z.object({}),
  Kpi: z.object({ source: z.string() }),
  Positions: z.object({ source: z.string(), title: z.string().optional() }),
  PnLChart: z.object({ source: z.string(), title: z.string().optional() }),
  OrderTicket: z.object({ pair: z.string() }),
} as const;

export type CatalogType = keyof typeof componentSchemas;

export interface SpecNode {
  type: string;
  props: Record<string, unknown>;
  children: string[];
}
export interface UiSpec {
  root: string;
  elements: Record<string, SpecNode>;
}

export interface ValidationIssue {
  id: string;
  message: string;
}

export function validateSpec(
  spec: UiSpec,
): { ok: true } | { ok: false; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  if (!spec.elements[spec.root]) {
    issues.push({ id: spec.root, message: `root '${spec.root}' missing from elements` });
  }
  for (const [id, node] of Object.entries(spec.elements)) {
    const schema = componentSchemas[node.type as CatalogType];
    if (!schema) {
      issues.push({ id, message: `unknown component <${node.type}>` });
      continue;
    }
    const r = schema.safeParse(node.props);
    if (!r.success) {
      issues.push({ id, message: `<${node.type}>: ${r.error.issues.map((i) => i.message).join(", ")}` });
    }
  }
  return issues.length ? { ok: false, issues } : { ok: true };
}
