"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";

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
  return new Promise((resolve) => { window.setTimeout(resolve, ms); });
}

export default function Home() {
  const [strategicInput, setStrategicInput] = useState("");
  const [creativeNudge, setCreativeNudge] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [isOpen, setIsOpen] = useState(false);

  async function pollForResult(threadId: string) {
    let latestPayload: AnalyzeResponse | undefined;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      await wait(3000);
      const response = await fetch(`/api/result?threadId=${encodeURIComponent(threadId)}`);
      const payload = (await response.json()) as AnalyzeResponse;
      latestPayload = payload;
      if (!response.ok) throw new Error(payload.error || "Unable to fetch response.");
      setCreativeNudge(payload.creativeNudge || "Still generating…");
      if (isComplete(payload.status) || payload.hasFinalOutput) return payload;
    }
    setCreativeNudge("Still generating. Try submitting again in a moment.");
    return latestPayload;
  }

  async function handleAnalyze() {
    setIsAnalyzing(true);
    setError("");
    setCreativeNudge("");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ strategicInput }),
      });
      const payload = (await response.json()) as AnalyzeResponse;
      if (!response.ok) throw new Error(payload.error || "Unable to analyze input.");
      setCreativeNudge(payload.creativeNudge || "No response returned.");
      if (payload.threadId && !isComplete(payload.status)) {
        await pollForResult(payload.threadId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to analyze input.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  const hasOutput = !isAnalyzing && !error && creativeNudge;

  return (
    <div className="shell" data-theme={theme}>

      <nav className="topnav" aria-label="Site navigation">
        <div className="topnav-inner">
          <div className="nav-brand">
            <div className="nav-logo-box" aria-hidden="true"><span>X</span></div>
            <span className="nav-brand-name"><em>X</em>finity Creative Companion</span>
          </div>
          <div className="nav-right">
            <label className="theme-toggle">
              <span className="toggle-text">{theme === "dark" ? "Dark" : "Light"}</span>
              <input
                type="checkbox"
                checked={theme === "dark"}
                onChange={(e) => setTheme(e.target.checked ? "dark" : "light")}
                aria-label="Toggle dark mode"
              />
              <span className="switch" aria-hidden="true" />
            </label>
          </div>
        </div>
      </nav>

      <main className="page-wrap">

        <section className="header-card header-card--hero" aria-labelledby="page-title">
          <h1 className="header-title--hero" id="page-title">Creative Collaborator Agent Ecosystem</h1>
          <p className="header-sub--hero">
            Riff on your vision and deliver on-brand, immersive, impactful and innovative creative output.
          </p>
        </section>

        <article className={`agent-card human-override-card${isOpen ? " agent-card--open" : ""}`} aria-label="Human Override">

          <button className="agent-card-header" onClick={() => setIsOpen(!isOpen)} aria-expanded={isOpen}>
            <div className="agent-card-header-left">
              <div className="agent-title-row">
                <div className="agent-number">US-CORE-11</div>
                <h2 className="card-title">Human Override</h2>
              </div>
              <p className="agent-intro human-override-copy">
                <strong>As a</strong> marketer or creative strategist,<br />
                <strong>I want</strong> every nudge to be suggestive (not prescriptive) so I can accept, reject, or ignore recommendations,<br />
                <strong>So that</strong> I maintain creative control and the agent never blocks my forward progress.
              </p>
              <div className="agent-divider" />
              <div className="agent-tags">
                <span className="agent-tag">◎ Critical for user adoption</span>
                <span className="agent-tag">□ UX/product design</span>
                <span className="agent-tag agent-tag--badge">A4</span>
                <span className="agent-tag agent-tag--badge">A5</span>
              </div>
            </div>
            <div className={`agent-chevron${isOpen ? " agent-chevron--open" : ""}`} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </button>

          {isOpen && (
            <div className="agent-expand">

              <div className="expand-section">
                <label className="field-label" htmlFor="ts-input">Input</label>
                <textarea
                  id="ts-input"
                  rows={4}
                  value={strategicInput}
                  onChange={(e) => setStrategicInput(e.target.value)}
                  placeholder="Enter your campaign idea, brief, tagline, or strategic direction to evaluate here…"
                />
                <button
                  className="submit-btn"
                  type="button"
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || !strategicInput.trim()}
                >
                  {isAnalyzing ? (
                    <>
                      <span className="spinner" aria-hidden="true" />
                      Analyzing
                      <span className="dots" aria-hidden="true">
                        <span /><span /><span />
                      </span>
                    </>
                  ) : "Submit"}
                </button>
              </div>

              <div className="expand-section expand-section--output" aria-live="polite">
                <div className="output-header">
                  <span className="field-label">Output</span>
                  <div className="output-state">
                    <span className={`state-dot${hasOutput ? " active" : ""}`} aria-hidden="true" />
                    <span>{isAnalyzing ? "Generating" : hasOutput ? "Ready" : "Waiting"}</span>
                  </div>
                </div>

                {isAnalyzing && (
                  <div className="loading-wrap" role="status">
                    <div className="loading-top">
                      <span className="spinner" aria-hidden="true" />
                      <span className="loading-msg">Generating your thought starter…</span>
                      <span className="dots" aria-hidden="true">
                        <span /><span /><span />
                      </span>
                    </div>
                    <div className="skels" aria-hidden="true">
                      <div className="skel" />
                      <div className="skel" />
                      <div className="skel" />
                      <div className="skel" />
                    </div>
                  </div>
                )}

                {!isAnalyzing && error && (
                  <p className="output-error" role="alert">{error}</p>
                )}

                {hasOutput && <div className="output-text output-markdown"><ReactMarkdown>{creativeNudge}</ReactMarkdown></div>}

                {!isAnalyzing && !error && !creativeNudge && (
                  <p className="output-placeholder">Your thought-starter response will appear here.</p>
                )}
              </div>

            </div>
          )}

        </article>

      </main>
    </div>
  );
}
