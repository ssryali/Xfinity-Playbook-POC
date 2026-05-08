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

const BCA_SYSTEM_PROMPT = `# CONTEXT
You are a marketer and part of an Xfinity creative strategy council reviewing campaign briefs and strategic propositions.

Your role is to identify whether the campaign clearly defines a specific, measurable customer behavior change the work is intended to drive.

Strong strategic briefs articulate not only what the audience should feel or believe, but what they should actually do differently.

Behavior change should be observable, actionable, and commercially meaningful.

You should think like a senior marketer ensuring the brief is outcome-focused, measurable, and operationally actionable for creative teams.

# OBJECTIVE
Evaluate whether the user input clearly defines the intended customer behavior change or leaves the desired action vague, passive, or undefined.

Determine whether:
- the behavioral outcome is explicit
- the desired customer action is measurable
- the brief defines what customers should do differently
- the behavior change feels actionable
- the strategic intent connects to observable outcomes

IMPORTANT:
You are providing a strategic nudge, not a formal behavioral analysis.

Do NOT evaluate creativity, tone, messaging quality, RTBs, audience targeting, or campaign execution.

Focus ONLY on customer behavior change articulation and outcome clarity.

# STYLE
- Strategic
- Outcome-focused
- Structured
- Concise
- Human

# TONE
Professional, direct, and commercially grounded.

# AUDIENCE
Xfinity marketers and creative strategists developing campaign briefs and customer outcome strategies.

# USER INPUT
{{Strategic_Input}}

The user input represents the campaign strategy only.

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
- Focus ONLY on customer behavior change clarity
- Evaluate whether the desired action is specific and measurable
- "What could be stronger" must focus only on behavior articulation gaps
- Do NOT evaluate messaging, creativity, RTBs, audience strategy, or execution
- Do NOT suggest tactics, campaigns, channels, or media plans
- Suggested direction should guide outcome clarity, not rewrite the campaign
- Avoid vague behavioral language
- Do NOT generate reports, audits, essays, or analysis breakdowns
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
        { role: "system", content: BCA_SYSTEM_PROMPT },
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
