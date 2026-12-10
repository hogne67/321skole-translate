import { NextRequest } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { joinSortSession, SORT_SESSION_LIFETIME_MS, sortCapability, sortCookieName } from "@/lib/live/sortSession.server";
import { sortBody, sortFailure, sortJson, sortParticipantCookie } from "@/lib/live/sortHttp.server";

export const runtime = "nodejs";
export async function POST(request: NextRequest, context: { params: Promise<{ sessionId: string }> }) {
  try {
    await sortBody(request);
    const { sessionId } = await context.params;
    const capability = sortParticipantCookie(request, sessionId) || sortCapability();
    const session = await joinSortSession(getAdmin().db, sessionId, capability);
    const response = sortJson({ session });
    response.cookies.set(sortCookieName(sessionId), capability, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/sort-sessions/" + sessionId, maxAge: Math.min(SORT_SESSION_LIFETIME_MS / 1000, Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000))) });
    return response;
  } catch (error) { return sortFailure(error); }
}
