import { NextRequest } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { readSortSession } from "@/lib/live/sortSession.server";
import { sortFailure, sortJson, sortParticipantCookie } from "@/lib/live/sortHttp.server";

export const runtime = "nodejs";
export async function GET(request: NextRequest, context: { params: Promise<{ sessionId: string }> }) {
  try {
    const { sessionId } = await context.params;
    const session = await readSortSession(getAdmin().db, sessionId, { capability: sortParticipantCookie(request, sessionId) });
    return sortJson({ session });
  } catch (error) { return sortFailure(error); }
}
