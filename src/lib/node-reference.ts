/**
 * The app's Node Reference: one article per node in the node library.
 *
 * node-reference.json and public/node-cards/ are generated from the app by
 * `node scripts/app-sync/sync.mjs` (see docs/devel/app-sync.md). Re-run the
 * sync rather than editing them, so the site's reference stays the one the
 * app's Help › Node Reference shows.
 */
import catalogue from "./node-reference.json";

export interface ReferencePort {
  id: string;
  label: string;
  dataType: string;
  color: string;
  description: string;
}

export interface ReferencePart {
  label: string;
  manufacturer?: string;
  summary?: string;
  wiringNote?: string;
  logicVoltage?: string;
  limits: string[];
}

export interface NodeArticle {
  type: string;
  slug: string;
  label: string;
  category: string;
  subcategory: string | null;
  description: string;
  code: string;
  dataType: string;
  counts: string;
  overview: string[];
  steps: string[] | null;
  parts: ReferencePart[] | null;
  accessories: { heading: string; parts: ReferencePart[] } | null;
  inputs: ReferencePort[];
  inputsEmpty: string;
  outputs: ReferencePort[];
  optional: {
    lead: string;
    named: { label: string; color: string }[];
    described: ReferencePort[];
  } | null;
  propertyGroups: { label: string; items: { label: string; default: string; description: string }[] }[];
  propertyNote: string | null;
  example: {
    title: string;
    path: string;
    explanation: string;
    previewDescription: string;
    workflow: boolean;
    outcome: string | null;
  };
}

export interface NodeCategory {
  id: string;
  label: string;
  color: string;
  types: string[];
}

export const nodeReferenceAppVersion: string = catalogue.appVersion;
export const nodeCategories: readonly NodeCategory[] = catalogue.categories;
export const nodeArticles: readonly NodeArticle[] = catalogue.nodes as NodeArticle[];

const bySlug = new Map(nodeArticles.map((node) => [node.slug, node]));
const byType = new Map(nodeArticles.map((node) => [node.type, node]));

export function findNode(slug: string): NodeArticle | undefined {
  return bySlug.get(slug);
}

export function nodesIn(category: NodeCategory): NodeArticle[] {
  return category.types.map((type) => byType.get(type)!);
}

export function nodeCategory(id: string): NodeCategory {
  return nodeCategories.find((category) => category.id === id)!;
}

export function nodeNeighbours(slug: string): { previous?: NodeArticle; next?: NodeArticle } {
  const index = nodeArticles.findIndex((node) => node.slug === slug);
  return { previous: nodeArticles[index - 1], next: nodeArticles[index + 1] };
}

export const nodeAssets = {
  card: (node: NodeArticle) => `/node-cards/${node.slug}.svg`,
  graph: (node: NodeArticle) => `/node-cards/graphs/${node.slug}.svg`,
  preview: (node: NodeArticle) => `/node-cards/previews/${node.slug}.svg`,
};
