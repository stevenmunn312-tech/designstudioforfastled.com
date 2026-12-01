// Types for rating.js, the app's Studio Score bundled by
// scripts/app-sync/sync.mjs. Declared by hand because esbuild emits no types;
// keep in step with scripts/app-sync/rating-entry.ts.
import type { Frame, GroupRegistry } from "./engine";
import type { StudioEdge, StudioNode } from "@/lib/evaluator/state/graphStore";

export type PatternIntent = "ambient" | "showpiece" | "accent" | "audio-reactive" | "static-utility";
export type PatternVerdict = "exceptional" | "strong" | "promising" | "needs-work" | "fundamentally-weak";
export type PatternFormTag = "string" | "matrix" | "ring";

export interface CriterionScore {
  id: string;
  label: string;
  /** 0–1. */
  score: number;
  detail: string;
  weight: number;
}

export interface PatternScore {
  /** 0–100. */
  overall: number;
  criteria: CriterionScore[];
  audioReactive: boolean;
  intent: PatternIntent;
  inferredIntent: PatternIntent;
  verdict: PatternVerdict;
  verdictLabel: string;
  summary: string;
  strengths: string[];
  improvements: string[];
}

/** The part of the app's SavedPattern the judgement reads. */
export interface RatedPattern {
  id: string;
  name: string;
  subgraph: { nodes: StudioNode[]; edges: StudioEdge[] };
  /** The displays it is judged on; untagged patterns are judged on a matrix. */
  bestOn?: PatternFormTag[];
}

export function assessPattern(
  saved: RatedPattern,
  groups: GroupRegistry,
  trusted: boolean,
  intent?: PatternIntent,
  signal?: AbortSignal,
): Promise<{ score: PatternScore; judgedOn: PatternFormTag[]; frames: Frame[] }>;

export function patternNeedsTrust(
  subgraph: { nodes: StudioNode[]; edges: StudioEdge[] },
  groups?: GroupRegistry,
): boolean;
