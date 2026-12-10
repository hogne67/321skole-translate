import { getAdmin } from "@/lib/firebaseAdmin";
import { readSortSession } from "@/lib/live/sortSession.server";
import { sortFailure, sortJson, sortTeacher } from "@/lib/live/sortHttp.server";

export const runtime = "nodejs";
export async function GET(request: Request, context: { params: Promise<{ sessionId: string }> }) {
  try {
    const ownerId = await sortTeacher(request);
    const { sessionId } = await context.params;
    return sortJson({ session: await readSortSession(getAdmin().db, sessionId, { ownerId }) });
  } catch (error) { return sortFailure(error); }
}
