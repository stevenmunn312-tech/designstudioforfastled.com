// The moderator Studio Score: the app's own pattern judgement (rating.js),
// run on a published community pattern.
//
// The site computes this itself from the live graph rather than trusting a
// score the uploader's app sent along. rating.js carries most of the app's
// graph validation, so it loads only when a moderator asks for a score.
import type * as Rating from "./rating";
import type { LoadedSharedGraph } from "@/lib/shared-pattern";

let ratingPromise: Promise<typeof Rating> | null = null;

function loadRating(): Promise<typeof Rating> {
  ratingPromise ??= import("./rating.js") as Promise<typeof Rating>;
  return ratingPromise;
}

export type StudioScoreResult =
  | { scored: true; score: Rating.PatternScore }
  | { scored: false; reason: string };

/**
 * Score one shared pattern the way the app's Pattern Insights does.
 *
 * Formula Pattern, Field Formula, Expression and Code nodes never run here:
 * the moderator bench has no per-pattern trust step. A pattern that relies on
 * them is not scored rather than judged on blank output, as the app does when
 * its own user declines to trust a pattern.
 */
export async function computeStudioScore(
  graph: LoadedSharedGraph,
  name: string,
  signal?: AbortSignal,
): Promise<StudioScoreResult> {
  const rating = await loadRating();
  const subgraph = { nodes: graph.nodes, edges: graph.edges } as Rating.RatedPattern["subgraph"];
  const groups = graph.groups as Parameters<typeof rating.assessPattern>[1];
  if (rating.patternNeedsTrust(subgraph, groups)) {
    return { scored: false, reason: "It runs Formula or Code nodes, which the site never runs for a community upload." };
  }
  const { score } = await rating.assessPattern({ id: "studio-score", name, subgraph }, groups, false, undefined, signal);
  return { scored: true, score };
}
