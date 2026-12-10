import "server-only";

import type { DocumentData, DocumentSnapshot, Firestore, Transaction } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus, assertActiveProfile, isGloballyEnabled } from "@/lib/security/accountAccess.server";
import { isActiveSpaceCoTeacher, isActiveSpaceMember } from "@/lib/security/spaceAccess";
import { getSpaceAccess, hasActiveSchoolStaffAssignment } from "@/lib/security/spaceAccess.server";
import { activeSchoolEnrollment, documentId, schoolPupilRegistrationId } from "@/lib/server/schoolSpacePupilCode";
import { isParentSpaceKind } from "@/lib/spaceSharing";
import { compatibleUserProfileRole } from "@/lib/userProfileCompatibility";

export const runtime = "nodejs";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

function directPupilUid(row: DocumentSnapshot, spaceId: string, member: DocumentData) {
  const value = member.uid ?? member.userId;
  const uid = documentId(value);
  return uid && uid === value && row.id === `${spaceId}_${uid}` && member.isAnon !== true
    && member.schoolPupilCodeAccess !== true && (member.userId == null || member.userId === uid) ? uid : null;
}

async function pupilAccountUid(db: Firestore, tx: Transaction, spaceId: string, schoolId: string, row: DocumentSnapshot) {
  const member = row.data();
  if (!member) return null;
  const pupilId = documentId(member.schoolPupilId);
  if (!pupilId && member.schoolPupilId == null && member.schoolPupilSchoolId == null
    && member.schoolPupilAccountUid == null && member.schoolPupilRegistration !== true) {
    return directPupilUid(row, spaceId, member);
  }
  if (!schoolId || !pupilId || member.schoolPupilId !== pupilId || member.schoolPupilSchoolId !== schoolId) return null;

  // A school registration alone is not evidence of an account. Both room records must agree.
  const isRegistration = member.schoolPupilRegistration === true;
  const members = db.collection("spaceMembers");
  const registration = isRegistration ? row : await tx.get(members.doc(schoolPupilRegistrationId(spaceId, pupilId)));
  const enrollment = activeSchoolEnrollment(registration, schoolId, pupilId);
  const uid = documentId(enrollment?.accountUid);
  if (!enrollment || enrollment.spaceId !== spaceId || !uid || registration.get("schoolPupilAccountUid") !== uid) return null;

  const account = isRegistration ? await tx.get(members.doc(`${spaceId}_${uid}`)) : row;
  const data = account.data();
  return data && isActiveSpaceMember(data) && data.spaceId === spaceId && data.role === "student"
    && directPupilUid(account, spaceId, data) === uid && data.uid === uid && data.isAnon === false
    && data.schoolPupilRegistration !== true && data.schoolPupilCodeAccess === false
    && data.schoolPupilAccountUid === uid && data.schoolPupilSchoolId === schoolId && data.schoolPupilId === pupilId
    && data.participantId === enrollment.participantId ? uid : null;
}

export async function GET(request: Request, { params }: { params: Promise<{ spaceId: string; memberId: string }> }) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) return json({ error: "unauthorized" }, 401);
  const { spaceId, memberId } = await params;
  if (!spaceId || documentId(spaceId) !== spaceId || !/^[A-Za-z0-9_-]{1,390}$/.test(memberId)) {
    return json({ error: "invalid_request" }, 400);
  }

  try {
    const { auth, db } = getAdmin();
    const actor = await auth.verifyIdToken(token, true);
    if (actor.firebase?.sign_in_provider === "anonymous") return json({ error: "forbidden" }, 403);
    const result = await db.runTransaction(async tx => {
      const { space, profile, owner, active, member } = await getSpaceAccess(db, spaceId, actor.uid, tx, actor);
      assertActiveProfile(profile, actor);
      const coTeacher = active && member?.uid === actor.uid && member.spaceId === spaceId && isActiveSpaceCoTeacher(member);
      if (!space || space.deletedAt || isParentSpaceKind(space.kind) || !profile
        || compatibleUserProfileRole(profile) !== "teacher" || (!owner && !coTeacher)) return { status: 403 } as const;
      const schoolId = documentId(space.schoolId);
      if (space.schoolId != null && (!schoolId || space.schoolId !== schoolId)) return { status: 403 } as const;
      // getSpaceAccess checks co-teachers against the school. Check the owner as well.
      if (schoolId && owner) {
        const [school, assignment] = await tx.getAll(db.doc(`schools/${schoolId}`), db.doc(`schools/${schoolId}/members/${actor.uid}`));
        if (school.get("status") !== "active" || !hasActiveSchoolStaffAssignment(schoolId, actor.uid, profile, assignment.data())) {
          return { status: 403 } as const;
        }
      }

      const row = await tx.get(db.doc(`spaceMembers/${memberId}`));
      const pupil = row.data();
      if (!pupil || pupil.spaceId !== spaceId || pupil.role !== "student" || !isActiveSpaceMember(pupil)) {
        return { status: 404 } as const;
      }
      const uid = await pupilAccountUid(db, tx, spaceId, schoolId, row);
      if (!uid) return { uid: null };
      const pupilProfile = (await tx.get(db.doc(`users/${uid}`))).data();
      return { uid: pupilProfile && isGloballyEnabled(pupilProfile) && compatibleUserProfileRole(pupilProfile) === "student" ? uid : null };
    }, { readOnly: true });
    if ("status" in result) return json({ error: result.status === 403 ? "forbidden" : "member_not_found" }, result.status);
    if (!result.uid) return json({ email: null });

    const account = await auth.getUser(result.uid).catch((error: unknown) => {
      if (error && typeof error === "object" && "code" in error && error.code === "auth/user-not-found") return null;
      throw error;
    });
    return json({ email: account && !account.disabled && account.emailVerified ? account.email ?? null : null });
  } catch (error) {
    const status = accountErrorStatus(error) ?? 503;
    return json({ error: status === 401 ? "unauthorized" : status === 403 ? "forbidden" : "unavailable" }, status);
  }
}
