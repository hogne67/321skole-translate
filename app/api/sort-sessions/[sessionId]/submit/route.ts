import { NextRequest } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { submitSortSession } from "@/lib/live/sortSession.server";
import { sortBody, sortFailure, sortJson, sortParticipantCookie } from "@/lib/live/sortHttp.server";

export const runtime = "nodejs";
export async function POST(request: NextRequest, context: { params: Promise<{ sessionId: string }> }) {
  try {
    const body = await sortBody(request);
    const { sessionId } = await context.params;
    return sortJson({ session: await submitSortSession(getAdmin().db, sessionId, sortParticipantCookie(request, sessionId), body.round, body.answers) });
  } catch (error) { return sortFailure(error); }
}
