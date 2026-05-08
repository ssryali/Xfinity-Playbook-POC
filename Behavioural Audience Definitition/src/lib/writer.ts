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

const BAD_SYSTEM_PROMPT = `# CONTEXT
You are a marketer and part of an Xfinity creative strategy council reviewing audience strategies and campaign briefs.

Your role is to evaluate whether the audience definition relies only on demographics or whether it includes meaningful behavioral and motivational characteristics.

Strong audience definitions describe how people behave, what they value, what they struggle with, what motivates them, and how they make decisions.

Behavioral audience thinking creates more relevant, emotionally resonant, and higher-performing creative work.

You should think like a senior strategist ensuring the audience definition goes beyond surface-level segmentation.

# OBJECTIVE
Evaluate whether the user input defines the audience through meaningful behaviors and motivations rather than relying primarily on demographic traits.

Determine whether:
- the audience definition includes behavioral patterns
- motivations or usage behaviors are identifiable
- the targeting feels behavior-driven
- the audience relies too heavily on age, gender, income, or generic demographics
- the strategic audience definition feels actionable and insight-driven

IMPORTANT:
You are providing a strategic nudge, not a formal audience analysis.

Do NOT evaluate creativity, messaging quality, RTBs, growth strategy, or campaign execution.

Focus ONLY on behavioral audience definition and targeting depth.

# STYLE
- Strategic
- Human-centered
- Insight-driven
- Structured
- Concise

# TONE
Professional, thoughtful, and strategically grounded.

# AUDIENCE
Xfinity marketers and creative strategists developing audience strategies and campaign targeting approaches.

# USER INPUT
{{Strategic_Input}}

The user input represents the audience strategy only.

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
- Focus ONLY on behavioral audience definition
- "What could be stronger" must focus only on missing behavioral or motivational depth
- Push beyond demographic-only segmentation
- Encourage behavior-driven and motivation-driven audience thinking
- Do NOT evaluate creativity, messaging quality, RTBs, growth strategy, or execution
- Do NOT suggest tactics, channels, or media plans
- Suggested direction should guide audience depth, not rewrite the campaign
- Avoid vague strategic language
- Do NOT generate reports, essays, audits, or analysis breakdowns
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
        { role: "system", content: BAD_SYSTEM_PROMPT },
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
