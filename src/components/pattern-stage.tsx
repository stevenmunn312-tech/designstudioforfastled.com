"use client";

import { Lock, Pause, Play } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Pattern } from "@/lib/patterns";
import { tagKeys } from "@/lib/pattern-tags";
import { patternNeedsTrust } from "@/lib/evaluator/evaluateSharedPattern";
import { loadEngine } from "@/lib/app-engine/pattern-runner";
import { useAudioDock } from "@/lib/audio-dock";
import { usePatternGraph, type LoadedGraph } from "@/lib/use-pattern-graph";
import { LivePatternCanvas } from "./live-pattern-canvas";
import { PatternStageDeck } from "./pattern-stage-deck";

/** The graph whose content the app's engine judged audio-reactive, checking
 *  nested groups too — independent of the "Audio Reactive" tag, which an
 *  uploader can simply forget to add (the tag alone used to gate the mic
 *  control, hiding it for genuinely audio-reactive but untagged patterns). The
 *  preview loads the engine anyway, so asking it costs nothing extra. */
function useAudioReactiveGraph(graph: LoadedGraph | null): LoadedGraph | null {
  const [reactive, setReactive] = useState<LoadedGraph | null>(null);
  useEffect(() => {
    if (!graph) return;
    let live = true;
    void loadEngine().then((engine) => {
      const judged = engine.isAudioReactiveSubgraph(graph.nodes)
        || Object.values(graph.groups).some((group) => engine.isAudioReactiveSubgraph(group.nodes));
      if (live && judged) setReactive(graph);
    });
    return () => {
      live = false;
    };
  }, [graph]);
  return reactive;
}

/** Viewport top of the stage when a step arrow was clicked, waiting for the
 *  next pattern's stage to mount. Module scope because the detail page — and
 *  this component with it — is replaced on every step. */
let pendingStageTop: number | null = null;

/**
 * Hold the matrix at the same place on screen across a step. The step links
 * do not scroll, but the heading above the stage is a different height for
 * each pattern (a two- or three-line description), so without this the stage
 * would still jump by a line or two.
 */
function keepStageInPlace(stage: HTMLElement | null) {
  if (!stage || pendingStageTop === null) return;
  // Instant, not the page's smooth scroll-behavior: the correction lands
  // before the new frame paints, so the matrix never visibly moves.
  window.scrollBy({ top: stage.getBoundingClientRect().top - pendingStageTop, behavior: "instant" });
  pendingStageTop = null;
}

/**
 * The pattern detail page laid out like the app's Stage mode: the output
 * matrix on the left, the analysis deck on the right. The graph fetch lives
 * here rather than in the canvas because both columns need what it says — the
 * matrix renders it, and the deck offers the mic only when the graph actually
 * consumes the analysis bus.
 */
export function PatternStage({
  pattern,
  previousStep,
  nextStep,
  stepNote,
  rail,
}: {
  pattern: Pattern;
  previousStep: ReactNode;
  nextStep: ReactNode;
  stepNote?: ReactNode;
  rail?: ReactNode;
}) {
  const stageRef = useRef<HTMLElement>(null);
  const { graph, source } = usePatternGraph(pattern.previewUrl);

  useLayoutEffect(() => keepStageInPlace(stageRef.current), [pattern.id]);
  const [running, setRunning] = useState(true);
  // Trust is per pattern file, so stepping to the next pattern asks again.
  // Built-ins ship with the app, which runs their code without asking.
  const [trustedUrl, setTrustedUrl] = useState<string | null>(null);
  const trusted = pattern.builtIn === true || (trustedUrl !== null && trustedUrl === pattern.previewUrl);
  const dock = useAudioDock();
  const overrideRef = dock?.overrideRef;

  const needsTrust = graph ? patternNeedsTrust(graph.nodes, graph.groups) : false;
  const reactiveGraph = useAudioReactiveGraph(graph);
  const audioReactive = tagKeys(pattern.tags).includes("audio-reactive") || (graph !== null && reactiveGraph === graph);
  const waitingForAudio = audioReactive && graph !== null && !dock?.analysisLive;

  return (
    <section
      className="pattern-stage"
      ref={stageRef}
      onClickCapture={(event) => {
        if (!(event.target as Element).closest(".pattern-step")) return;
        // At the very top the visitor is reading the title, so leave the page
        // at the top rather than pushing the next title out of view.
        pendingStageTop = window.scrollY > 0 ? stageRef.current?.getBoundingClientRect().top ?? null : null;
      }}
    >
      <div className="stage-matrix">
        <div className="stage-matrix-head">
          <span className="stage-kicker">Output matrix</span>
          <strong>{source}</strong>
        </div>
        <div className="stage-matrix-frame">
          {previousStep}
          <div className="stage-screen">
            <LivePatternCanvas
              nodes={graph?.nodes ?? []}
              edges={graph?.edges ?? []}
              groups={graph?.groups ?? {}}
              trusted={trusted}
              running={running}
              audioOverride={overrideRef}
            />
            <div className="preview-scanline" aria-hidden="true" />
            {needsTrust && !trusted && (
              <div className="preview-trust-gate">
                <Lock size={16} aria-hidden="true" />
                <p>This pattern includes custom code. Trust it to run that part live.</p>
                <button type="button" className="button button-quiet" onClick={() => setTrustedUrl(pattern.previewUrl ?? null)}>
                  Trust and run
                </button>
              </div>
            )}
            {graph && (
              <button
                className="preview-transport"
                type="button"
                onClick={() => setRunning((value) => !value)}
                aria-label={running ? "Pause animated preview" : "Play animated preview"}
              >
                {running ? <Pause size={14} /> : <Play size={14} />}
                {running ? "Pause" : "Play"}
              </button>
            )}
          </div>
          {nextStep}
        </div>
        <div className="stage-matrix-readout">
          <span>{graph ? `${graph.nodes.length} nodes · ${graph.edges.length} patches` : "—"}</span>
          {waitingForAudio && <span>Audio-reactive — play a track or turn on the mic</span>}
          {stepNote}
        </div>
      </div>

      <PatternStageDeck audioReactive={audioReactive}>
        {rail}
      </PatternStageDeck>
    </section>
  );
}
