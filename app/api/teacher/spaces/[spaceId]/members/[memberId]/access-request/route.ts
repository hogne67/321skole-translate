import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus, isGloballyEnabled } from "@/lib/security/accountAccess.server";
import { getSpaceAccess } from "@/lib/security/spaceAccess.server";
import { isSpaceRoomClosed } from "@/lib/spaceRoomClosure";
import { schoolAllowsPupilCode } from "@/lib/security/schoolPupilAccess.server";
import { schoolPupilProviderAllowed } from "@/lib/security/schoolPupilProviders";
import { documentId } from "@/lib/server/schoolSpacePupilCode";
import { decideRoomAccountRequest, SchoolRoomInvitationError } from "@/lib/server/schoolRoomAccountInvitations";
import { decideSchoolPupilRoomRequest, SchoolPupilError } from "@/lib/server/schoolSpacePupilRoster";
import { runCapacityTransaction } from "@/lib/server/runCapacityTransaction";
import { parseRequestRoundExpectation, SpaceRequestRoundError } from "@/lib/server/spaceRequestRound";
import { evaluatePupilJoin, isActivePupil, joinText, type JoinMember } from "@/lib/spaceJoinPolicy";

type Context = { params: Promise<{ spaceId: string; memberId: string }> };
const json = (body: unknown, status = 200) => {
  const headers: Record<string, string> = { "Cache-Control": "private, no-store" };
  if (status === 503) headers["Retry-After"] = "60";
  return NextResponse.json(body, { status, headers });
};
const adminProfile = (profile: Record<string, unknown> | undefined) => profile?.role === "admin" ||
  !!profile?.roles && typeof profile.roles === "object" && "admin" in profile.roles && profile.roles.admin === true;

export async function POST(req: Request, context: Context) {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return json({ error: "unauthorized" }, 401);
  try {
    const { auth, db } = getAdmin();
    const decoded = await auth.verifyIdToken(token, true);
    const { spaceId, memberId } = await context.params;
    if (!spaceId || !memberId || spaceId.includes("/") || memberId.includes("/")) return json({ error: "invalid_request" }, 400);
    const parsed: unknown = await req.json().catch(() => ({}));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return json({ error: "invalid_request" }, 400);
    const body = parsed as Record<string, unknown>;
    const action = body.action;
    if (action !== "approve" && action !== "reject") return json({ error: "invalid_action" }, 400);
    if (body.kind === "account") {
      if (documentId(spaceId) !== spaceId || documentId(memberId) !== memberId) return json({ error: "invalid_request" }, 400);
      const expectation = parseRequestRoundExpectation(body);
      if (!expectation) return json({ error: "request_changed" }, 409);
      return json(await runCapacityTransaction(db, tx => decideRoomAccountRequest({ db, tx, spaceId, actor: decoded }, memberId, action, auth, expectation)));
    }
    if (body.kind === "school-pupil") {
      if (decoded.firebase?.sign_in_provider === "anonymous") return json({ error: "forbidden" }, 403);
      if (documentId(spaceId) !== spaceId || documentId(memberId) !== memberId) return json({ error: "invalid_request" }, 400);
      const expectation = parseRequestRoundExpectation(body);
      if (!expectation) return json({ error: "request_changed" }, 409);
      return json(await runCapacityTransaction(db, tx => decideSchoolPupilRoomRequest({ db, spaceId, uid: decoded.uid }, tx, memberId, action, expectation)));
    }
    const access = await getSpaceAccess(db, spaceId, decoded.uid);
    if (!access.owner && !adminProfile(access.profile)) return json({ error: "forbidden" }, 403);
    const result = await db.runTransaction(async tx => {
      const current = await getSpaceAccess(db, spaceId, decoded.uid, tx);
      if (!current.owner && !(isGloballyEnabled(current.profile) && adminProfile(current.profile))) return { error: "forbidden", status: 403 };
      const memberRef = db.doc(`spaceMembers/${memberId}`);
      const member = await tx.get(memberRef), data = member.data();
      if (!data || data.spaceId !== spaceId || !data.uid || memberId !== `${spaceId}_${data.uid}` || data.role !== "student" || data.status !== "pending_approval" || data.active !== false) return { error: "request_unavailable", status: 409 };
      if (body.action === "reject") {
        tx.update(memberRef, { status: "rejected", active: false, archived: true, approvalCode: FieldValue.delete(), approvalExpiresAt: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() });
        return { ok: true, action: "reject" };
      }
      if (!current.exists || current.space?.archived === true || current.space?.status === "archived") return { error: "room_unavailable", status: 409 };
      if (isSpaceRoomClosed(current.space)) return { error: "room_closed", status: 409 };
      if (!(await schoolAllowsPupilCode(db, current.space?.schoolId, tx))) return { error: "school_pupil_code_disabled", status: 403 };
      const schoolId = current.space?.schoolId;
      if (typeof schoolId === "string") {
        const school = (await tx.get(db.collection("schools").doc(schoolId))).data();
        if (data.requestedProvider !== "anonymous" && !schoolPupilProviderAllowed(school, data.requestedProvider)) {
          return { error: "school_pupil_provider_disabled", status: 403 };
        }
      }
      if (!(data.approvalExpiresAt instanceof Timestamp) || data.approvalExpiresAt.toMillis() <= Date.now()) return { error: "request_expired", status: 409 };
      if (!/^[0-9]{6}$/.test(joinText(body.confirmationCode)) || body.confirmationCode !== data.approvalCode) return { error: "confirmation_mismatch", status: 400 };
      const matches = await tx.get(db.collection("spaceMembers").where("studentCodeKey", "==", `${spaceId}:${joinText(data.studentCode)}`));
      const decision = evaluatePupilJoin(null, matches.docs.map(doc => doc.data() as JoinMember));
      if ("error" in decision || decision.participantId !== data.participantId) return { error: "request_unavailable", status: 409 };
      const original = await tx.get(db.doc(`spaceMembers/${spaceId}_${decision.participantId}`));
      const originalData = original.data();
      const displayName = originalData?.teacherManaged === true && originalData.participantId === decision.participantId ? joinText(originalData.displayName) : decision.displayName;
      if (!displayName) return { error: "missing_pupil_name", status: 409 };
      tx.update(memberRef, {
        status: "active", active: true, archived: false, displayName, studentName: displayName,
        approvedByUid: decoded.uid, approvedAt: FieldValue.serverTimestamp(),
        approvalCode: FieldValue.delete(), approvalExpiresAt: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp(),
      });
      // Preserve the original teacher-created identity as the authoritative name record.
      const origin = matches.docs.find(doc => isActivePupil(doc.data() as JoinMember));
      if (origin && !joinText(origin.data().uid)) tx.update(origin.ref, { status: "linked", active: false, archived: true, linkedToMemberId: memberId, updatedAt: FieldValue.serverTimestamp() });
      return { ok: true, action: "approve" };
    });
    return "error" in result ? json({ error: result.error }, result.status) : json(result);
  } catch (error) {
    if (error instanceof SpaceRequestRoundError || error instanceof SchoolRoomInvitationError || error instanceof SchoolPupilError) return json({ error: error.message }, error.status);
    return json({ error: "access_request_failed" }, accountErrorStatus(error) ?? 500);
  }
}
