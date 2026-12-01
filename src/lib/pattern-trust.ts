import type { GroupRegistry } from "@/lib/app-engine/engine";
import type { StudioNode } from "@/lib/evaluator/state/graphStore";

// Formula Pattern, Field Formula and Expression compile through a restricted
// expression parser that structurally cannot reach globalThis, fetch, or the
// DOM. Code is genuine arbitrary JavaScript, isolated in a Web Worker. Either
// way, the site must never auto-execute any of them for a public, anonymous
// upload — the app's own model requires an explicit local "Trust and run"
// before running untrusted content, and a community gallery has no equivalent
// trust relationship by default.
//
// Keep in step with TRUST_GATED_NODE_TYPES in the app's
// src/state/patterns/patternTrust.ts. CustomFormula is Formula Pattern's
// pre-1.0 name, kept for uploads saved before the rename.
const UNTRUSTED_NODE_TYPES = new Set(["FormulaPattern", "FieldFormula", "Expression", "Code", "CustomFormula"]);

function nodeTypesOf(nodes: StudioNode[]): Iterable<string> {
  return nodes.map((node) => node.data?.nodeType ?? "");
}

/** Whether this pattern (including any nested group subgraphs) contains a
 *  node type that runs user-authored code/expressions. If true, the preview
 *  must not run it trusted until the visitor has explicitly opted in for this
 *  specific pattern. Synchronous and engine-free, so the gallery can ask
 *  before the engine has loaded. */
export function patternNeedsTrust(nodes: StudioNode[], groups: GroupRegistry = {}): boolean {
  for (const type of nodeTypesOf(nodes)) {
    if (UNTRUSTED_NODE_TYPES.has(type)) return true;
  }
  for (const group of Object.values(groups)) {
    for (const type of nodeTypesOf(group.nodes)) {
      if (UNTRUSTED_NODE_TYPES.has(type)) return true;
    }
  }
  return false;
}
