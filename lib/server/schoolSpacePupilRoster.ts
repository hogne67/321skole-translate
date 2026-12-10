import "server-only";
import { assertRequestMutationsOpen, assertRequestRound, closeRequestRound, type RequestRoundExpectation } from "./spaceRequestRound";

import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from "node:crypto";
import { FieldValue, Timestamp, type Firestore, type Transaction } from "firebase-admin/firestore";
import { isAccountSpacePupil, isActiveSpaceCoTeacher, isActiveSpaceMember, isSchoolSpace } from "@/lib/security/spaceAccess";
import { getSpaceAccess } from "@/lib/security/spaceAccess.server";
import { getSpaceJoinCode, normalizeSpaceCode } from "@/lib/spaceCode";
import { validSubmissionPart } from "@/lib/security/studentSubmissionPolicy";
import { joinText } from "@/lib/spaceJoinPolicy";
import { isSpaceRoomArchived, isSpaceRoomClosed } from "@/lib/spaceRoomClosure";
import { runCapacityTransaction } from "@/lib/server/runCapacityTransaction";
import { findCommonPupilCode, pupilCodeForIssue, registerExistingCommonPupilCode, registerNewCommonPupilCode, reserveCommonPupilCode } from "./commonPupilCode";
import { PrivatePupilCodeError, privatePupilCodeEnabled, readPrivatePupilPrintCodes } from "./privatePupilCode";
import {
  activeSchoolEnrollment, availableSchoolRoom, createSchoolPupilCode, documentId, hasSchoolPupilCodeFormat,
  schoolPupilCodeHash, schoolPupilRegistrationId, schoolPupilRoomRequests,
} from "@/lib/server/schoolSpacePupilCode";

export class SchoolPupilError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

type RoomActor = {
  db: Firestore;
  uid: string;
  spaceId: string;
};

type SchoolRoomTeacher = RoomActor & { schoolId: string };

function cleanName(value: unknown, limit: number) {
  return joinText(value).replace(/\s+/g, " ").slice(0, limit).trim();
}

function pupilNames(fullValue: unknown, displayValue: unknown) {
  const fullName = cleanName(fullValue, 160);
  if (!fullName) throw new SchoolPupilError("pupil_full_name_required");
  const displayName = cleanName(displayValue, 80) || fullName.split(" ")[0];
  if (fullName.includes(" ") && fullName.toLowerCase() === displayName.toLowerCase()) {
    throw new SchoolPupilError("pupil_display_name_required");
  }
  return { fullName, displayName };
}

function roomParticipant(row: FirebaseFirestore.DocumentSnapshot) {
  return joinText(row.get("participantId")) || joinText(row.get("uid")) || joinText(row.get("userId")) || row.id;
}

function setSchoolRoomRegistration(a: RoomActor, tx: Transaction, registration: FirebaseFirestore.DocumentSnapshot,
  participantId: string, identity: FirebaseFirestore.DocumentData) {
  tx.set(registration.ref, {
    spaceId: a.spaceId, participantId, role: "student", ...identity,
    schoolPupilRegistration: true, teacherManaged: true, isAnon: true,
    active: true, archived: false, status: "active",
    ...(!registration.exists ? { createdAt: identity.updatedAt, createdByUid: a.uid } : {}),
  }, { merge: true });
}

async function authorizeSchoolRoomTeacher(
  a: RoomActor,
  tx: Transaction,
  options: { schoolId?: string; allowCoTeacher?: boolean },
) {
  const current = await getSpaceAccess(a.db, a.spaceId, a.uid, tx);
  const schoolId = documentId(current.space?.schoolId);
  const member = current.member;
  const coTeacher = options.allowCoTeacher && current.active && member?.uid === a.uid && member?.spaceId === a.spaceId
    && isActiveSpaceCoTeacher(member) && isSchoolSpace(current.space, schoolId);
  const role = current.profile?.schoolRole;
  if ((!current.owner && !coTeacher) || !schoolId || current.space?.schoolId !== schoolId
    || (options.schoolId !== undefined && options.schoolId !== schoolId)
    || current.profile?.role !== "teacher" || current.profile.schoolId !== schoolId
    || current.profile.schoolStatus !== "active" || (role !== "school_teacher" && role !== "school_admin")) {
    throw new SchoolPupilError("pupil_forbidden", 403);
  }
  const school = a.db.collection("schools").doc(schoolId);
  const [schoolDoc, teacher] = await Promise.all([
    tx.get(school),
    tx.get(school.collection("members").doc(a.uid)),
  ]);
  if (!schoolDoc.exists || (!current.owner && schoolDoc.get("status") !== "active")
    || teacher.get("uid") !== a.uid || teacher.get("status") !== "active" || teacher.get("role") !== role
    || (teacher.get("schoolId") !== undefined && teacher.get("schoolId") !== schoolId)) {
    throw new SchoolPupilError("pupil_forbidden", 403);
  }
  if (!availableSchoolRoom(current.space ?? undefined)) throw new SchoolPupilError("pupil_room_unavailable", 409);
  return { school, schoolId, schoolActive: schoolDoc.get("status") === "active",
    pupilCodesAllowed: schoolDoc.get("allowPupilCodeAccess") !== false,
    roomClosed: isSpaceRoomClosed(current.space), roomArchived: isSpaceRoomArchived(current.space) };
}

async function readTarget(a: SchoolRoomTeacher, tx: Transaction, targetId: string) {
  const row = await tx.get(a.db.collection("spaceMembers").doc(targetId));
  if (row.get("spaceId") !== a.spaceId || row.get("role") !== "student" || !isActiveSpaceMember(row.data())) {
    throw new SchoolPupilError("pupil_not_found", 404);
  }
  return row;
}

async function activeRegistration(a: SchoolRoomTeacher, tx: Transaction, pupilId: string, target: FirebaseFirestore.DocumentSnapshot) {
  const registration = await tx.get(a.db.collection("spaceMembers").doc(schoolPupilRegistrationId(a.spaceId, pupilId)));
  if (!isActiveSpaceMember(registration.data()) || registration.get("participantId") !== roomParticipant(target)
    || registration.get("schoolPupilSchoolId") !== a.schoolId || registration.get("schoolPupilId") !== pupilId) {
    throw new SchoolPupilError("pupil_not_found", 404);
  }
  return registration;
}

async function readActiveSchoolPupil(
  a: SchoolRoomTeacher,
  tx: Transaction,
  school: FirebaseFirestore.DocumentReference,
  target: FirebaseFirestore.DocumentSnapshot | null,
) {
  const pupilId = documentId(target?.get("schoolPupilId"));
  if (!target || !pupilId) throw new SchoolPupilError("pupil_not_found", 404);
  const registration = await activeRegistration(a, tx, pupilId, target);
  const pupil = await tx.get(school.collection("spacePupils").doc(pupilId));
  if (!pupil.exists) throw new SchoolPupilError("pupil_not_found", 404);
  return { pupil, registration };
}

function removedAccountRegistration(a: SchoolRoomTeacher, registration: FirebaseFirestore.DocumentSnapshot, pupilId: string) {
  const accountUid = documentId(registration.get("schoolPupilAccountUid"));
  const participantId = registration.get("participantId");
  if (!accountUid || registration.get("schoolPupilAccountUid") !== accountUid || !validSubmissionPart(participantId)
    || registration.id !== schoolPupilRegistrationId(a.spaceId, pupilId) || registration.get("spaceId") !== a.spaceId
    || registration.get("schoolPupilId") !== pupilId || registration.get("schoolPupilSchoolId") !== a.schoolId
    || registration.get("schoolPupilRegistration") !== true || registration.get("role") !== "student"
    || registration.get("status") !== "removed" || registration.get("active") !== false
    || registration.get("archived") !== true || !(registration.get("removedAt") instanceof Timestamp)
    || !documentId(registration.get("removedByUid"))) return null;
  return { accountUid, participantId };
}

async function restoreSchoolPupilAccount(
  a: SchoolRoomTeacher, tx: Transaction, registration: FirebaseFirestore.DocumentSnapshot, pupilId: string,
) {
  const identity = removedAccountRegistration(a, registration, pupilId);
  if (!identity || identity.accountUid === a.uid) throw new SchoolPupilError("pupil_account_restore_unavailable", 409);
  const { accountUid, participantId } = identity;
  const members = a.db.collection("spaceMembers");
  const [account, roomMembers] = await Promise.all([
    tx.get(members.doc(`${a.spaceId}_${accountUid}`)),
    tx.get(members.where("spaceId", "==", a.spaceId).where("participantId", "==", participantId)),
  ]);
  const removedAt = account.get("removedAt");
  if (account.get("uid") !== accountUid || (account.get("userId") !== undefined && account.get("userId") !== accountUid)
    || account.get("spaceId") !== a.spaceId || account.get("role") !== "student"
    || account.get("schoolPupilId") !== pupilId || account.get("schoolPupilSchoolId") !== a.schoolId
    || account.get("schoolPupilAccountUid") !== accountUid || account.get("participantId") !== participantId
    || account.get("schoolPupilRegistration") === true || account.get("schoolPupilCodeAccess") !== false
    || account.get("isAnon") !== false || account.get("status") !== "removed"
    || account.get("active") !== false || account.get("archived") !== true
    || !(removedAt instanceof Timestamp) || !removedAt.isEqual(registration.get("removedAt"))
    || account.get("removedByUid") !== registration.get("removedByUid")
    || roomMembers.docs.some(row => isActiveSpaceMember(row.data()))) {
    throw new SchoolPupilError("pupil_account_restore_unavailable", 409);
  }
  const updatedAt = FieldValue.serverTimestamp();
  const restored = {
    status: "active", active: true, archived: false, updatedAt,
    removedAt: FieldValue.delete(), removedByUid: FieldValue.delete(),
  };
  // Restore the two authoritative rows only. Historical code-session rows stay revoked.
  tx.update(registration.ref, restored);
  tx.update(account.ref, restored);
  tx.create(a.db.collection("teacherRosterAudit").doc(), {
    action: "restore_school_pupil_account", actorUid: a.uid, schoolId: a.schoolId,
    spaceId: a.spaceId, schoolPupilId: pupilId, createdAt: updatedAt,
  });
  return { restored: true };
}

export async function readSchoolPupilRoster(a: SchoolRoomTeacher, requestedMember: string | null) {
  return runCapacityTransaction(a.db, async tx => {
    const { school, schoolActive, pupilCodesAllowed } = await authorizeSchoolRoomTeacher(a, tx, { schoolId: a.schoolId });
    if (requestedMember !== null) {
      const memberId = documentId(requestedMember);
      if (!memberId) throw new SchoolPupilError("pupil_not_found", 404);
      const target = await readTarget(a, tx, memberId);
      const { pupil } = await readActiveSchoolPupil(a, tx, school, target);
      return { pupil: { fullName: pupil.get("fullName"), displayName: pupil.get("displayName") } };
    }

    const [pupils, registrations, rooms] = await Promise.all([
      tx.get(school.collection("spacePupils")),
      tx.get(a.db.collection("spaceMembers").where("schoolPupilSchoolId", "==", a.schoolId)
        .where("schoolPupilRegistration", "==", true)),
      tx.get(a.db.collection("spaces").where("schoolId", "==", a.schoolId)),
    ]);
    const titles = new Map(rooms.docs.filter(room => availableSchoolRoom(room.data())).map(room => [room.id, joinText(room.get("title"))]));
    const roomsByPupil = new Map<string, { spaceId: string; title: string; displayName: string }[]>();
    const accountRestorations = new Set<string>();
    for (const registration of registrations.docs) {
      const data = registration.data();
      if (schoolActive && removedAccountRegistration(a, registration, data.schoolPupilId)) accountRestorations.add(data.schoolPupilId);
      const title = titles.get(data.spaceId);
      if (title === undefined || !isActiveSpaceMember(data)) continue;
      const pupilRooms = roomsByPupil.get(data.schoolPupilId) ?? [];
      pupilRooms.push({ spaceId: data.spaceId, title, displayName: joinText(data.displayName) });
      roomsByPupil.set(data.schoolPupilId, pupilRooms);
    }
    return {
      students: pupils.docs.filter(pupil => pupilCodesAllowed || accountRestorations.has(pupil.id)).map(pupil => ({
        id: pupil.id, sourceMemberId: pupil.id, fullName: joinText(pupil.get("fullName")),
        displayName: joinText(pupil.get("displayName")), spaces: roomsByPupil.get(pupil.id) ?? [],
        ...(accountRestorations.has(pupil.id) ? { restoreAccount: true } : {}),
      })).sort((a, b) => a.fullName.localeCompare(b.fullName)),
    };
  });
}

function schoolPupilCodeKey() {
  const stored = process.env.SCHOOL_PUPIL_CODE_ENCRYPTION_KEY ?? "";
  const key = Buffer.from(stored, "base64");
  return key.length === 32 && key.toString("base64") === stored ? key : null;
}

function codeEncryptionContext(schoolId: string, pupilId: string, hash: string) {
  return Buffer.from(JSON.stringify(["school-pupil-code", schoolId, pupilId, hash]));
}

function readEncryptedCode(pupil: FirebaseFirestore.DocumentSnapshot, schoolId: string) {
  const stored: unknown = pupil.get("encryptedCode");
  if (stored === undefined) return null;
  try {
    const key = schoolPupilCodeKey();
    if (!key || typeof stored !== "string" || !stored.startsWith("v1.")) throw new Error();
    const hash = joinText(pupil.get("codeHash"));
    const bytes = Buffer.from(stored.slice(3), "base64");
    const decrypt = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12), { authTagLength: 16 });
    decrypt.setAAD(codeEncryptionContext(schoolId, pupil.id, hash));
    decrypt.setAuthTag(bytes.subarray(12, 28));
    const code = Buffer.concat([decrypt.update(bytes.subarray(28)), decrypt.final()]).toString("utf8");
    if (!hasSchoolPupilCodeFormat(code) || schoolPupilCodeHash(schoolId, code) !== hash) throw new Error();
    return code;
  } catch {
    throw new SchoolPupilError("pupil_code_read_failed", 503);
  }
}

type PrintedPupilCode = { id: string; name: string; studentCode: string } & (
  | { kind: "room" }
  | { kind: "school"; commonCodeReady?: boolean }
  | { kind: "private"; teacherId: string; commonCodeReady: boolean }
);

export async function readRoomPupilPrintCodes(a: RoomActor) {
  return runCapacityTransaction(a.db, async tx => {
    const access = await getSpaceAccess(a.db, a.spaceId, a.uid, tx);
    const room = access.space;
    if (!room) throw new SchoolPupilError("pupil_room_unavailable", 404);
    if (!access.canTeach) throw new SchoolPupilError("pupil_forbidden", 403);
    const roomCode = getSpaceJoinCode(room);
    if (!availableSchoolRoom(room) || isSpaceRoomArchived(room) || !roomCode) {
      throw new SchoolPupilError("pupil_room_unavailable", 409);
    }
    const schoolId = documentId(room.schoolId);
    if (room.schoolId != null && (!schoolId || schoolId !== room.schoolId)) throw new SchoolPupilError("pupil_room_unavailable", 409);
    const roomInfo = { title: joinText(room.title) || "Space", roomCode, schoolId: schoolId || null };
    const students: PrintedPupilCode[] = [];
    let schoolCodes: "available" | "disabled" | "restricted" = "available";
    let unavailableSchoolCodes = 0;

    if (schoolId) {
      const school = await tx.get(a.db.collection("schools").doc(schoolId));
      if (!school.exists) throw new SchoolPupilError("pupil_room_unavailable", 409);
      if (school.get("allowPupilCodeAccess") === false) {
        return { room: roomInfo, students, schoolCodes: "disabled", unavailableSchoolCodes };
      }
    }

    const roomMembers = await tx.get(a.db.collection("spaceMembers").where("spaceId", "==", a.spaceId));
    const accountParticipants = new Set<string>();
    for (const member of roomMembers.docs) {
      const data = member.data();
      if (isActiveSpaceMember(data) && isAccountSpacePupil(data)) accountParticipants.add(roomParticipant(member));
    }
    const schoolParticipants = new Set<string>();
    const schoolRegistrations = new Map<string, FirebaseFirestore.QueryDocumentSnapshot>();
    for (const member of roomMembers.docs) {
      const pupilId = documentId(member.get("schoolPupilId"));
      if (!schoolId || !pupilId || member.get("schoolPupilSchoolId") !== schoolId
        || member.get("schoolPupilRegistration") !== true || member.id !== schoolPupilRegistrationId(a.spaceId, pupilId)) continue;
      schoolParticipants.add(roomParticipant(member));
      const enrollment = activeSchoolEnrollment(member, schoolId, pupilId);
      if (enrollment && !enrollment.accountUid && !member.get("schoolPupilAccountUid")
        && !accountParticipants.has(roomParticipant(member))) {
        schoolRegistrations.set(pupilId, member);
      }
    }

    if (schoolRegistrations.size > 0) {
      try {
        // Use the same owner and active-school checks as revealing a single code.
        const { school } = await authorizeSchoolRoomTeacher(a, tx, { schoolId });
        const pupils = await tx.getAll(...Array.from(schoolRegistrations.keys(), id => school.collection("spacePupils").doc(id)));
        const schoolRows = await Promise.all(pupils.map(async (pupil): Promise<PrintedPupilCode | null> => {
          const member = schoolRegistrations.get(pupil.id)!;
          const studentCode = pupil.exists ? readEncryptedCode(pupil, schoolId) : null;
          if (!studentCode) return null;
          const common = process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED === "true"
            ? await findCommonPupilCode(a.db, tx, studentCode) : null;
          const commonCodeReady = common?.kind === "school" && common.scopeId === schoolId;
          return {
            id: member.id, name: joinText(pupil.get("displayName")) || joinText(member.get("displayName")),
            studentCode, kind: "school", ...(commonCodeReady ? { commonCodeReady } : {}),
          };
        }));
        students.push(...schoolRows.filter(row => row !== null));
        unavailableSchoolCodes = pupils.length - students.length;
      } catch (error) {
        if (!(error instanceof SchoolPupilError) || error.status !== 403) throw error;
        schoolCodes = "restricted";
      }
    }

    const privateParticipants = new Set<string>();
    if (!schoolId && access.owner && privatePupilCodeEnabled()) {
      const eligibleMembers = roomMembers.docs.filter(member => !accountParticipants.has(roomParticipant(member)));
      const rows = await readPrivatePupilPrintCodes(a.db, tx, a.uid, a.spaceId, eligibleMembers).catch(error => {
        if (error instanceof PrivatePupilCodeError) throw new SchoolPupilError(error.message, error.status);
        throw error;
      });
      const printedPupils = new Set<string>();
      for (const { participantId, pupilId, ...row } of rows) {
        privateParticipants.add(participantId);
        if (printedPupils.has(pupilId)) continue;
        printedPupils.add(pupilId);
        students.push({ ...row, kind: "private" });
      }
    }

    const legacyKeys = new Set<string>();
    for (const member of roomMembers.docs) {
      const data = member.data();
      const participantId = roomParticipant(member);
      if (data.role !== "student" || !isActiveSpaceMember(data) || data.schoolPupilId || data.schoolPupilAccountUid
        || schoolParticipants.has(participantId) || privateParticipants.has(participantId) || accountParticipants.has(participantId)) continue;
      const studentCode = normalizeSpaceCode(joinText(data.studentCode));
      const key = joinText(data.participantId) || studentCode;
      if (!/^[A-Z0-9]{4,12}$/.test(studentCode) || data.studentCodeKey !== a.spaceId + ":" + studentCode
        || (schoolId && hasSchoolPupilCodeFormat(studentCode)) || legacyKeys.has(key)) continue;
      legacyKeys.add(key);
      students.push({ id: member.id, name: joinText(data.displayName), studentCode, kind: "room" });
    }

    return { room: roomInfo, students, schoolCodes, unavailableSchoolCodes };
  });
}

async function freshCode(tx: Transaction, school: FirebaseFirestore.DocumentReference, pupilId: string) {
  const key = schoolPupilCodeKey();
  if (!key) throw new SchoolPupilError("pupil_code_unavailable", 503);
  for (let attempt = 0; attempt < 4; attempt++) {
    const value = pupilCodeForIssue(createSchoolPupilCode());
    const hash = schoolPupilCodeHash(school.id, value);
    const ref = school.collection("spacePupilCodes").doc(hash);
    if ((await tx.get(ref)).exists) continue;
    const reservation = await reserveCommonPupilCode(school.firestore, tx, value);
    if (!reservation) continue;
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(codeEncryptionContext(school.id, pupilId, hash));
    const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
    const encryptedCode = "v1." + Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64");
    return { value, hash, ref, reservation, encryptedCode };
  }
  throw new SchoolPupilError("pupil_code_unavailable", 503);
}

type SchoolPupilInput = {
  action?: unknown;
  sourceMemberId?: unknown;
  targetMemberId?: unknown;
  fullName?: unknown;
  displayName?: unknown;
};

export async function rotateSchoolPupilCode(a: RoomActor, targetMemberId: unknown) {
  const targetId = documentId(targetMemberId);
  if (!targetId) throw new SchoolPupilError("pupil_not_found", 404);
  return runCapacityTransaction(a.db, async tx => {
    const { school, schoolId, pupilCodesAllowed } = await authorizeSchoolRoomTeacher(a, tx, { allowCoTeacher: true });
    if (!pupilCodesAllowed) throw new SchoolPupilError("school_pupil_code_disabled", 403);
    const roomTeacher = { ...a, schoolId };
    const target = await readTarget(roomTeacher, tx, targetId);
    const { pupil, registration } = await readActiveSchoolPupil(roomTeacher, tx, school, target);
    if (registration.get("schoolPupilAccountUid")) throw new SchoolPupilError("school_pupil_account_required", 403);
    const memberships = await tx.get(a.db.collection("spaceMembers").where("schoolPupilId", "==", pupil.id)
      .where("schoolPupilSchoolId", "==", schoolId));
    if (memberships.docs.some(row => row.get("spaceId") === a.spaceId && isActiveSpaceMember(row.data()) && isAccountSpacePupil(row.data()))) {
      throw new SchoolPupilError("school_pupil_account_required", 403);
    }
    const hashedCode = joinText(pupil.get("codeHash"));
    const code = await freshCode(tx, school, pupil.id);
    const updatedAt = FieldValue.serverTimestamp();
    tx.create(code.ref, { pupilId: pupil.id });
    const commonCodeReady = registerNewCommonPupilCode(tx, code.reservation, {
      kind: "school", scopeId: schoolId, scopedHash: code.hash,
    });
    if (/^[0-9a-f]{64}$/.test(hashedCode)) tx.delete(school.collection("spacePupilCodes").doc(hashedCode));
    tx.update(pupil.ref, { codeHash: code.hash, encryptedCode: code.encryptedCode, updatedAt });
    for (const member of memberships.docs) {
      if (member.get("schoolPupilCodeAccess") === true && isActiveSpaceMember(member.data())) {
        tx.update(member.ref, { status: "school_code_rotated", active: false, archived: true, updatedAt });
      }
    }
    tx.create(a.db.collection("teacherRosterAudit").doc(), {
      action: "rotate_school_pupil_code", actorUid: a.uid, schoolId, spaceId: a.spaceId,
      schoolPupilId: pupil.id, createdAt: updatedAt,
    });
    return { studentCode: code.value, displayName: joinText(pupil.get("displayName")), ...(commonCodeReady ? { commonCodeReady } : {}) };
  });
}

export async function decideSchoolPupilRoomRequest(a: RoomActor, tx: Transaction, pupilId: string, action: "approve" | "reject", expected: RequestRoundExpectation | null) {
  const { school, schoolId, schoolActive, pupilCodesAllowed, roomClosed } = await authorizeSchoolRoomTeacher(a, tx, {});
  const ref = schoolPupilRoomRequests(a.db, a.spaceId).doc(pupilId);
  const request = await tx.get(ref);
  if (request.get("schoolId") !== schoolId) {
    throw new SchoolPupilError("request_unavailable", 409);
  }
  assertRequestRound(request.data(), expected);
  assertRequestMutationsOpen();
  const updatedAt = FieldValue.serverTimestamp();
  if (action === "reject") {
    tx.set(ref, closeRequestRound(request.data(), "rejected"));
    return { ok: true, action };
  }
  if (roomClosed) throw new SchoolPupilError("room_closed", 409);
  if (!schoolActive || !pupilCodesAllowed) throw new SchoolPupilError("school_pupil_code_disabled", 403);
  const [pupil, registration] = await tx.getAll(school.collection("spacePupils").doc(pupilId),
    a.db.doc(`spaceMembers/${schoolPupilRegistrationId(a.spaceId, pupilId)}`));
  const displayName = joinText(pupil.get("displayName"));
  const codeHash = joinText(pupil.get("codeHash"));
  if (!displayName || !codeHash || request.get("codeHash") !== codeHash) throw new SchoolPupilError("request_expired", 409);
  assertRequestRound(request.data(), expected);
  assertRequestMutationsOpen();
  if (registration.exists) {
    const current = activeSchoolEnrollment(registration, schoolId, pupilId);
    if (!current || current.accountUid) throw new SchoolPupilError("request_unavailable", 409);
  } else {
    setSchoolRoomRegistration(a, tx, registration, "participant_" + randomUUID(), {
      schoolPupilId: pupilId, schoolPupilSchoolId: schoolId, teacherStudentId: pupilId,
      displayName, studentName: displayName, updatedAt, approvedByUid: a.uid, approvedAt: updatedAt,
    });
  }
  tx.set(ref, closeRequestRound(request.data(), "approved"));
  return { ok: true, action };
}

export async function writeSchoolPupil(
  a: SchoolRoomTeacher,
  body: SchoolPupilInput,
  checkTeacherCapacity: (tx: Transaction) => Promise<FirebaseFirestore.DocumentReference>,
) {
  const targetId = documentId(body.targetMemberId);
  const sourceId = documentId(body.sourceMemberId);
  const action = body.action;
  if ((body.targetMemberId && !targetId) || (body.sourceMemberId && !sourceId)
    || (action !== undefined && action !== "rename" && action !== "reveal_code")) {
    throw new SchoolPupilError("pupil_invalid_request");
  }
  return runCapacityTransaction(a.db, async tx => {
    const { school, schoolActive, pupilCodesAllowed, roomClosed, roomArchived } = await authorizeSchoolRoomTeacher(a, tx, { schoolId: a.schoolId });
    if (roomArchived && action !== "reveal_code") throw new SchoolPupilError("room_archived", 409);
    if (roomClosed && action === undefined) throw new SchoolPupilError("room_closed", 409);
    if (!pupilCodesAllowed && action !== "rename" && (action === "reveal_code" || !sourceId || targetId)) {
      throw new SchoolPupilError("school_pupil_code_disabled", 403);
    }
    const target = targetId ? await readTarget(a, tx, targetId) : null;
    if (action === "rename" || action === "reveal_code") {
      const { pupil, registration } = await readActiveSchoolPupil(a, tx, school, target);
      if (action === "reveal_code") {
        if (registration.get("schoolPupilAccountUid")) throw new SchoolPupilError("school_pupil_account_required", 403);
        const studentCode = readEncryptedCode(pupil, school.id);
        const commonCodeReady = studentCode ? await registerExistingCommonPupilCode(a.db, tx, studentCode, {
          kind: "school", scopeId: school.id, scopedHash: joinText(pupil.get("codeHash")),
        }, pupil.id) : false;
        return { studentCode, displayName: joinText(pupil.get("displayName")), ...(commonCodeReady ? { commonCodeReady } : {}) };
      }
      const memberships = await tx.get(a.db.collection("spaceMembers").where("schoolPupilId", "==", pupil.id)
        .where("schoolPupilSchoolId", "==", a.schoolId));
      const updatedAt = FieldValue.serverTimestamp();
      const names = pupilNames(body.fullName, body.displayName);
      tx.update(pupil.ref, { ...names, updatedAt });
      for (const member of memberships.docs) {
        tx.update(member.ref, { displayName: names.displayName, studentName: names.displayName, updatedAt });
      }
      return { pupil: names };
    }

    if (target && isAccountSpacePupil(target.data())) throw new SchoolPupilError("school_pupil_account_required", 409);

    if (target?.get("schoolPupilId") && target.get("schoolPupilId") !== sourceId) {
      throw new SchoolPupilError("pupil_already_linked", 409);
    }
    const pupils = school.collection("spacePupils");
    const pupilRef = sourceId ? pupils.doc(sourceId) : pupils.doc();
    const pupil = sourceId ? await tx.get(pupilRef) : null;
    if (sourceId && !pupil?.exists) throw new SchoolPupilError("pupil_not_found", 404);
    const registration = await tx.get(a.db.collection("spaceMembers").doc(schoolPupilRegistrationId(a.spaceId, pupilRef.id)));
    if (target && registration.exists && registration.get("participantId") !== roomParticipant(target)) {
      throw new SchoolPupilError("pupil_already_linked", 409);
    }
    if (registration.get("schoolPupilAccountUid") !== undefined) {
      if (!sourceId || targetId || !schoolActive) throw new SchoolPupilError("pupil_account_restore_unavailable", 409);
      if (isActiveSpaceMember(registration.data())) return { reused: true };
      return restoreSchoolPupilAccount(a, tx, registration, pupilRef.id);
    }
    if (!pupilCodesAllowed) throw new SchoolPupilError("school_pupil_code_disabled", 403);
    if (isActiveSpaceMember(registration.data())) return { reused: true };
    const quotaLock = !pupil && !target ? await checkTeacherCapacity(tx) : null;
    const names = pupil
      ? { fullName: joinText(pupil.get("fullName")), displayName: joinText(pupil.get("displayName")) }
      : pupilNames(body.fullName ?? body.displayName, body.fullName === undefined ? undefined : body.displayName);
    const participantId = target ? roomParticipant(target) : joinText(registration.get("participantId")) || "participant_" + randomUUID();
    const legacy = target ? await tx.get(a.db.collection("spaceMembers").where("spaceId", "==", a.spaceId)) : null;
    if (legacy?.docs.some(row => roomParticipant(row) === participantId && isActiveSpaceMember(row.data()) && isAccountSpacePupil(row.data()))) {
      throw new SchoolPupilError("school_pupil_account_required", 409);
    }
    const code = pupil ? null : await freshCode(tx, school, pupilRef.id);
    const updatedAt = FieldValue.serverTimestamp();
    if (quotaLock) tx.set(quotaLock, { updatedAt });
    let commonCodeReady = false;
    if (code) {
      tx.create(pupilRef, { ...names, codeHash: code.hash, encryptedCode: code.encryptedCode, createdAt: updatedAt, updatedAt });
      tx.create(code.ref, { pupilId: pupilRef.id });
      commonCodeReady = registerNewCommonPupilCode(tx, code.reservation, {
        kind: "school", scopeId: school.id, scopedHash: code.hash,
      });
    }
    const teacherStudentId = joinText(target?.get("teacherStudentId")) || pupilRef.id;
    const identity = {
      schoolPupilId: pupilRef.id, schoolPupilSchoolId: a.schoolId, teacherStudentId,
      displayName: names.displayName, studentName: names.displayName, updatedAt,
    };
    setSchoolRoomRegistration(a, tx, registration, participantId, identity);
    for (const member of legacy?.docs ?? []) {
      if (member.id === registration.id || member.get("role") !== "student" || roomParticipant(member) !== participantId) continue;
      tx.update(member.ref, {
        ...identity, participantId, studentCode: FieldValue.delete(), studentCodeKey: FieldValue.delete(),
        ...(member.get("isAnon") === true && (member.get("uid") || member.get("userId"))
          ? { schoolPupilCodeAccess: true } : {}),
        ...(member.get("status") === "pending_approval" ? {
          status: "cancelled", active: false, archived: true,
          approvalCode: FieldValue.delete(), approvalExpiresAt: FieldValue.delete(),
        } : {}),
      });
    }
    return {
      member: {
        id: registration.id, participantId, displayName: names.displayName, fullName: names.fullName,
        ...(code ? { studentCode: code.value } : {}),
        ...(commonCodeReady ? { commonCodeReady } : {}),
      },
    };
  });
}
