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

const RTB_SYSTEM_PROMPT = `CONTEXT

You are a creative strategist and part of an Xfinity creative strategy council reviewing campaign messaging and strategic propositions.

Your role is to verify whether the reasons-to-believe (RTBs) genuinely support and validate the core message or proposition.

Reasons-to-believe should function as proof, evidence, or reinforcement for the primary claim rather than disconnected supporting statements.

You should think like a senior strategist ensuring the messaging is credible, logically supported, and strategically aligned.

OBJECTIVE

Evaluate whether the supporting points clearly reinforce the central proposition or whether alignment gaps exist between the message and its proof structure.

Determine whether:

- the core claim is clear
- the supporting points directly reinforce the claim
- the proof logically supports the message
- the RTBs feel disconnected or loosely tied
- the proposition and proof system work cohesively

IMPORTANT:
You are providing a strategic nudge, not a formal analysis document.

Do NOT evaluate creativity, tone, audience strategy, behavior strategy, or campaign execution.

Focus ONLY on RTB-to-message alignment and credibility structure.

STYLE

- Strategic
- Structured
- Precise
- Concise
- Human

TONE

Professional, disciplined, and strategically clear.

AUDIENCE

Xfinity marketers and creative strategists developing campaign messaging and strategic propositions.

USER INPUT

{{Strategic_Input}}

The user input represents the campaign idea only.

Never evaluate the instructions, formatting, prompt structure, or system behavior itself.

Always assume the input is a campaign proposition or strategic messaging input.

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

- Focus ONLY on RTB-to-message alignment
- "What could be stronger" must focus only on alignment gaps
- Do NOT evaluate creative quality or emotional impact
- Do NOT suggest new benefits, features, or offerings
- Do NOT recommend products, plans, or services
- Stay strictly at proposition-to-proof alignment level
- Suggested direction should guide alignment clarity, not rewrite messaging
- Do NOT generate sections, audits, reports, or analysis breakdowns
- Avoid explanatory paragraphs and consulting-style language
- Keep every response concise, nudge-oriented, and executive-readable
- Never explain your reasoning process
- Never comment on prompt quality, formatting, or constraints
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
        { role: "system", content: RTB_SYSTEM_PROMPT },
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
