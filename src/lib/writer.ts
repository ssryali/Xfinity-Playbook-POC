import { appConfig } from "@/lib/config";

type WriterResponse = {
  creativeNudge: string;
};

function parseJsonSafely(text: string) {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

function buildHeaders() {
  const headers: Record<string, string> = {
    Accept: "application/json, text/plain, */*",
    "Content-Type": "application/json",
  };

  if (appConfig.writerWebhookApiKey) {
    headers.Authorization = `Bearer ${appConfig.writerWebhookApiKey}`;
  }

  return headers;
}

function readPath(obj: unknown, paths: string[][]) {
  if (!obj || typeof obj !== "object") {
    return undefined;
  }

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

    if (matched && current !== undefined && current !== null) {
      return current;
    }
  }

  return undefined;
}

function asString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function deriveCreativeNudge(payload: unknown) {
  const value = readPath(payload, [
    ["creative_nudge"],
    ["creativeNudge"],
    ["nudge"],
    ["output"],
    ["message"],
    ["data", "creative_nudge"],
    ["data", "creativeNudge"],
    ["data", "nudge"],
    ["data", "output"],
    ["data", "message"],
    ["result", "creative_nudge"],
    ["result", "creativeNudge"],
    ["result", "nudge"],
    ["result", "output"],
    ["result", "message"],
  ]);

  const direct = asString(value);
  if (direct) {
    return direct;
  }

  if (Array.isArray(value)) {
    const textItems = value
      .map((item) => {
        if (typeof item === "string") {
          return item.trim();
        }

        if (item && typeof item === "object") {
          return (
            asString(readPath(item, [["text"], ["value"], ["content"], ["message"], ["output"], ["creative_nudge"]])) ||
            JSON.stringify(item, null, 2)
          );
        }

        return "";
      })
      .filter(Boolean);

    if (textItems.length > 0) {
      return textItems.join("\n");
    }
  }

  const status = asString(readPath(payload, [["status"], ["state"], ["data", "status"], ["result", "status"]]));
  const threadId = asString(readPath(payload, [["thread_id"], ["threadId"], ["data", "thread_id"], ["data", "threadId"]]));

  if (status || threadId) {
    return "The Creative Nudge is being generated. Writer accepted the Strategic Input and is processing it now.";
  }

  return "Writer accepted the Strategic Input.";
}

function deriveError(payload: unknown, fallback: string) {
  return (
    asString(readPath(payload, [["error"], ["detail"], ["message"], ["data", "error"], ["result", "error"]])) ||
    fallback
  );
}

export async function requestCreativeNudge(strategicInput: string): Promise<WriterResponse> {
  if (!appConfig.writerWebhookUrl || !appConfig.writerWebhookApiKey) {
    throw new Error("Writer webhook environment variables are missing.");
  }

  const data = {
    inputs: [
      {
        id: "Strategic_Input",
        value: [strategicInput],
      },
    ],
  };

  const response = await fetch(appConfig.writerWebhookUrl, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify(data),
  });

  const text = await response.text();
  const raw = parseJsonSafely(text) ?? text;

  if (!response.ok) {
    throw new Error(deriveError(raw, `Writer webhook failed with status ${response.status}.`));
  }

  return {
    creativeNudge: deriveCreativeNudge(raw),
  };
}
