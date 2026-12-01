"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Gauge } from "lucide-react";
import { sharedPatternGraph } from "@/lib/shared-pattern";
import { computeStudioScore } from "@/lib/app-engine/studio-score";
import { createClient } from "@/lib/supabase/client";

export function ComputeStudioScoreButton({
  patternId,
  title,
  previewUrl,
  label = "Compute Studio Score",
}: {
  patternId: string;
  title: string;
  previewUrl?: string;
  label?: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<{ tone: "idle" | "busy" | "error" | "success"; message: string }>({
    tone: "idle",
    message: "",
  });

  const run = async () => {
    if (!previewUrl) {
      setStatus({ tone: "error", message: "No source file to score from." });
      return;
    }
    setStatus({ tone: "busy", message: "Fetching pattern…" });
    try {
      const response = await fetch(previewUrl);
      if (!response.ok) throw new Error("Could not fetch the pattern file");
      const graph = sharedPatternGraph(await response.json());
      if (!graph) throw new Error("That file did not parse as a shared pattern");

      setStatus({ tone: "busy", message: "Scoring…" });
      const result = await computeStudioScore(graph, title);
      if (!result.scored) throw new Error(`Not scored: ${result.reason}`);
      const { score } = result;

      setStatus({ tone: "busy", message: "Saving…" });
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("set_pattern_studio_score", {
        pattern_id: patternId,
        score: score.overall,
      });
      if (rpcError) throw new Error(rpcError.message);

      setStatus({ tone: "success", message: `Studio Score: ${score.overall} (${score.verdictLabel}).` });
      router.refresh();
    } catch (error) {
      setStatus({ tone: "error", message: error instanceof Error ? error.message : "Something went wrong." });
    }
  };

  return (
    <div className="backfill-row-action">
      <button type="button" className="button button-outline" onClick={() => void run()} disabled={status.tone === "busy"}>
        <Gauge size={14} aria-hidden="true" /> {status.tone === "busy" ? "Working…" : label}
      </button>
      {status.message && <span className={`backfill-status ${status.tone}`}>{status.message}</span>}
    </div>
  );
}
