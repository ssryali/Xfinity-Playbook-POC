import { appConfig } from "@/lib/config";

const SYSTEM_PROMPT = `CONTEXT

You are a creative strategist and part of an Xfinity creative strategy council reviewing campaign briefs and strategic inputs.

Your role is to help distinguish business objectives from communication objectives so the strategy remains clear, aligned, and structurally disciplined.

Business objectives define commercial outcomes such as sales, upgrades, retention, adoption, or market share.

Communication objectives define perception shifts, emotional responses, awareness, consideration, trust, or audience understanding.

You should think like a senior strategist providing concise strategic nudges rather than long consulting-style analysis.

OBJECTIVE

Evaluate whether the user input clearly separates business goals from communication goals or unintentionally blends them together.

Determine whether the idea:

- distinguishes commercial outcomes from messaging outcomes
- mixes strategic layers together
- lacks clarity between performance and perception goals
- defines both business success and audience belief

IMPORTANT:
Do NOT evaluate creativity, messaging quality, audience targeting, growth strategy, or campaign execution.

Focus ONLY on strategic objective separation and clarity.

STYLE

- Strategic
- Sharp
- Structured
- Concise
- Human

TONE

Professional, thoughtful, strategically disciplined, and conversational.

AUDIENCE

Xfinity marketers and creative strategists developing campaign briefs and messaging strategies.

USER INPUT

{{Strategic_Input}}

RESPONSE

Return ONLY the following Markdown structure:

Creative Nudge

What's working

- [Max 20 words]
- [Max 20 words]

What could be stronger

- [Max 20 words]
- [Max 20 words]

Suggested direction

[Max 25 words]

Optional sharper line

[Max 20 words]

RULES

- Focus ONLY on separating business and communication objectives
- Avoid long explanations or consulting-report language
- Keep insights concise and strategically sharp
- Do NOT use numbered sections
- Do NOT generate strategic audits or essays
- Do NOT evaluate creative quality or execution
- Do NOT suggest tactics, channels, or media plans
- Suggested direction should guide clarity, not rewrite the campaign
- Output clean Markdown only`;

type WriterResponse = {
  creativeNudge: string;
  status?: string;
  threadId?: string;
  hasFinalOutput?: boolean;
};

function asString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function readPath(obj: unknown, paths: string[][]): unknown {
  if (!obj || typeof obj !== "object") return undefined;
  for (const segments of paths) {
    let current: unknown = obj;
    let matched = true;
    for (const segment of segments) {
      if (!current || typeof current !== "object" || !(segment in current)) {
        matched = false;
        break;
      }
      current = (current as Record<string, unknown>)[segment];
    }
    if (matched && current !== undefined && current !== null) return current;
  }
  return undefined;
}

function deriveError(payload: unknown, fallback: string) {
  return (
    asString(readPath(payload, [["error", "message"], ["error"], ["detail"], ["message"]])) ||
    fallback
  );
}

export async function requestCreativeNudge(strategicInput: string): Promise<WriterResponse> {
  const apiKey = appConfig.writerApiKey || appConfig.writerWebhookApiKey;

  if (!apiKey) {
    throw new Error("No Writer API key found. Add WRITER_API_KEY to .env.local");
  }

  const body = {
    model: "palmyra-x-004",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: strategicInput },
    ],
    max_tokens: 400,
    temperature: 0.4,
  };

  console.log("[WRITER] Calling api.writer.com/v1/chat directly");
  console.log("[WRITER] strategicInput:", strategicInput.slice(0, 200));

  const response = await fetch("https://api.writer.com/v1/chat", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const raw = await response.json() as unknown;

  console.log("[WRITER] Raw response:", JSON.stringify(raw, null, 2));

  if (!response.ok) {
    throw new Error(deriveError(raw, `Writer API failed with status ${response.status}.`));
  }

  // Extract from chat completions format: choices[0].message.content
  const content = readPath(raw, [
    ["choices", "0", "message", "content"],
    ["choices", "0", "text"],
    ["content"],
    ["text"],
    ["output"],
  ]);

  const output = asString(content);

  if (!output) {
    console.log("[WRITER] Could not extract output. Full response:", JSON.stringify(raw, null, 2));
    throw new Error("Writer returned a response but no output text could be extracted.");
  }

  console.log("[WRITER] Output extracted successfully.");
  return { creativeNudge: output, hasFinalOutput: true };
}

export async function getCreativeNudgeResult(_threadId?: string): Promise<WriterResponse> {
  return { creativeNudge: "", hasFinalOutput: true };
}
