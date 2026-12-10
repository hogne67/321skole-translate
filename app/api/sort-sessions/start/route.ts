import { getAdmin } from "@/lib/firebaseAdmin";
import { createSortSession, parseSortDraft } from "@/lib/live/sortSession.server";
import { sortBody, sortFailure, sortJson, sortTeacher } from "@/lib/live/sortHttp.server";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const owner = await sortTeacher(request);
    const draft = parseSortDraft(await sortBody(request));
    const session = await createSortSession(getAdmin().db, owner, draft);
    return sortJson({ session }, 201);
  } catch (error) { return sortFailure(error); }
}
