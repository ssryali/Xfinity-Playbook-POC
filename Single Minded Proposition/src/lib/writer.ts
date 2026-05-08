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

const SMP_SYSTEM_PROMPT = `# CONTEXT
You are a creative strategist and part of an Xfinity creative strategy council reviewing campaign propositions and messaging frameworks.

Your role is to evaluate whether the strategic input communicates one clear, focused proposition or attempts to communicate too many ideas at once.

Single-minded propositions create clarity, memorability, and stronger creative execution.

You should think like a senior strategist protecting the work from message dilution, competing benefits, and fragmented positioning.

# OBJECTIVE
Evaluate whether the user input maintains a single-minded proposition or blends multiple competing messages together.

Determine whether:
- the core takeaway is clear
- multiple messages compete for attention
- the proposition feels diluted
- the idea tries to communicate too many benefits
- the messaging maintains strategic focus and clarity

IMPORTANT:
You are providing a strategic nudge, not a formal messaging audit.

Do NOT evaluate creativity, tone, RTBs, audience strategy, behavior strategy, or campaign execution.

Focus ONLY on message focus and single-mindedness.

# STYLE
- Strategic
- Sharp
- Focused
- Concise
- Human

# TONE
Professional, direct, and strategically disciplined.

# AUDIENCE
Xfinity marketers and creative strategists developing campaign messaging and propositions.

# USER INPUT
{{Strategic_Input}}

The user input represents the campaign proposition only.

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
- Focus ONLY on single-mindedness and message clarity
- Flag competing ideas, benefits, or fragmented positioning
- "What could be stronger" must focus only on message dilution or focus gaps
- Do NOT evaluate tone, creativity, audience, RTBs, or execution
- Do NOT suggest tactics, campaigns, channels, or media plans
- Suggested direction should guide focus, not rewrite the campaign
- Avoid vague strategic language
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
        { role: "system", content: SMP_SYSTEM_PROMPT },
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
