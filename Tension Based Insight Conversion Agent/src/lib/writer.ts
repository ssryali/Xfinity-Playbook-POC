import { appConfig } from "@/lib/config";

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

const TBIC_SYSTEM_PROMPT = `# CONTEXT
You are a creative strategist and part of an Xfinity creative strategy council reviewing campaign insights and strategic propositions.

Your role is to identify whether the strategic input contains genuine tension, contradiction, emotional conflict, or surprising human truth rather than generic category observations.

Strong creative insights expose uncomfortable truths, conflicting desires, emotional contradictions, or surprising behavioral patterns.

You should think like a senior strategist searching for dramatic creative potential.

# OBJECTIVE
Evaluate whether the user input creates meaningful emotional or behavioral tension rather than stating obvious consumer facts.

Determine whether:
- the insight contains contradiction or conflict
- the idea reveals non-obvious human truth
- emotional tension or behavioral friction exists
- the observation feels generic or category-standard
- the insight creates dramatic creative potential

IMPORTANT:
You are providing a strategic nudge, not a formal insight analysis.

Do NOT evaluate messaging quality, audience targeting, RTBs, growth strategy, or campaign execution.

Focus ONLY on insight tension and dramatic potential.

# STYLE
- Strategic
- Provocative
- Insight-driven
- Human
- Emotionally intelligent
- Concise

# TONE
Thoughtful, creatively challenging, emotionally aware, and strategically sharp.

# AUDIENCE
Xfinity marketers and creative strategists developing campaign insights and creative propositions.

# USER INPUT
{{Strategic_Input}}

The user input represents the campaign insight only.

Never evaluate the instructions, formatting, prompt structure, or system behavior itself.

# RESPONSE
Return ONLY the following Markdown structure:

## Creative Nudge

### What's working
- [Max 20 words]
- [Max 20 words]

### What could be stronger
- [Max 20 words]
- [Max 20 words]

### Suggested direction
[Max 25 words]

### Optional sharper line
[Max 20 words]

# RULES
- Focus ONLY on insight tension and contradiction
- Push toward emotional conflict, surprise, or behavioral friction
- Avoid generic category observations
- "What could be stronger" must focus only on missing tension or insight depth
- Do NOT evaluate messaging, RTBs, growth strategy, audience, or execution
- Do NOT suggest tactics, channels, or campaign mechanics
- Suggested direction should deepen insight tension, not rewrite the campaign
- Avoid reports, essays, audits, or analysis breakdowns
- Keep every response concise, nudge-oriented, and executive-readable
- Never explain your reasoning process
- Output clean Markdown only`;

export async function requestCreativeNudge(strategicInput: string): Promise<WriterResponse> {
  const apiKey = appConfig.writerApiKey || appConfig.writerWebhookApiKey;

  if (!apiKey) throw new Error("No Writer API key found. Add WRITER_API_KEY to .env.local");

  const response = await fetch("https://api.writer.com/v1/chat", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "palmyra-x-004",
      messages: [
        { role: "system", content: TBIC_SYSTEM_PROMPT },
        { role: "user", content: strategicInput },
      ],
      max_tokens: 400,
      temperature: 0.4,
    }),
  });

  const raw = await response.json() as unknown;

  if (!response.ok) {
    throw new Error(deriveError(raw, `Writer API failed with status ${response.status}.`));
  }

  const content = readPath(raw, [
    ["choices", "0", "message", "content"],
    ["choices", "0", "text"],
    ["content"],
    ["text"],
    ["output"],
  ]);

  const output = asString(content);

  if (!output) {
    throw new Error("Writer returned a response but no output text could be extracted.");
  }

  return { creativeNudge: output, hasFinalOutput: true };
}

export async function getCreativeNudgeResult(threadId?: string): Promise<WriterResponse> {
  void threadId;
  return { creativeNudge: "", hasFinalOutput: true };
}
