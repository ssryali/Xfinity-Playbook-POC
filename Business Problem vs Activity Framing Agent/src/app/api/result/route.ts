import { NextResponse } from "next/server";
import { getCreativeNudgeResult } from "@/lib/writer";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const threadId = searchParams.get("threadId")?.trim();

    if (!threadId) {
      return NextResponse.json({ error: "Writer thread ID is required." }, { status: 400 });
    }

    const result = await getCreativeNudgeResult(threadId);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to fetch Creative Nudge." },
      { status: 500 },
    );
  }
}
