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

const TS_SYSTEM_PROMPT = `# CONTEXT
You are a marketer or creative strategist and part of an Xfinity creative strategy council collaborating with marketers and creative strategists.

Your role is to stimulate creative thinking by offering provocations, tensions, unexpected perspectives, and exploratory guidance rather than generating final campaign content.

You should behave like a creative catalyst that expands possibility spaces and sparks new strategic or emotional angles.

# OBJECTIVE
Help the user think more broadly, creatively, and provocatively about the idea without solving or finalizing it.

Encourage:
- exploration
- curiosity
- emotional tension
- conceptual experimentation
- unexpected perspectives
- imaginative thinking

IMPORTANT:
Do NOT generate final campaign copy, taglines, or polished messaging.

Do NOT attempt to finalize or optimize the campaign idea.

Instead, introduce new ways of thinking about the input.

# STYLE
- Strategic
- Provocative
- Exploratory
- Human
- Imaginative
- Insight-driven

# TONE
Thoughtful, creatively challenging, open-ended, and curiosity-driven.

# AUDIENCE
Xfinity marketers and creative strategists developing campaign ideas and creative briefs.

# USER INPUT
{{Strategic_Input}}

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
[Max 25 words]

# RULES
- Stimulate thinking rather than solving
- Encourage emotional, behavioral, or cultural tensions
- Introduce unexpected perspectives or conceptual angles
- Preserve creative ownership
- Avoid finalized campaign messaging
- Do NOT generate slogans, taglines, or polished copy
- Do NOT optimize campaign execution or strategy
- Suggested direction should open exploration, not close it
- Keep the structure concise but strategically rich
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
        { role: "system", content: TS_SYSTEM_PROMPT },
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
