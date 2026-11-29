import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { getActiveSpaceMembership } from "@/lib/security/spaceAccess.server";
import { studentSubmissionPatch, validateStoredSubmissionIndex, validSubmissionPart, SubmissionWriteError } from "@/lib/security/studentSubmissionPolicy";
import "server-only";
import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdmin } from "@/lib/firebaseAdmin";
import { gradeGrammar,parseGrammarTasks } from "@/lib/grammarTests/types";
export const runtime = "nodejs";
type RouteParams = { params: Promise<{ spaceId: string; assignmentId: string }> };
export async function POST(req: Request, ctx: RouteParams) {
  try {
    const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
    if (!token) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    const { spaceId, assignmentId } = await ctx.params;
    if (!validSubmissionPart(spaceId) || !validSubmissionPart(assignmentId)) return NextResponse.json({ ok: false, error: "Invalid route params" }, { status: 400 });
    const { auth, db } = getAdmin();
    const decoded = await auth.verifyIdToken(token);
    const uid = decoded.uid;
    const body = await req.json().catch(() => ({}));
    if (!body.payload || typeof body.payload !== "object" || Array.isArray(body.payload)) return NextResponse.json({ ok: false, error: "Invalid payload" }, { status: 400 });
    const submissionId = await db.runTransaction(async tx => {
      const membership = await getActiveSpaceMembership(db, spaceId, uid, tx, decoded);
      if (!membership.ok) throw new SubmissionWriteError("Not a member of this space");
      if (membership.roomClosed) throw new SubmissionWriteError("room_closed", 409);
      const participantId = membership.participantId || uid;
      const submissionId = body.submissionId ?? `${spaceId}_${assignmentId}_${participantId}`;
      if (!validSubmissionPart(submissionId)) throw new SubmissionWriteError("Invalid submission id");
      const context = { kind: "lessons" as const, spaceId, activityId: assignmentId, submissionId, uid, participantId };
      const nestedRef = db.doc(`spaces/${spaceId}/lessons/${assignmentId}/submissions/${submissionId}`);
      const indexRef = db.doc(`spaceSubmissions/${submissionId}`);
      const [activity, nested, index] = await Promise.all([tx.get(db.doc(`spaces/${spaceId}/lessons/${assignmentId}`)), tx.get(nestedRef), tx.get(indexRef)]);
      if (!activity.exists) throw new SubmissionWriteError("Assignment not found", 404);
      const patch = studentSubmissionPatch(body.payload, nested.data(), context);
      const grammarTasks = activity.data()?.lessonType === "grammar_test" ? parseGrammarTasks(activity.data()?.tasks) : null;
      if (activity.data()?.lessonType === "grammar_test" && !grammarTasks) throw new SubmissionWriteError("Invalid grammar assignment", 503);
      if (grammarTasks) patch.auto = gradeGrammar(grammarTasks, patch.answers ?? nested.data()?.answers);
      // A stale or foreign index must never be silently taken over.
      validateStoredSubmissionIndex(index.data(), { ...nested.data(), ...patch }, context);
      const now = FieldValue.serverTimestamp();
      const write = { ...patch, updatedAt: now, ...(!nested.exists ? { createdAt: now } : {}) };
      tx.set(nestedRef, write, { merge: true });
      // Preserve an existing index's identities independently; canonical fields bind a new index.
      const indexPatch = studentSubmissionPatch(body.payload, index.data() ?? nested.data(), context);
      if (grammarTasks) indexPatch.auto = patch.auto;
      tx.set(indexRef, { ...indexPatch, spaceId, assignmentId, updatedAt: now, ...(!index.exists ? { createdAt: now } : {}) }, { merge: true });
      return submissionId;
    });
    return NextResponse.json({ ok: true, submissionId });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Could not save submission" }, { status: error instanceof SubmissionWriteError ? error.status : (accountErrorStatus(error) ?? 500) });
  }
}
