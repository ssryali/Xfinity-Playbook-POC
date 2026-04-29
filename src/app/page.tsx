"use client";

import { useState } from "react";

type AnalyzeResponse = {
  creativeNudge?: string;
  error?: string;
};

export default function Home() {
  const [strategicInput, setStrategicInput] = useState("");
  const [creativeNudge, setCreativeNudge] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");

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
    } catch (analysisError) {
      setError(analysisError instanceof Error ? analysisError.message : "Unable to analyze Strategic Input.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  return (
    <main className="shell">
      <section className="workspace" aria-labelledby="page-title">
        <div className="intro">
          <h1 id="page-title">Nudge Strategizer</h1>
        </div>

        <div className="tool">
          <label className="field">
            <span>Strategic Input</span>
            <textarea
              value={strategicInput}
              onChange={(event) => setStrategicInput(event.target.value)}
              placeholder="Paste the strategic thought, audience tension, launch context, or campaign direction to sharpen."
              rows={10}
            />
          </label>

          <button type="button" onClick={handleAnalyze} disabled={isAnalyzing || !strategicInput.trim()}>
            {isAnalyzing ? "Analyzing..." : "Analyze"}
          </button>

          <section className="output" aria-live="polite" aria-label="Creative Nudge output">
            <h2>Creative Nudge</h2>
            {error ? <p className="error">{error}</p> : null}
            {!error && creativeNudge ? <p>{creativeNudge}</p> : null}
            {!error && !creativeNudge ? <p className="placeholder">Your Creative Nudge will appear here.</p> : null}
          </section>
        </div>
      </section>
    </main>
  );
}
