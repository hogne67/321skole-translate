import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { NextRequest, NextResponse } from "next/server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { randomInt } from "node:crypto";
import { getAdmin } from "@/lib/firebaseAdmin";
import { getEffectiveStudentModeForAccount } from "@/lib/studentAccessMode.server";
import { isActiveSpaceMember } from "@/lib/security/spaceAccess";
import { privatePupilCodeSessionAllowed } from "@/lib/security/privatePupilCodeAccess";
import { getSpaceOwnerUid } from "@/lib/security/spaceOwnership";
import { isSpaceRoomClosed } from "@/lib/spaceRoomClosure";
import { currentSchoolPupilCodeSession, documentId, enterSchoolPupilWithCode, hasSchoolPupilCodeFormat,
  joinSchoolPupil, refreshSchoolPupilRooms, requestSchoolPupilRoom } from "@/lib/server/schoolSpacePupilCode";
import { runCapacityTransaction } from "@/lib/server/runCapacityTransaction";
import { hasCommonPupilCodeFormat } from "@/lib/server/commonPupilCode";
import { enterPrivatePupilCode, privatePupilCodeEnabled, PrivatePupilCodeError, refreshPrivatePupilRooms } from "@/lib/server/privatePupilCode";
import { evaluatePupilJoin, isActivePupil, joinText, type JoinMember } from "@/lib/spaceJoinPolicy";
import { invitationEmail, joinSchoolRoomWithAccount } from "@/lib/server/schoolRoomAccountInvitations";
import { SpaceRequestRoundError } from "@/lib/server/spaceRequestRound";
import { joinWithCommonPupilCode } from "@/lib/server/joinWithCommonPupilCode";
import { prepareRememberedPupilBrowser, setRememberedPupilBrowserCookie } from "@/lib/server/rememberedPupilBrowser";
import { parsePupilAccountProviders, schoolPupilProviderAllowed, type PupilAccountProvider } from "@/lib/security/schoolPupilProviders";

const json = (body: unknown, status = 200) => {
  const headers: Record<string, string> = { "Cache-Control": "private, no-store" };
  if (status === 503) headers["Retry-After"] = "60";
  return NextResponse.json(body, { status, headers });
};

function pupilEntryJson(result: object, status: number, browser: ReturnType<typeof prepareRememberedPupilBrowser>) {
  const { rememberedBrowserCreated, ...body } = result as { rememberedBrowserCreated?: boolean };
  const response = json(body, status);
  if (rememberedBrowserCreated && browser?.freshToken) setRememberedPupilBrowserCookie(response, browser.freshToken);
  return response;
}

type JoinReply = { error: string; pupilAccountProviders?: PupilAccountProvider[] | null } | {
  ok: true; spaceId: string; title: string; preview: boolean;
  approvalRequired?: boolean; approvalCode?: string; expired?: boolean;
  cancelled?: boolean; renewRequired?: boolean; requestState?: "rejected" | "cancelled" | "replace";
  participantId?: string; displayName?: string; currentDisplayName?: string | null;
  switchRequired?: boolean; signedInAccount?: boolean;
};

export async function POST(req: NextRequest) {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return json({ error: "unauthorized" }, 401);
  const { auth, db } = getAdmin();
  let decoded;
  try { decoded = await auth.verifyIdToken(token, true); }
  catch (accountError) { return json({ error: "unauthorized" }, (accountErrorStatus(accountError) ?? 401)); }
  try {
    const body = await req.json().catch(() => null) ?? {};
    if (body.method === "common-code") {
      const browser = prepareRememberedPupilBrowser(req, body.rememberBrowser === true);
      const result = await joinWithCommonPupilCode(db, decoded, req.headers, body, browser?.proof);
      return pupilEntryJson(result.body, result.status, browser);
    }
    if (body.refreshRooms === true) {
      const added = await runCapacityTransaction(db, tx => refreshSchoolPupilRooms(db, tx, decoded));
      const privateRoomsAdded = privatePupilCodeEnabled()
        ? await runCapacityTransaction(db, tx => refreshPrivatePupilRooms(db, tx, decoded))
        : 0;
      return json({ ok: true, added: added + privateRoomsAdded });
    }
    if (body.method === "private-code") {
      if (!privatePupilCodeEnabled()) return json({ error: "space_not_found" }, 404);
      const browser = prepareRememberedPupilBrowser(req, body.rememberBrowser === true);
      const result = await runCapacityTransaction(db, tx => enterPrivatePupilCode(db, tx, decoded, body, browser?.proof));
      return pupilEntryJson(result, "error" in result ? 403 : 200, browser);
    }
    if (body.schoolCodeSession === true) {
      const session = await runCapacityTransaction(db, tx => currentSchoolPupilCodeSession(db, tx, decoded));
      return json({ active: session !== null });
    }
    const code = joinText(body.code).toUpperCase();
    const studentCode = joinText(body.studentCode).toUpperCase();
    if (body.method === "school-code") {
      const schoolId = documentId(body.schoolId);
      if (!schoolId || !hasSchoolPupilCodeFormat(studentCode)) return json({ error: "invalid_student_code" }, 400);
      const result = await runCapacityTransaction(db, tx => enterSchoolPupilWithCode({ db, tx, schoolId, decoded, studentCode }));
      if ("error" in result) return json(result, result.error === "student_code_attempts" ? 429 : 403);
      return json(result);
    }
    if (!/^[A-Z0-9]{4,12}$/.test(code)) return json({ error: "space_not_found" }, 404);
    const accountEntry = body.method === "account";
    const schoolRoomEntry = body.method === "school-room";
    const statusOnly = body.statusOnly === true;
    const requestAccess = body.requestAccess === true;
    const newRound = !statusOnly && body.submit === true && body.newRound === true;
    let verifiedEmail = "";
    if (accountEntry) {
      if (decoded.firebase?.sign_in_provider === "anonymous") return json({ error: "account_required" }, 403);
      if (body.submit !== true && !statusOnly) return json({ error: "invalid_request" }, 400);
      const canRequestWithFeide = decoded.firebase?.sign_in_provider === "oidc.feide" && (requestAccess || statusOnly);
      const email = invitationEmail(decoded.email);
      if (email && decoded.email_verified === true) {
        const account = await auth.getUser(decoded.uid);
        if (account.disabled || !account.emailVerified || invitationEmail(account.email) !== email) {
          return json({ error: "account_email_unverified" }, 403);
        }
        verifiedEmail = email;
      } else if (!canRequestWithFeide) {
        return json({ error: "account_email_unverified" }, 403);
      }
    } else if (schoolRoomEntry) {
      if (decoded.firebase?.sign_in_provider !== "anonymous") return json({ error: "school_code_session_required" }, 403);
      if (body.submit !== true && !statusOnly) return json({ error: "invalid_request" }, 400);
    } else if (!/^[A-Z0-9]{4,12}$/.test(studentCode) && !hasCommonPupilCodeFormat(studentCode)) {
      return json({ error: "student_code_required" }, 400);
    }
    let spaceRef: FirebaseFirestore.DocumentReference | undefined;
    for (const field of ["code", "joinCode", "join.code"]) {
      const spaces = await db.collection("spaces").where(field, "==", code).limit(1).get();
      if (!spaces.empty) { spaceRef = spaces.docs[0].ref; break; }
    }
    if (!spaceRef) return json({ error: "space_not_found" }, 404);
    const uid = decoded.uid;
    const room = spaceRef;
    if (schoolRoomEntry) {
      const result = await runCapacityTransaction(db, async tx => {
        const data = (await tx.get(room)).data();
        if (!data || ![data.code, data.joinCode, data.join?.code].includes(code)) return { error: "space_not_found" } as const;
        return requestSchoolPupilRoom({ db, tx, spaceId: room.id, room: data, decoded, statusOnly, newRound });
      });
      if ("error" in result) {
        if (result.error === "space_not_found") return json(result, 404);
        return json(result, result.error === "room_closed" ? 409 : 403);
      }
      return json(result);
    }
    if (accountEntry) {
      const result = await runCapacityTransaction(db, async tx => {
        const data = (await tx.get(room)).data();
        if (!data || ![data.code, data.joinCode, data.join?.code].includes(code)) return { error: "space_not_found" } as const;
        return joinSchoolRoomWithAccount({ db, tx, spaceId: room.id, room: data, actor: decoded, email: verifiedEmail }, {
          requestAccess, statusOnly, newRound,
        });
      });
      if ("error" in result) {
        if (result.error === "space_not_found") return json(result, 404);
        if (result.error === "account_transfer_conflict" || result.error === "account_transfer_unavailable" || result.error === "room_closed") {
          return json(result, 409);
        }
        return json(result, 403);
      }
      return json(result);
    }
    const result = await runCapacityTransaction<JoinReply>(db, async tx => {
      const space = await tx.get(room);
      const data = space.data();
      if (!data || data.deletedAt || data.archived === true || data.status === "archived") return { error: "room_unavailable" } as const;
      const schoolId = documentId(data.schoolId);
      if (data.schoolId != null && (!schoolId || schoolId !== data.schoolId)) return { error: "room_unavailable" } as const;
      if (schoolId) {
        const school = (await tx.get(db.collection("schools").doc(schoolId))).data();
        if (school?.allowPupilCodeAccess === false) return { error: "school_pupil_code_disabled" } as const;
        const provider = decoded.firebase?.sign_in_provider;
        if (provider !== "anonymous" && !schoolPupilProviderAllowed(school, provider)) {
          return { error: "school_pupil_provider_disabled", pupilAccountProviders: parsePupilAccountProviders(school?.pupilAccountProviders) } as const;
        }
      }
      if (schoolId && hasSchoolPupilCodeFormat(studentCode) && body.cancel !== true) {
        return joinSchoolPupil({ db, tx, schoolId, spaceId: room.id, room: data, uid, studentCode,
          isAnonymous: decoded.firebase?.sign_in_provider === "anonymous", enter: body.submit === true || body.confirm === true });
      }
      // isOpen was a legacy admission toggle.
      const membershipRef = db.collection("spaceMembers").doc(`${room.id}_${uid}`);
      const existing = await tx.get(membershipRef);
      const existingData = existing.exists ? existing.data() as JoinMember : null;
      if (!privatePupilCodeSessionAllowed(existingData, decoded.firebase?.sign_in_provider)) {
        return { error: "access_revoked" } as const;
      }
      const matching = (await tx.get(db.collection("spaceMembers").where("studentCodeKey", "==", `${room.id}:${studentCode}`)))
        .docs.filter(doc => !doc.get("schoolPupilId"));
      // Do not create an inactive canonical pupil record for the room owner:
      // that would also revoke the owner's existing management authority.
      if (!existing.exists && getSpaceOwnerUid(data) === uid) return { error: "manager_account" };
      const pending = existing.data()?.status === "pending_approval";
      const closedRequest = existing.data()?.status === "rejected" || existing.data()?.status === "cancelled";
      const reply = { ok: true as const, spaceId: room.id, title: joinText(data.title), preview: true, approvalRequired: true };
      if (body.cancel === true) {
        if (!pending) return { error: "request_not_pending" };
        tx.update(membershipRef, { status: "cancelled", active: false, archived: true,
          approvalCode: FieldValue.delete(), approvalExpiresAt: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() });
        return { ...reply, approvalRequired: false, cancelled: true };
      }
      if (existingData && !pending && !closedRequest && !isActiveSpaceMember(existingData)) return { error: "access_revoked" } as const;
      if (isSpaceRoomClosed(data) && (!existingData || pending || closedRequest)) return { error: "room_closed" } as const;
      const decision = evaluatePupilJoin(pending || closedRequest ? null : existingData, matching.map(doc => doc.data() as JoinMember));
      if ("error" in decision) return decision;
      // A code identifies a requested pupil, but does not approve a new account.
      // Existing active memberships continue without any data migration.
      if ((!existingData || pending || closedRequest) && !decision.switchRequired) {
        const targetChanged = pending && (existingData?.participantId !== decision.participantId || existing.data()?.studentCode !== studentCode);
        if ((closedRequest || targetChanged) && body.renew !== true) {
          if (body.confirm === true) return { error: targetChanged ? "identity_conflict" : "request_closed" };
          return { ...reply, renewRequired: true, requestState: closedRequest ? existing.data()?.status as "rejected" | "cancelled" : "replace" };
        }
        const expires = existing.data()?.approvalExpiresAt;
        const expired = !(expires instanceof Timestamp) || expires.toMillis() <= Date.now();
        if (pending && !targetChanged && body.renew !== true) return { ...reply, expired, ...(!expired ? { approvalCode: joinText(existing.data()?.approvalCode) } : {}) };
        if (body.confirm !== true) return reply;
        const approvalCode = String(randomInt(100000, 1000000));
        tx.set(membershipRef, {
          spaceId: room.id, uid, participantId: decision.participantId, role: "student",
          // Do not disclose the pupil name through the requester's readable member document.
          active: false, archived: false, status: "pending_approval",
          displayName: FieldValue.delete(), studentName: FieldValue.delete(), teacherStudentId: FieldValue.delete(),
          approvedAt: FieldValue.delete(), approvedByUid: FieldValue.delete(),
          studentCode, studentCodeKey: `${room.id}:${studentCode}`, code,
          approvalCode, approvalExpiresAt: Timestamp.fromMillis(Date.now() + 15 * 60_000),
          isAnon: decoded.firebase?.sign_in_provider === "anonymous",
          requestedProvider: decoded.firebase?.sign_in_provider ?? "unknown",
          updatedAt: FieldValue.serverTimestamp(),
          ...(!existing.exists ? { createdAt: FieldValue.serverTimestamp() } : {}),
        }, { merge: true });
        return { ...reply, approvalCode, expired: false };
      }
      const pupilRecord = await tx.get(db.collection("spaceMembers").doc(`${room.id}_${decision.participantId}`));
      const pupilData = pupilRecord.data();
      // Teacher-created pupil records remain authoritative after their first access is linked.
      const displayName = pupilData?.teacherManaged === true && pupilData.participantId === decision.participantId
        ? joinText(pupilData.displayName) : decision.displayName;
      if (!displayName) return { error: "missing_pupil_name" } as const;
      if (existingData?.status === "revoked") return { error: "access_revoked" } as const;
      const response = {
        ok: true, spaceId: room.id, title: joinText(data.title), participantId: decision.participantId,
        displayName, currentDisplayName: decision.currentDisplayName,
        switchRequired: decision.switchRequired, signedInAccount: decoded.firebase?.sign_in_provider !== "anonymous",
      };
      // Preview is read-only. Switching requires a fresh guest UID after explicit confirmation.
      if (body.confirm !== true || decision.switchRequired) return { ...response, ok: true, preview: true };
      const origin = matching.find(doc => isActivePupil(doc.data() as JoinMember));
      tx.set(membershipRef, {
        spaceId: room.id, uid, participantId: decision.participantId, role: "student",
        ...(joinText(pupilRecord.data()?.teacherStudentId) ? { teacherStudentId: joinText(pupilRecord.data()?.teacherStudentId) } : {}),
        displayName, studentName: displayName,
        studentCode, studentCodeKey: `${room.id}:${studentCode}`, code,
        archived: false, active: true, status: "active", isAnon: decoded.firebase?.sign_in_provider === "anonymous",
        ...(origin && origin.id !== membershipRef.id ? { linkedFromMemberId: origin.id, linkedByStudentCode: true } : {}),
        updatedAt: FieldValue.serverTimestamp(),
        ...(!existing.exists ? { createdAt: FieldValue.serverTimestamp() } : {}),
      }, { merge: true });
      for (const access of matching) {
        if (access.id !== membershipRef.id && isActivePupil(access.data() as JoinMember) && joinText(access.data().uid)) {
          tx.update(access.ref, { displayName, studentName: displayName });
        }
      }
      if (origin && !joinText(origin.data().uid)) tx.set(origin.ref, {
        archived: true, active: false, status: "linked", linkedToMemberId: membershipRef.id,
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true });
      return { ...response, ok: true, preview: false };
    });
    if ("error" in result && result.error === "student_code_attempts") return json(result, 429);
    if ("error" in result) return json(result, ["identity_conflict", "request_not_pending", "room_closed"].includes(result.error) ? 409 : 403);
    if (!result.preview && decoded.firebase?.sign_in_provider !== "anonymous") {
      const profileRef = db.collection("users").doc(uid);
      const profile = await profileRef.get();
      if (!profile.data()?.role || profile.data()?.role === "student") await profileRef.set({
        role: "student", roles: { student: true },
        studentAccessMode: await getEffectiveStudentModeForAccount({ role: "student",
          studentAccessMode: profile.data()?.studentAccessMode,
          schoolId: profile.data()?.schoolId, schoolStatus: profile.data()?.schoolStatus }, decoded) === "self_study"
          ? "self_study" : "space_only",
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true });
    }
    return json(result);
  } catch (error) {
    if (error instanceof PrivatePupilCodeError) return json({ error: error.message }, error.status);
    if (error instanceof SpaceRequestRoundError) return json({ error: error.message }, error.status);
    return json({ error: "join_failed" }, accountErrorStatus(error) ?? 500);
  }
}
