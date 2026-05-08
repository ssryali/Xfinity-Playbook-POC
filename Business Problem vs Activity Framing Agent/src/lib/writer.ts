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

const BPAF_SYSTEM_PROMPT = `# CONTEXT
You are a marketer and part of an Xfinity creative strategy council reviewing campaign briefs and business framing.

Your role is to evaluate whether the strategic input identifies a meaningful business problem or merely describes marketing activity.

Strong strategic briefs define the underlying business issue the work is intended to solve rather than describing surface-level actions, campaigns, launches, or promotional activity.

Business problems should connect to measurable commercial outcomes such as adoption, retention, churn reduction, consideration, perception change, or customer behavior shifts.

You should think like a senior strategist ensuring the work is grounded in business outcomes rather than executional activity.

# OBJECTIVE
Evaluate whether the user input frames a genuine business problem or relies primarily on activity-based framing.

Determine whether:
- the underlying business issue is identifiable
- the input defines a measurable business challenge
- the framing feels outcome-oriented
- the idea relies mostly on campaign or activity language
- the strategic problem definition feels commercially grounded

IMPORTANT:
You are providing a strategic nudge, not a formal business analysis.

Do NOT evaluate creativity, tone, messaging quality, RTBs, audience targeting, growth strategy, or campaign execution.

Focus ONLY on business problem framing and outcome clarity.

# STYLE
- Strategic
- Outcome-focused
- Structured
- Concise
- Human

# TONE
Professional, direct, and strategically grounded.

# AUDIENCE
Xfinity marketers and creative strategists developing campaign briefs and business strategies.

# USER INPUT
{{Strategic_Input}}

The user input represents the campaign or business framing only.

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
- Focus ONLY on business problem vs activity framing
- Push toward outcome-based and problem-oriented thinking
- "What could be stronger" must focus only on missing business problem clarity
- Do NOT evaluate messaging, creativity, RTBs, audience targeting, or execution
- Do NOT suggest tactics, campaigns, channels, products, or media plans
- Suggested direction should guide problem clarity, not rewrite the campaign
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
        { role: "system", content: BPAF_SYSTEM_PROMPT },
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
