// Writes the app's Node Reference out as the site's /nodes catalogue.
//
// Bundled and run by sync.mjs with `@app` aliased to the app's `src/`. Reads the
// same sources the app's Help › Node Reference reads — NODE_LIBRARY, the
// hand-written entries in `HelpModal/reference/`, the property metadata and the
// bundled parts catalogue — and resolves every article to plain text, so the
// site renders it without the app's modules.
//
// The formatting helpers below mirror the private ones in the app's
// `HelpModal/NodeReference.tsx`. Keep them in step when that file changes how a
// property, port or default reads.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { NodeDefinition, NodePort } from "@app/types";
import {
  CATEGORIES,
  CATEGORY_COLOR,
  HARDWARE_CATEGORY,
  NODE_DESCRIPTIONS,
  NODE_LIBRARY,
  PROPERTY_DESCRIPTIONS_OVERRIDES,
  categoryNodes,
  isInternalProperty,
  portColor,
  propertyDescription,
  propertyGroupsFor,
  propertyLabel,
  propertyMeta,
  selectOptionLabel,
} from "@app/state/nodeLibrary";
import { exposableInputsFor } from "@app/state/propertyInputs";
import { nodeReferenceEntry } from "@app/components/HelpModal/reference";
import { PORT_DESCRIPTIONS } from "@app/components/HelpModal/portCopy";
import { accessoryHelpEntries, partHelpEntries, type PartHelpEntry } from "@app/components/HelpModal/partHelp";
import { nodeReferenceSlug } from "@app/utils/nodeReferenceAssets";

const [outPath, appRoot] = process.argv.slice(2);
if (!outPath || !appRoot) throw new Error("usage: dump-node-reference <out.json> <app-root>");

const CATEGORY_ORDER = ["input", "audio", "signal", "math", "color", "pattern", "field", "composite", "show", "output", "hardware", "note"];
const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  [...CATEGORIES, HARDWARE_CATEGORY].map((category) => [category.id, category.label]),
);

// ── Mirrors NodeReference.tsx ────────────────────────────────────────────────
const HIDDEN_PROPERTIES = new Set(["form"]);
const BODY_PROPERTY_DEFAULTS: Record<string, unknown> = {
  patternWeights: 1,
  patternEnergy: "any band",
  patternEntry: "restart",
  sequence: "None",
};
const PROPERTY_LABELS: Record<string, string> = {
  bpm: "BPM", colorOrder: "Color Order", cx: "Centre X", cy: "Centre Y", dataPin: "Data Pin",
  i2sBclk: "I2S BCLK", i2sDout: "I2S DOUT", i2sLrc: "I2S LRC", i2sSck: "I2S SCK", i2sSd: "I2S SD",
  i2sWs: "I2S WS", i2sMclk: "I2S MCLK", i2sLrclk: "I2S LRCLK", pinA: "Pin A", pinB: "Pin B",
  pinSW: "Pin SW", psramMode: "PSRAM Type", psramPolicy: "PSRAM Policy", sdaPin: "SDA Pin",
  sclPin: "SCL Pin", serialRoute: "Serial Connection", i2cSpeed: "I2C Speed", profileId: "Board",
  x1: "Start X", x2: "End X", y1: "Start Y", y2: "End Y",
};

function humanizeText(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\bI2s\b/g, "I2S")
    .replace(/\bSd\b/g, "SD")
    .replace(/\bCs\b/g, "CS")
    .replace(/\bBpm\b/g, "BPM")
    .replace(/\bRgb\b/g, "RGB")
    .replace(/\bFft\b/g, "FFT");
}

function capitalise(value: string): string {
  return value.split(" ").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

function displayPropertyLabel(nodeType: string, key: string): string {
  const label = propertyLabel(nodeType, key);
  if (label !== key) return capitalise(label);
  return PROPERTY_LABELS[key] ?? capitalise(humanizeText(key));
}

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(3).replace(/\.?0+$/, "");
}

function formatPropertyValue(value: unknown): string {
  if (typeof value === "boolean") return value ? "On" : "Off";
  if (typeof value === "number") return formatNumber(value);
  if (typeof value === "string") {
    const lines = value.split("\n");
    if (lines.length > 1) return `${lines.length} lines`;
    return value === "" ? "Empty" : value;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return "None yet";
    if (value.length <= 4) return value.map((item) => String(item)).join(", ");
    return `${value.length} entries`;
  }
  if (value && typeof value === "object") return "Set in the node body";
  return "None";
}

function propertyEntries(node: NodeDefinition): Array<[string, unknown]> {
  const defaults: Record<string, unknown> = { ...(node.defaultProperties ?? {}) };
  if (node.type === "PatternCollection" && defaults.patternSections && typeof defaults.patternSections === "object"
    && !Array.isArray(defaults.patternSections) && Object.keys(defaults.patternSections).length === 0) {
    defaults.patternSections = "any section";
  }
  for (const key of Object.keys(PROPERTY_DESCRIPTIONS_OVERRIDES[node.type] ?? {})) {
    if (!(key in defaults) && key in BODY_PROPERTY_DEFAULTS) defaults[key] = BODY_PROPERTY_DEFAULTS[key];
  }
  return Object.entries(defaults).filter(([key]) => !HIDDEN_PROPERTIES.has(key) && !isInternalProperty(key));
}

function groupedPropertyEntries(node: NodeDefinition): Array<{ label: string; entries: Array<[string, unknown]> }> {
  const entries = propertyEntries(node);
  const valueByKey = new Map(entries);
  const groups = propertyGroupsFor(node.type);
  if (groups && groups.length > 0) {
    const grouped = new Set(groups.flatMap((group) => group.keys));
    const remaining = entries.filter(([key]) => !grouped.has(key));
    return [
      ...groups
        .map((group) => ({
          label: group.label,
          entries: group.keys
            .map((key) => [key, valueByKey.get(key)] as [string, unknown])
            .filter((entry) => valueByKey.has(entry[0])),
        }))
        .filter((group) => group.entries.length > 0),
      ...(remaining.length ? [{ label: "Settings", entries: remaining }] : []),
    ];
  }
  return entries.length > 0 ? [{ label: "Settings", entries }] : [];
}

function nodeDataType(node: NodeDefinition): string {
  return node.outputs[0]?.dataType ?? node.inputs[0]?.dataType ?? "control";
}

function nodeCode(node: NodeDefinition): string {
  return node.type
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .split(/[^a-z0-9]+/i)
    .filter(Boolean)
    .map((part) => part.slice(0, 3).toUpperCase())
    .join("-");
}

function describePort(dataType: string, direction: "input" | "output"): string {
  const value = PORT_DESCRIPTIONS[dataType] ?? `a ${humanizeText(dataType)} value`;
  return direction === "input" ? `Accepts ${value}.` : `Provides ${value}.`;
}

function describeProperty(node: NodeDefinition, key: string): string {
  const meta = propertyMeta(node.type, key);
  const name = displayPropertyLabel(node.type, key);
  if (meta?.control === "slider") return `${name}, from ${formatNumber(meta.min)} to ${formatNumber(meta.max)}.`;
  if (meta?.control === "select") return `${name}: ${meta.options.map((option) => selectOptionLabel(node.type, key, option)).join(", ")}.`;
  return `${name}.`;
}

// ── Site shape ───────────────────────────────────────────────────────────────
type Port = { id: string; label: string; dataType: string; color: string; description: string };
type Part = Omit<PartHelpEntry, "partId">;

function port(p: NodePort, description: string): Port {
  return { id: p.id, label: p.label, dataType: p.dataType, color: portColor(p.dataType), description };
}

function part(entry: PartHelpEntry): Part {
  const { label, manufacturer, summary, wiringNote, logicVoltage, limits } = entry;
  return { label, manufacturer, summary, wiringNote, logicVoltage, limits };
}

function article(node: NodeDefinition) {
  const entry = nodeReferenceEntry(node);
  const example = entry.example;
  const properties = propertyEntries(node);
  const optionalInputs = exposableInputsFor(node.type);
  const mainInputs = node.inputs.filter((p) => !optionalInputs.some((optional) => optional.id === p.id));
  const workflow = example.previewMode === "workflow";
  const counts = [
    `${mainInputs.length} ${mainInputs.length === 1 ? "input" : "inputs"}`,
    ...(optionalInputs.length ? [`${optionalInputs.length} optional`] : []),
    `${node.outputs.length} ${node.outputs.length === 1 ? "output" : "outputs"}`,
    `${properties.length} ${properties.length === 1 ? "property" : "properties"}`,
  ];
  const written = entry.inputs;
  const named = optionalInputs.filter((p) => !written?.[p.id]);
  const lead = [
    "Expose input… on the node shows these sockets.",
    ...(named.some((p) => p.kind === "property") ? ["A property socket replaces the property of the same name while wired, so another node can drive it live."] : []),
    ...(named.some((p) => p.kind === "action") ? ["An action socket acts on each press: wire a button, a remote key or a beat."] : []),
  ].join(" ");
  const parts = partHelpEntries(node.type).map(part);
  const accessories = accessoryHelpEntries(node.type);

  return {
    type: node.type,
    slug: nodeReferenceSlug(node.type),
    label: node.label,
    category: node.category,
    subcategory: node.subcategory ?? null,
    description: NODE_DESCRIPTIONS[node.type] ?? node.label,
    code: nodeCode(node),
    dataType: nodeDataType(node),
    counts: counts.join(" · "),
    overview: entry.overview,
    steps: entry.steps ?? null,
    parts: parts.length ? parts : null,
    accessories: accessories && accessories.parts.length
      ? { heading: accessories.heading, parts: accessories.parts.map(part) }
      : null,
    inputs: mainInputs.map((p) => port(p, entry.inputs?.[p.id] ?? describePort(p.dataType, "input"))),
    inputsEmpty: optionalInputs.length ? "None until you expose one below." : "None — this node starts a signal chain.",
    outputs: node.outputs.map((p) => port(p, entry.outputs?.[p.id] ?? describePort(p.dataType, "output"))),
    optional: optionalInputs.length
      ? {
          lead,
          named: named.map((p) => ({ label: p.label, color: portColor(p.dataType) })),
          described: optionalInputs.filter((p) => written?.[p.id]).map((p) => port(p, written![p.id])),
        }
      : null,
    propertyGroups: groupedPropertyEntries(node).map((group) => ({
      label: group.label,
      items: group.entries.map(([key, value]) => ({
        label: displayPropertyLabel(node.type, key),
        default: formatPropertyValue(value),
        description: propertyDescription(node.type, key) ?? describeProperty(node, key),
      })),
    })),
    propertyNote: entry.propertyNote ?? null,
    example: {
      title: example.title,
      path: example.path,
      explanation: example.explanation,
      previewDescription: example.previewDescription,
      workflow,
      outcome: workflow
        ? entry.outcome ?? "Its result shows on the bench, in the Build Diagram or in the upload, rather than in the LED preview."
        : null,
    },
  };
}

const categories = CATEGORY_ORDER.map((id) => {
  // The Hardware bank sits outside the sidebar, so categoryNodes leaves it in library order.
  const nodes = categoryNodes(id);
  return { id, label: CATEGORY_LABELS[id] ?? capitalise(humanizeText(id)), color: CATEGORY_COLOR[id] ?? "#9aa0a6", nodes };
});

const listed = new Set(categories.flatMap((category) => category.nodes.map((node) => node.type)));
const missing = NODE_LIBRARY.filter((node) => !listed.has(node.type)).map((node) => `${node.type} (${node.category})`);
if (missing.length) throw new Error(`Node Reference categories miss: ${missing.join(", ")}`);

const appVersion = JSON.parse(readFileSync(join(appRoot, "package.json"), "utf8")).version as string;

const catalogue = {
  appVersion,
  categories: categories.map(({ id, label, color, nodes }) => ({ id, label, color, types: nodes.map((node) => node.type) })),
  nodes: categories.flatMap((category) => category.nodes.map(article)),
};

writeFileSync(outPath, `${JSON.stringify(catalogue, null, 2)}\n`);
console.log(`Node Reference → ${outPath} (${catalogue.nodes.length} nodes, app ${appVersion})`);
