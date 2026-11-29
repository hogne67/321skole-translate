import "server-only";
import { isGloballyEnabled } from "./accountAccess.server";
import type { DecodedIdToken } from "firebase-admin/auth";
import type { Firestore, Transaction } from "firebase-admin/firestore";
import { isActiveSpaceMember, isCurrentSpaceSubstitute, isSchoolSpace, isSpaceStaffMember, isSpaceTeachingMember } from "./spaceAccess";
import { hasSpaceOwnerAccess } from "./spaceOwnership";
import { schoolAllowsPupilMembership } from "./schoolPupilAccess.server";
import { isSpaceRoomClosed } from "../spaceRoomClosure";

type SpaceAccessActor = Pick<DecodedIdToken, "uid" | "firebase">;

function actorProvider(uid: string, actor?: SpaceAccessActor) {
  return actor?.uid === uid ? actor.firebase?.sign_in_provider : undefined;
}

export function hasActiveSchoolStaffAssignment(
  schoolId: string,
  uid: string,
  profile: Record<string, unknown> | undefined,
  member: Record<string, unknown> | undefined,
): boolean {
  const role = member?.role;
  return isGloballyEnabled(profile) && profile?.schoolId === schoolId && profile.schoolStatus === "active"
    && (role === "school_teacher" || role === "school_admin") && profile.schoolRole === role
    && member?.uid === uid && (member.schoolId === undefined || member.schoolId === schoolId)
    && member.status === "active";
}

async function schoolAllowsStaffMembership(
  read: (path: string) => Promise<FirebaseFirestore.DocumentSnapshot>,
  uid: string,
  space: Record<string, unknown> | undefined,
  member: Record<string, unknown> | undefined,
  profile: Record<string, unknown> | undefined,
): Promise<boolean> {
  const schoolId = space?.schoolId;
  if (schoolId == null || !isSpaceStaffMember(member) || hasSpaceOwnerAccess(space, uid, member)) return true;
  if (typeof schoolId !== "string" || !schoolId || schoolId.trim() !== schoolId || schoolId.includes("/")) return false;
  if (!isSchoolSpace(space, schoolId)) return true;
  if (profile?.schoolId !== schoolId || profile.schoolStatus !== "active") return false;

  const [school, assignment] = await Promise.all([read(`schools/${schoolId}`), read(`schools/${schoolId}/members/${uid}`)]);
  return school.get("status") === "active" && hasActiveSchoolStaffAssignment(schoolId, uid, profile, assignment.data());
}

export async function getActiveSpaceMembership(db: Firestore, spaceId: string, uid: string, transaction?: Transaction, actor?: SpaceAccessActor) {
  const read = (path: string) => transaction ? transaction.get(db.doc(path)) : db.doc(path).get();
  const profile = (await read(`users/${uid}`)).data();
  if (!isGloballyEnabled(profile)) return { ok: false, participantId: uid, roomClosed: false };
  const canonical = await read(`spaceMembers/${spaceId}_${uid}`);
  // A tombstone is authoritative; a stale legacy access must not undo revocation.
  if (canonical.exists) {
    const data = canonical.data();
    let ok = isActiveSpaceMember(data);
    const space = ok ? (await read(`spaces/${spaceId}`)).data() : undefined;
    if (ok && (data?.role === "student" || isSpaceStaffMember(data))) {
      ok = await schoolAllowsStaffMembership(read, uid, space, data, profile)
        && await schoolAllowsPupilMembership(db, space?.schoolId, data, actorProvider(uid, actor), transaction);
    }
    return { ok, participantId: typeof data?.participantId === "string" ? data.participantId : uid, roomClosed: isSpaceRoomClosed(space) };
  }
  // Firebase rules use the canonical key. Legacy rows must not grant extra API access.
  return { ok: false, participantId: uid, roomClosed: false };
}

export async function getSpaceAccess(db: Firestore, spaceId: string, uid: string, transaction?: Transaction, actor?: SpaceAccessActor) {
  const read = (path: string) => transaction ? transaction.get(db.doc(path)) : db.doc(path).get();
  const [spaceSnap, profileSnap, memberSnap] = await Promise.all([
    read(`spaces/${spaceId}`), read(`users/${uid}`), read(`spaceMembers/${spaceId}_${uid}`),
  ]);
  const space = spaceSnap.data();
  const profile = profileSnap.data();
  const member = memberSnap.data();
  const enabled = isGloballyEnabled(profile);
  const active = enabled && isActiveSpaceMember(member)
    && await schoolAllowsStaffMembership(read, uid, space, member, profile)
    && await schoolAllowsPupilMembership(db, space?.schoolId, member, actorProvider(uid, actor), transaction);
  const admin = enabled && (profile?.role === "admin" || profile?.roles?.admin === true);
  const owner = enabled && hasSpaceOwnerAccess(space, uid, memberSnap.exists ? member : null);
  const schoolId = member?.substituteSchoolId;
  let substitute = false;
  if (enabled && isCurrentSpaceSubstitute(member) && member?.uid === uid && member?.spaceId === spaceId &&
      typeof schoolId === "string" && !!schoolId && !schoolId.includes("/") && isSchoolSpace(space, schoolId) &&
      profile?.role === "teacher" && profile.schoolId === schoolId && profile.schoolRole === "school_teacher" &&
      profile.schoolStatus === "active") {
    const [school, assignment] = await Promise.all([read(`schools/${schoolId}`), read(`schools/${schoolId}/members/${uid}`)]);
    substitute = school.get("status") === "active" && assignment.get("uid") === uid &&
      (assignment.get("schoolId") === undefined || assignment.get("schoolId") === schoolId) && assignment.get("role") === "school_teacher" &&
      assignment.get("status") === "active" && isCurrentSpaceSubstitute(member);
  }
  // School administration does not grant access to teaching or pupil content.
  const canTeach = !!space && enabled && (admin || owner || (active && isSpaceTeachingMember(member)));
  return { exists: !!space, space, profile, member, active, owner, canTeach, substitute,
    canRead: !!space && (canTeach || active), participantId: active && typeof member?.participantId === "string" ? member.participantId : uid };
}

export function submissionBelongsToPath(data: Record<string, unknown>, spaceId: string, assignmentId: string): boolean {
  // Older nested submissions omit these redundant fields; explicit mismatches are never accepted.
  return (!('spaceId' in data) || data.spaceId === spaceId) &&
    (!('assignmentId' in data) || data.assignmentId === assignmentId);
}

export function ownsSpaceSubmission(data: Record<string, unknown>, uid: string, participantId: string): boolean {
  return data.uid === uid || data.userId === uid || data.studentUid === uid ||
    data.participantId === participantId || data.studentUid === participantId;
}
