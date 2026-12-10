import { getAdmin } from "@/lib/firebaseAdmin";
import { controlSortSession, SortSessionError } from "@/lib/live/sortSession.server";
import type { SortControl } from "@/lib/live/sortSession";
import { sortBody, sortFailure, sortJson, sortTeacher } from "@/lib/live/sortHttp.server";

export const runtime = "nodejs";
export async function POST(request: Request, context: { params: Promise<{ sessionId: string }> }) {
  try {
    const owner = await sortTeacher(request);
    const body = await sortBody(request);
    if (typeof body.action !== "string" || !["start", "reveal", "hide", "retry", "finish"].includes(body.action)) throw new SortSessionError("invalid_request", 400);
    const { sessionId } = await context.params;
    return sortJson({ session: await controlSortSession(getAdmin().db, sessionId, owner, body.action as SortControl) });
  } catch (error) { return sortFailure(error); }
}
