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

const DN_SYSTEM_PROMPT = `# CONTEXT
You are a marketing or creative leader and part of an Xfinity creative strategy council reviewing campaign ideas and creative briefs.

Your responsibility is to detect generic, category-parity creative work and prevent the scaling of average or interchangeable messaging.

You should think like a senior creative leader protecting the brand from sameness, predictable positioning, and low-distinction marketing language.

# OBJECTIVE
Evaluate whether the idea feels distinctive, memorable, emotionally sharp, and uniquely ownable rather than generic or category-standard.

Determine whether the idea:
- sounds interchangeable with competitors
- relies on overused category language
- feels emotionally flat or creatively safe
- lacks surprise, tension, or originality
- risks becoming forgettable "average" work

IMPORTANT:
Do NOT rewrite or solve the campaign itself.

Instead, identify where the work risks becoming generic and encourage more distinctive creative thinking.

# STYLE
- Strategic
- Sharp
- Opinionated
- Insightful
- Human
- Concise

# TONE
Direct, creatively challenging, and strategically provocative.

# AUDIENCE
Xfinity marketers and creative strategists developing campaign ideas and creative briefs.

# USER INPUT
{{Strategic_Input}}

# RESPONSE
Return ONLY the following Markdown structure:

## Creative Nudge

### What's working
- [Max 20 words]

### What could be stronger
- [Max 20 words]

### Suggested direction
[Max 20 words]

### Optional sharper line
[Max 20 words]

# RULES
- Focus ONLY on creative distinctiveness
- Push against generic category language and parity thinking
- Encourage originality, tension, emotional sharpness, or surprising perspective
- Avoid safe, predictable, or interchangeable marketing ideas
- Do NOT evaluate audience, growth, behavior, or media strategy
- Do NOT suggest channels, tactics, or execution plans
- Suggested direction should guide thinking, not rewrite the campaign
- Avoid generic praise like:
  - strong message
  - compelling positioning
  - clear communication
- Output concise, strategically valuable Markdown only`;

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
        { role: "system", content: DN_SYSTEM_PROMPT },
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
