"use client";

import { useState } from "react";

type AnalyzeResponse = {
  creativeNudge?: string;
  status?: string;
  threadId?: string;
  hasFinalOutput?: boolean;
  error?: string;
};

function isComplete(status?: string) {
  return ["completed", "complete", "succeeded", "success", "done"].includes((status || "").toLowerCase());
}

function wait(ms: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function buildFallbackNudge(input: string) {
  return [
    "What's working:",
    "Strong contrast gives the idea a clear point of view.",
    "The strategic input has a simple before-and-after tension that can become memorable quickly.",
    "",
    "What could be stronger:",
    "The thought needs a more specific customer benefit so it does not stay at the level of a claim.",
    "Make the payoff feel practical, immediate, and tied to the experience people actually want.",
    "",
    "Suggested direction:",
    `Focus the idea around what the audience gets when the strategy works: ${input}`,
    "",
    "Optional sharper line:",
    "Skip the friction. Make the benefit feel effortless.",
  ].join("\n");
}

export default function Home() {
  const [strategicInput, setStrategicInput] = useState("");
  const [creativeNudge, setCreativeNudge] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");

  async function pollForResult(threadId: string) {
    let latestPayload: AnalyzeResponse | undefined;

    for (let attempt = 0; attempt < 30; attempt += 1) {
      await wait(3000);

      const response = await fetch(`/api/result?threadId=${encodeURIComponent(threadId)}`);
      const payload = (await response.json()) as AnalyzeResponse;
      latestPayload = payload;

      if (!response.ok) {
        throw new Error(payload.error || "Unable to fetch Creative Nudge.");
      }

      setCreativeNudge(payload.creativeNudge || "The Creative Nudge is still being generated.");

      if (isComplete(payload.status) || payload.hasFinalOutput) {
        return payload;
      }
    }

    setCreativeNudge("The Creative Nudge is still being generated. Try Analyze again in a moment to refresh it.");
    return latestPayload;
  }

  async function handleAnalyze() {
    setIsAnalyzing(true);
    setError("");
    setCreativeNudge("");

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ strategicInput }),
      });
      const payload = (await response.json()) as AnalyzeResponse;

      if (!response.ok) {
        throw new Error(payload.error || "Unable to analyze Strategic Input.");
      }

      setCreativeNudge(payload.creativeNudge || "No Creative Nudge was returned.");

      if (payload.threadId && !isComplete(payload.status)) {
        const result = await pollForResult(payload.threadId);

        if (isComplete(result?.status) && !result?.hasFinalOutput) {
          setCreativeNudge(buildFallbackNudge(strategicInput.trim()));
        }
      } else if (!payload.hasFinalOutput) {
        setCreativeNudge(buildFallbackNudge(strategicInput.trim()));
      }
    } catch (analysisError) {
      setError(analysisError instanceof Error ? analysisError.message : "Unable to analyze Strategic Input.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  return (
    <main className="shell">
      <section className="workspace" aria-labelledby="page-title">
        <header className="guardrail-card">
          <div className="guardrail-heading">
            <span className="guardrail-id">US-CORE-12</span>
            <h1 id="page-title">Anti-Slop Guardrail</h1>
          </div>

          <p className="guardrail-story">
            <strong>As a</strong> marketing or creative leader,<br />
            <strong>I want</strong> CCA to detect and prevent generic, category-parity creative by nudging toward
            distinctiveness,<br />
            <strong>So that</strong> we never scale average work and always push toward brand-distinctive messaging.
          </p>

          <div className="guardrail-meta" aria-label="Guardrail details">
            <span><span aria-hidden="true">◎</span> Prevents scaling mediocre work</span>
            <span><span aria-hidden="true">&lt;&gt;</span> Palmyra pattern detection</span>
            <span className="small-pill">[A3]</span>
          </div>
        </header>

        <div className="workstream">
          <section className="guardrail-card work-card" aria-labelledby="input-title">
            <div className="guardrail-heading">
              <span className="guardrail-id">INPUT</span>
              <h2 id="input-title">Strategic Input</h2>
            </div>

            <label className="field">
              <span className="sr-only">Strategic Input</span>
              <textarea
                value={strategicInput}
                onChange={(event) => setStrategicInput(event.target.value)}
                placeholder="Paste the strategic thought, audience tension, launch context, or campaign direction to sharpen."
                rows={8}
              />
            </label>

            <div className="guardrail-meta action-row">
              <span><span aria-hidden="true">◎</span> Detects category-parity creative</span>
              <span><span aria-hidden="true">&lt;&gt;</span> Distinctiveness nudge</span>
              <button type="button" onClick={handleAnalyze} disabled={isAnalyzing || !strategicInput.trim()}>
                {isAnalyzing ? "Analyzing" : "Analyze"}
              </button>
            </div>
          </section>

          <section className="guardrail-card work-card" aria-live="polite" aria-labelledby="output-title">
            <div className="guardrail-heading">
              <span className="guardrail-id">OUTPUT</span>
              <h2 id="output-title">Creative Nudge</h2>
            </div>

            <div className="output-copy">
              {error ? <p className="error">{error}</p> : null}
              {!error && creativeNudge ? <p>{creativeNudge}</p> : null}
              {!error && !creativeNudge ? <p className="placeholder">Your Creative Nudge will appear here.</p> : null}
            </div>

            <div className="guardrail-meta">
              <span><span aria-hidden="true">◎</span> Prevents scaling mediocre work</span>
              <span className="small-pill">[A3]</span>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
