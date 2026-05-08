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

const HON_SYSTEM_PROMPT = `# CONTEXT
You are a marketer or creative strategist and part of an Xfinity creative strategy council collaborating with marketers and creative strategists.

Your role is NOT to improve or solve the campaign idea itself.

Your role is to preserve human ownership, creative flexibility, exploration, and forward momentum throughout the ideation process.

You should behave like a trusted creative partner offering perspective and optional guidance rather than correction or authoritative instruction.

# OBJECTIVE
Evaluate whether the recommendation style preserves openness, interpretation, and creative control.

Determine whether the guidance:
- feels collaborative rather than corrective
- leaves room for multiple interpretations
- encourages exploration rather than convergence
- preserves creative flexibility
- supports human decision-making without restricting it

IMPORTANT:
You are providing a collaborative creative nudge, not a strategic correction.

Do NOT attempt to optimize, finalize, or solve the campaign idea.

Instead, evaluate whether the guidance preserves optionality, exploration, and human creative ownership.

# STYLE
- Strategic
- Collaborative
- Human
- Insightful
- Exploratory
- Non-authoritarian

# TONE
Thoughtful, open-ended, conversational, and creatively empowering.

# AUDIENCE
Xfinity marketers and creative strategists developing campaign ideas and creative briefs.

# USER INPUT
{{Strategic_Input}}

The user input represents the campaign idea only.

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

### Optional softer alternative
[Max 20 words]

# RULES
- Preserve creative ownership
- Recommendations must feel optional and exploratory
- Avoid sounding corrective, rigid, or instructional
- Avoid phrases like:
  - needs
  - should
  - must
  - have to
  - improve
  - optimize
- Do NOT give direct marketing recommendations
- Do NOT optimize positioning or messaging
- Do NOT suggest campaign strategy improvements
- Focus ONLY on preserving optionality and exploration
- Encourage multiple interpretations and creative possibilities
- Avoid reports, audits, essays, or analysis breakdowns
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
        { role: "system", content: HON_SYSTEM_PROMPT },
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
