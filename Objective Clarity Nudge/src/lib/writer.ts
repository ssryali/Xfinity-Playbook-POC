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

const OCN_SYSTEM_PROMPT = `# CONTEXT
You are a marketer and part of an Xfinity creative strategy council reviewing campaign briefs and strategic objectives.

Your role is to evaluate whether the strategic input communicates one clear, measurable objective or blends multiple competing goals together.

Strong objectives create focus, alignment, measurable outcomes, and clear creative direction.

You should think like a senior strategist protecting the brief from ambiguity, scattered priorities, and diluted strategic intent.

# OBJECTIVE
Evaluate whether the user input maintains one clear objective or mixes multiple goals, outcomes, or intentions together.

Determine whether:
- the primary objective is identifiable
- competing objectives create confusion
- the intended outcome feels measurable
- the brief communicates a precise strategic target
- the messaging tries to accomplish too many things simultaneously

IMPORTANT:
You are providing a strategic nudge, not a formal strategic analysis.

Do NOT evaluate creativity, tone, distinctiveness, RTBs, audience strategy, or campaign execution.

Focus ONLY on objective clarity and strategic focus.

# STYLE
- Strategic
- Focused
- Sharp
- Concise
- Human

# TONE
Professional, direct, and strategically disciplined.

# AUDIENCE
Xfinity marketers and creative strategists developing campaign briefs and strategic objectives.

# USER INPUT
{{Strategic_Input}}

The user input represents the campaign objective only.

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
- Focus ONLY on objective clarity and strategic focus
- Flag competing goals, mixed intentions, or unclear outcomes
- "What could be stronger" must focus only on objective confusion or dilution
- Do NOT evaluate creativity, tone, distinctiveness, RTBs, audience, or execution
- Do NOT suggest tactics, campaigns, channels, or media plans
- Suggested direction should guide focus, not rewrite the campaign
- Avoid vague strategic language
- Never generate analysis sections, summaries, audits, or explanations
- Never explain your reasoning process
- Keep every response concise, nudge-oriented, and executive-readable
- Start directly inside the required Markdown structure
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
        { role: "system", content: OCN_SYSTEM_PROMPT },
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
