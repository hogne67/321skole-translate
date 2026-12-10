import "server-only";

import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt } from "node:crypto";
import type { DecodedIdToken } from "firebase-admin/auth";
import { FieldPath, FieldValue, Timestamp, type DocumentSnapshot, type Firestore, type Transaction } from "firebase-admin/firestore";
import { hasSpaceOwnerAccess, getSpaceOwnerUid } from "@/lib/security/spaceOwnership";
import { isActiveSpaceMember } from "@/lib/security/spaceAccess";
import { assertActiveProfile, isGloballyEnabled } from "@/lib/security/accountAccess.server";
import { isSpaceRoomArchived, isSpaceRoomClosed } from "@/lib/spaceRoomClosure";
import { isParentSpaceKind } from "@/lib/spaceSharing";
import { teacherStudentIdentity } from "@/lib/teacherStudentIdentity";
import { getAdminApp } from "@/lib/firebaseAdmin";
import { findCommonPupilCode, hasCommonPupilCodeFormat, pupilCodeForIssue, registerExistingCommonPupilCode, registerNewCommonPupilCode, reserveCommonPupilCode } from "./commonPupilCode";
import { rememberedPupilBrowserRef, rememberedPupilBrowserSessionRef, rememberedPupilBrowserTtlMs, type RememberedPupilBrowser } from "./rememberedPupilBrowser";
import { documentId } from "./schoolSpacePupilCode";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const codePattern = /^[A-HJ-NP-Z2-9]{12}$/;
const approvalWindow = 15 * 60_000;
const attemptWindow = 5 * 60_000;
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";

export function privatePupilCodeEnabled() {
  const localEmulator = /^(?:localhost|127\.0\.0\.1|\[::1\]):\d+$/;
  if (process.env.PRIVATE_PUPIL_CODE_TRIAL === "true"
    && localEmulator.test(process.env.FIRESTORE_EMULATOR_HOST ?? "")
    && localEmulator.test(process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "")) return true;

  const project = "skole-c09b8";
  return process.env.PRIVATE_PUPIL_CODE_ENABLED === "true"
    && process.env.NEXT_PUBLIC_PRIVATE_PUPIL_CODE_ENABLED === "true"
    && process.env.VERCEL_ENV === "production"
    && process.env.VERCEL_PROJECT_ID === "prj_HtOBLrjRpLLLiAU4OBhplQokaAt2"
    && !process.env.FIRESTORE_EMULATOR_HOST
    && !process.env.FIREBASE_AUTH_EMULATOR_HOST
    && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID === project
    && configuredKey() !== null
    && getAdminApp().options.projectId === project;
}

export class PrivatePupilCodeError extends Error {
  constructor(message: string, readonly status = 403) { super(message); }
}

function configuredKey() {
  const configured = process.env.PRIVATE_PUPIL_CODE_ENCRYPTION_KEY?.trim() ?? "";
  const value = Buffer.from(configured, "base64");
  return value.length === 32 && value.toString("base64") === configured ? value : null;
}

function key() {
  const value = configuredKey();
  if (!value) throw new PrivatePupilCodeError("private_code_unavailable", 503);
  return value;
}

function credentialHash(teacherId: string, code: string) {
  return createHmac("sha256", key()).update(JSON.stringify(["private-pupil-code", teacherId, code])).digest("hex");
}

function sealCode(teacherId: string, pupilId: string, code: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(JSON.stringify([teacherId, pupilId])));
  const bytes = Buffer.concat([cipher.update(code, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString("base64");
}

function revealCode(teacherId: string, pupilId: string, pupil: DocumentSnapshot) {
  const bytes = Buffer.from(text(pupil.get("encryptedCode")), "base64");
  const decipher = createDecipheriv("aes-256-gcm", key(), bytes.subarray(0, 12));
  decipher.setAAD(Buffer.from(JSON.stringify([teacherId, pupilId])));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8");
}

const scope = (db: Firestore, teacherId: string) => db.doc(`privatePupilTeachers/${teacherId}`);
const device = (db: Firestore, uid: string, teacherId: string) => db.doc(`privatePupilDevices/${uid}/teachers/${teacherId}`);
const pupilKey = (identity: string) => createHash("sha256").update(identity).digest("hex");
const revokedMembership = "private_device_revoked";
const maxIssuedBrowserTicketsPerSession = 128;
type RoomTarget = { registration: DocumentSnapshot; membership: DocumentSnapshot; spaceId: string };

function isPrivateRoom(data: FirebaseFirestore.DocumentData | undefined, owner: string) {
  return !!data && data.schoolId == null && !isParentSpaceKind(data.kind)
    && !data.deletedAt && getSpaceOwnerUid(data) === owner;
}

function isOpenPrivateRoom(room: FirebaseFirestore.DocumentData) {
  return room.archived !== true && room.status !== "archived" && !isSpaceRoomClosed(room) && !isSpaceRoomArchived(room);
}

function canRestorePrivateRoomAccess(room: FirebaseFirestore.DocumentData) {
  return room.archived !== true && room.status !== "archived" && (!isSpaceRoomClosed(room) || isSpaceRoomArchived(room));
}

async function privateRoomForOwner(db: Firestore, tx: Transaction, teacherId: string, spaceId: string) {
  const [room, owner] = await tx.getAll(db.doc(`spaces/${spaceId}`), db.doc(`spaceMembers/${spaceId}_${teacherId}`));
  const data = room.data();
  return data && isPrivateRoom(data, teacherId) && hasSpaceOwnerAccess(data, teacherId, owner.data()) ? data : null;
}

async function activeRegistration(db: Firestore, tx: Transaction, registration: DocumentSnapshot) {
  const data = registration.data();
  if (!data || data.role !== "student" || data.teacherManaged !== true || data.schoolPupilId
    || !documentId(data.spaceId) || !documentId(data.participantId)
    || registration.id !== `${data.spaceId}_${data.participantId}` || data.uid || data.userId) return false;
  if (isActiveSpaceMember(data)) return true;
  const linkedId = documentId(data.linkedToMemberId);
  if (data.status !== "linked" || !linkedId) return false;
  const linked = (await tx.get(db.doc(`spaceMembers/${linkedId}`))).data();
  if (!linked) return false;
  return linked.spaceId === data.spaceId && linked.participantId === data.participantId
    && linked.isAnon === true && linkedId === `${data.spaceId}_${linked.uid}` && isActiveSpaceMember(linked);
}

async function registrationRoom(db: Firestore, tx: Transaction, teacherId: string, registration: DocumentSnapshot) {
  if (!(await activeRegistration(db, tx, registration))) return null;
  const spaceId = text(registration.get("spaceId"));
  const room = await privateRoomForOwner(db, tx, teacherId, spaceId);
  return room ? {
    spaceId, canRestoreAccess: canRestorePrivateRoomAccess(room),
    canKeepAccess: room.archived !== true && room.status !== "archived",
  } : null;
}

// Older approved room-code rows sometimes omit the roster identity. Reusing such
// a row in the old picker used its participant ID as the identity in the new room.
async function originalRosterIdentity(db: Firestore, tx: Transaction, teacherId: string, identity: string) {
  const seen = new Set<string>();
  while (!seen.has(identity)) {
    seen.add(identity);
    const rows = (await tx.get(db.collection("spaceMembers").where("participantId", "==", identity))).docs;
    const originalRows = (await Promise.all(rows.map(async row =>
      row.get("status") === "linked" && (await registrationRoom(db, tx, teacherId, row)) ? row : null,
    ))).filter(row => row !== null);
    if (originalRows.length > 1) throw new PrivatePupilCodeError("identity_conflict", 409);
    const original = originalRows[0];
    if (!original) return identity;
    const previousIdentity = teacherStudentIdentity(original.data() ?? {});
    if (previousIdentity === identity) return identity;
    identity = previousIdentity;
  }
  throw new PrivatePupilCodeError("identity_conflict", 409);
}

async function readTargets(db: Firestore, tx: Transaction, teacherId: string, uid: string, identity: string,
  previousRooms?: ReadonlyMap<string, string>) {
  const identities = new Set([identity]);
  const matches: RoomTarget[] = [];
  for (const current of identities) {
    const candidates = (await tx.get(db.collection("spaceMembers").where("teacherStudentId", "==", current))).docs;
    const eligible = (await Promise.all(candidates.map(async registration => {
      const target = await registrationRoom(db, tx, teacherId, registration);
      if (!target) return null;
      const canKeepAccess = target.canKeepAccess && previousRooms?.get(target.spaceId) === registration.get("participantId");
      const membership = target.canRestoreAccess || canKeepAccess ? await tx.get(db.doc(`spaceMembers/${target.spaceId}_${uid}`)) : null;
      return { registration, membership, spaceId: target.spaceId };
    }))).filter(match => match !== null);
    for (const target of eligible) {
      if (target.registration.get("status") === "linked") identities.add(text(target.registration.get("participantId")));
      if (target.membership) matches.push({ ...target, membership: target.membership });
    }
  }
  const seenRooms = new Set<string>();
  const ambiguousRooms = new Set<string>();
  for (const { spaceId } of matches) {
    if (seenRooms.has(spaceId)) ambiguousRooms.add(spaceId);
    seenRooms.add(spaceId);
  }
  // No implicit selection if historic data points to two participants in a single room.
  return matches.filter(target => !ambiguousRooms.has(target.spaceId));
}

function matchesPrivateGrant(member: DocumentSnapshot, uid: string, teacherId: string, identity: string) {
  const spaceId = documentId(member.get("spaceId"));
  return !!spaceId && member.id === `${spaceId}_${uid}`
    && member.get("uid") === uid && member.get("role") === "student" && member.get("isAnon") === true
    && member.get("privatePupilCodeTeacherId") === teacherId
    && (member.get("privatePupilCodePupilId") === pupilKey(identity)
      || (member.get("privatePupilCodePupilId") === undefined && member.get("teacherStudentId") === identity));
}

function canWriteTarget({ registration, membership }: RoomTarget, uid: string, teacherId: string, identity: string) {
  return !membership.exists || (membership.get("status") === revokedMembership && membership.get("active") === false
    && membership.get("archived") === true && matchesPrivateGrant(membership, uid, teacherId, identity)
    && membership.get("participantId") === registration.get("participantId"));
}

function writeTargets(tx: Transaction, targets: RoomTarget[], uid: string, teacherId: string, identity: string) {
  let added = 0;
  for (const target of targets) {
    if (!canWriteTarget(target, uid, teacherId, identity)) continue;
    const { registration, membership, spaceId } = target;
    const displayName = text(registration.get("displayName")) || text(registration.get("studentName"));
    if (!displayName) continue;
    const data = {
      spaceId, uid, participantId: registration.get("participantId"), teacherStudentId: identity,
      role: "student", displayName, studentName: displayName, status: "active", active: true, archived: false,
      isAnon: true, privatePupilCodeTeacherId: teacherId, privatePupilCodePupilId: pupilKey(identity), approvedByUid: teacherId,
      approvedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    };
    if (membership.exists) tx.update(membership.ref, { ...data, privateDeviceRevokedAt: FieldValue.delete() });
    else tx.create(membership.ref, { ...data, createdAt: FieldValue.serverTimestamp() });
    added++;
  }
  return added;
}

function assertEligibleTargets(targets: RoomTarget[], uid: string, teacherId: string, identity: string) {
  if (!targets.some(target => canWriteTarget(target, uid, teacherId, identity) || isActiveSpaceMember(target.membership.data()))) {
    throw new PrivatePupilCodeError("private_code_unavailable");
  }
  if (targets.some(({ registration, membership }) => isActiveSpaceMember(membership.data())
    && membership.get("participantId") !== registration.get("participantId"))) {
    throw new PrivatePupilCodeError("identity_conflict", 409);
  }
}

async function readApprovedDevices(db: Firestore, tx: Transaction, teacherId: string, identity: string, pupil: DocumentSnapshot) {
  if (!pupil.exists) return [];
  const indexed = (await tx.get(pupil.ref.collection("devices"))).docs.map(row => row.id);
  // Earlier trials only materialized room membership, without a per-pupil device list.
  const legacy = (await tx.get(db.collection("spaceMembers").where("teacherStudentId", "==", identity))).docs
    .filter(row => row.get("privatePupilCodeTeacherId") === teacherId)
    .map(row => documentId(row.get("uid"))).filter((uid): uid is string => !!uid);
  const ids = [...new Set([...indexed, ...legacy])];
  if (!ids.length) return [];
  return (await tx.getAll(...ids.map(uid => device(db, uid, teacherId))))
    .filter(binding => isCurrentDevice(binding, identity, pupil.get("hash")));
}

function isCurrentDevice(binding: DocumentSnapshot, identity: string, hash: unknown) {
  return typeof hash === "string" && /^[a-f0-9]{64}$/.test(hash)
    && binding.exists && binding.get("status") !== "revoked"
    && binding.get("identity") === identity && binding.get("hash") === hash;
}

async function readDeviceGrants(db: Firestore, tx: Transaction, binding: DocumentSnapshot, teacherId: string, identity: string) {
  const uid = binding.ref.parent.parent!.id;
  const memberships = (await tx.get(db.collection("spaceMembers").where("uid", "==", uid))).docs;
  const scoped = memberships.filter(row => isActiveSpaceMember(row.data()) && matchesPrivateGrant(row, uid, teacherId, identity));
  const verified = await Promise.all(scoped.map(async row =>
    await privateRoomForOwner(db, tx, teacherId, text(row.get("spaceId"))) ? row : null,
  ));
  return { uid, binding, memberships: verified.filter(row => row !== null) };
}

function revokeDeviceGrants(tx: Transaction, pupil: DocumentSnapshot, grants: Awaited<ReturnType<typeof readDeviceGrants>>,
  movedToRememberedBrowser?: string) {
  const revokedAt = FieldValue.serverTimestamp();
  tx.update(grants.binding.ref, { status: "revoked", revokedAt, movedToRememberedBrowser: movedToRememberedBrowser ?? FieldValue.delete() });
  tx.set(pupil.ref.collection("devices").doc(grants.uid), { status: "revoked", revokedAt }, { merge: true });
  for (const membership of grants.memberships) {
    tx.update(membership.ref, { status: revokedMembership, active: false, archived: true, privateDeviceRevokedAt: revokedAt, updatedAt: revokedAt });
  }
}

async function readRememberedBrowser(db: Firestore, tx: Transaction, id: string | null, teacherId: string, now?: number) {
  if (!id || !/^[a-f0-9]{64}$/.test(id)) return null;
  const ticket = await tx.get(rememberedPupilBrowserRef(db, id));
  const expiresAt: unknown = ticket.get("expiresAt");
  if (!(expiresAt instanceof Timestamp) || (now !== undefined && expiresAt.toMillis() <= now)) return null;
  const previousUid = documentId(ticket.get(new FieldPath("teachers", teacherId)));
  const binding = previousUid ? await tx.get(device(db, previousUid, teacherId)) : null;
  return {
    ticket,
    binding: binding?.get("rememberedBrowserId") === id ? binding : null,
  };
}

function canReuseRememberedApproval(profile: FirebaseFirestore.DocumentData | undefined, approvedAt: unknown) {
  if (!isGloballyEnabled(profile)) return false;
  if (!profile || !("authRevokedBefore" in profile)) return true;
  const cutoff: unknown = profile.authRevokedBefore;
  return typeof cutoff === "number" && Number.isFinite(cutoff) && cutoff >= 0 && approvedAt instanceof Timestamp
    && approvedAt.seconds > cutoff;
}

async function freshPrivatePupilCode(db: Firestore, tx: Transaction, teacherId: string, pupilId: string) {
  const codes = scope(db, teacherId).collection("codes");
  for (let attempt = 0; attempt < 4; attempt++) {
    const randomCode = Array.from({ length: 12 }, () => alphabet[randomInt(alphabet.length)]).join("");
    const code = pupilCodeForIssue(randomCode);
    const hash = credentialHash(teacherId, code);
    const lookup = codes.doc(hash);
    if ((await tx.get(lookup)).exists) continue;
    const reservation = await reserveCommonPupilCode(db, tx, code);
    if (!reservation) continue;
    return { code, hash, lookup, reservation, encryptedCode: sealCode(teacherId, pupilId, code) };
  }
  throw new PrivatePupilCodeError("private_code_unavailable", 503);
}

type CodeAction = "read" | "issue" | "rotate" | "devices" | "revoke-device";

async function privatePupilForRegistration(db: Firestore, tx: Transaction, teacherId: string, registrationIdentity: string) {
  const identity = await originalRosterIdentity(db, tx, teacherId, registrationIdentity);
  const pupil = await tx.get(scope(db, teacherId).collection("pupils").doc(pupilKey(identity)));
  return { identity, pupil };
}

export async function readPrivatePupilPrintCodes(db: Firestore, tx: Transaction, teacherId: string, spaceId: string,
  members: readonly DocumentSnapshot[]) {
  const room = await privateRoomForOwner(db, tx, teacherId, spaceId);
  if (!room || !isOpenPrivateRoom(room)) return [];

  const rows = await Promise.all(members.map(async member => {
    const participantId = documentId(member.get("participantId"));
    const data = member.data();
    if (!data || !participantId || member.id !== spaceId + "_" + participantId) return null;
    const identity = teacherStudentIdentity(data);
    if (!identity || !(await activeRegistration(db, tx, member))) return null;

    const { pupil } = await privatePupilForRegistration(db, tx, teacherId, identity);
    if (!pupil.exists) return null;

    let studentCode: string;
    try {
      studentCode = revealCode(teacherId, pupil.id, pupil);
      if (!(codePattern.test(studentCode) || hasCommonPupilCodeFormat(studentCode))
        || credentialHash(teacherId, studentCode) !== pupil.get("hash")) {
        throw new Error("Invalid stored pupil code");
      }
    } catch {
      throw new PrivatePupilCodeError("private_code_unavailable", 503);
    }
    const common = process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED === "true"
      ? await findCommonPupilCode(db, tx, studentCode) : null;
    const commonCodeReady = common?.kind === "private" && common.scopeId === teacherId;

    return { id: member.id, participantId, pupilId: pupil.id, name: text(data.displayName),
      studentCode, teacherId, commonCodeReady };
  }));
  return rows.filter(row => row !== null);
}

export async function managePrivatePupilCode(db: Firestore, tx: Transaction, decoded: DecodedIdToken,
  spaceId: string, memberId: string, action: CodeAction, deviceId?: string) {
  const teacherId = decoded.uid;
  const room = await privateRoomForOwner(db, tx, teacherId, spaceId);
  if (!room) throw new PrivatePupilCodeError("forbidden");
  if ((action === "read" || action === "issue") && !isOpenPrivateRoom(room)) {
    throw new PrivatePupilCodeError("room_closed", 409);
  }
  const member = await tx.get(db.doc(`spaceMembers/${memberId}`));
  const participantId = documentId(member.get("participantId"));
  if (member.get("spaceId") !== spaceId || member.get("role") !== "student" || !participantId
    || (member.get("uid") && member.get("isAnon") !== true)) {
    throw new PrivatePupilCodeError("pupil_not_found", 404);
  }
  const registration = memberId === `${spaceId}_${participantId}`
    ? member : await tx.get(db.doc(`spaceMembers/${spaceId}_${participantId}`));
  const registrationIdentity = teacherStudentIdentity(registration.data() ?? {});
  if (!registrationIdentity || !(await activeRegistration(db, tx, registration))) throw new PrivatePupilCodeError("pupil_not_found", 404);
  const teacher = scope(db, teacherId);
  const { identity, pupil } = await privatePupilForRegistration(db, tx, teacherId, registrationIdentity);
  if (action === "devices") {
    const devices = await readApprovedDevices(db, tx, teacherId, identity, pupil);
    return { devices: devices.map(binding => {
      const approvedAt = binding.get("approvedAt");
      return { id: binding.ref.parent.parent!.id, approvedAt: approvedAt instanceof Timestamp ? approvedAt.toMillis() : 0 };
    }).sort((a, b) => b.approvedAt - a.approvedAt) };
  }
  if (action === "revoke-device") {
    if (!deviceId) throw new PrivatePupilCodeError("invalid_request", 400);
    let binding = await tx.get(device(db, deviceId, teacherId));
    const hash = pupil.get("hash");
    if (!pupil.exists) throw new PrivatePupilCodeError("device_not_found", 404);
    if (binding.get("identity") === identity && binding.get("status") === "revoked") {
      const movedTo = text(binding.get("movedToRememberedBrowser"));
      if (!movedTo || binding.get("hash") !== hash) return { ok: true };
      // A teacher's device list may be older than the last sign-in. Find only
      // the successor for this teacher, pupil, code and remembered browser.
      const current = (await readRememberedBrowser(db, tx, movedTo, teacherId))?.binding;
      if (!current || current.ref.path === binding.ref.path || current.get("identity") !== identity || current.get("hash") !== hash) {
        throw new PrivatePupilCodeError("device_not_found", 404);
      }
      if (current.get("status") === "revoked") return { ok: true };
      binding = current;
    }
    if (!isCurrentDevice(binding, identity, hash)) {
      throw new PrivatePupilCodeError("device_not_found", 404);
    }
    revokeDeviceGrants(tx, pupil, await readDeviceGrants(db, tx, binding, teacherId, identity));
    return { ok: true };
  }
  if (pupil.exists && action !== "rotate") {
    const code = revealCode(teacherId, pupil.id, pupil);
    const scopedHash = text(pupil.get("hash"));
    const commonCodeReady = credentialHash(teacherId, code) === scopedHash
      && await registerExistingCommonPupilCode(db, tx, code, { kind: "private", scopeId: teacherId, scopedHash }, pupil.id);
    return { teacherId, code, ...(commonCodeReady ? { commonCodeReady } : {}) };
  }
  if (action === "read") return { teacherId };
  const previousHash = text(pupil.get("hash"));
  const previousDevices = pupil.exists ? await readApprovedDevices(db, tx, teacherId, identity, pupil) : [];
  const grants = await Promise.all(previousDevices.map(binding => readDeviceGrants(db, tx, binding, teacherId, identity)));
  const { code, hash, lookup, reservation, encryptedCode } = await freshPrivatePupilCode(db, tx, teacherId, pupil.id);
  if (pupil.exists) {
    if (/^[a-f0-9]{64}$/.test(previousHash)) tx.set(teacher.collection("codes").doc(previousHash), { retired: true });
    tx.update(pupil.ref, { hash, encryptedCode, updatedAt: FieldValue.serverTimestamp() });
    for (const target of grants) revokeDeviceGrants(tx, pupil, target);
  } else {
    tx.create(pupil.ref, { identity, hash, encryptedCode, createdAt: FieldValue.serverTimestamp() });
  }
  tx.create(lookup, { pupilId: pupil.id });
  const commonCodeReady = registerNewCommonPupilCode(tx, reservation, {
    kind: "private", scopeId: teacherId, scopedHash: hash,
  });
  if (!registration.get("teacherStudentId")) tx.update(registration.ref, { teacherStudentId: identity });
  return { teacherId, code, ...(commonCodeReady ? { commonCodeReady } : {}) };
}

export async function enterPrivatePupilCode(db: Firestore, tx: Transaction, decoded: DecodedIdToken, body: Record<string, unknown>,
  rememberedBrowser?: RememberedPupilBrowser) {
  if (decoded.firebase?.sign_in_provider !== "anonymous") throw new PrivatePupilCodeError("private_code_guest_required");
  const { uid } = decoded;
  const teacherId = documentId(body.teacherId);
  const code = text(body.studentCode).toUpperCase();
  if (!teacherId || !(codePattern.test(code) || hasCommonPupilCodeFormat(code))) {
    throw new PrivatePupilCodeError("invalid_student_code", 400);
  }
  const teacher = scope(db, teacherId);
  const hash = credentialHash(teacherId, code);
  const requestRef = teacher.collection("requests").doc(uid);
  const attemptRef = teacher.collection("attempts").doc(uid);
  const [request, binding, attempts, lookup] = await tx.getAll(requestRef, device(db, uid, teacherId), attemptRef, teacher.collection("codes").doc(hash));
  const now = Date.now();
  const currentWindow = Number(attempts.get("start")) > now - attemptWindow;
  const failures = currentWindow ? Number(attempts.get("failures")) || 0 : 0;
  if (failures >= 6) throw new PrivatePupilCodeError("student_code_attempts", 429);
  const pupilId = documentId(lookup.get("pupilId"));
  const pupil = pupilId && await tx.get(teacher.collection("pupils").doc(pupilId));
  const identity = pupil && pupil.get("hash") === hash ? text(pupil.get("identity")) : "";
  if (!identity || !pupil) {
    tx.set(attemptRef, { start: currentWindow ? attempts.get("start") : now, failures: failures + 1 });
    return { error: "invalid_student_code" };
  }
  const profile = (await tx.get(db.doc(`users/${teacherId}`))).data();
  if (!isGloballyEnabled(profile)) throw new PrivatePupilCodeError("private_code_unavailable");
  if (binding.exists && binding.get("identity") !== identity) throw new PrivatePupilCodeError("identity_conflict", 409);
  const active = isCurrentDevice(binding, identity, hash);
  const sameRequest = request.get("hash") === hash && request.get("identity") === identity;
  const expiresAt = Number(request.get("expiresAt"));
  const pending = request.get("status") === "pending" && expiresAt > now;
  if (!active) {
    if (pending && request.get("identity") !== identity) throw new PrivatePupilCodeError("identity_conflict", 409);
    if (sameRequest && request.get("status") === "rejected" && expiresAt > now) throw new PrivatePupilCodeError("request_rejected", 409);
  }
  const browserSessionRef = rememberedBrowser ? rememberedPupilBrowserSessionRef(db, uid) : null;
  const browserSession = browserSessionRef ? await tx.get(browserSessionRef) : null;
  const issuedIds: unknown = browserSession?.get("issuedIds");
  const canIssueBrowserTicket = !Array.isArray(issuedIds) || issuedIds.length < maxIssuedBrowserTicketsPerSession;
  // The shared-device logout writes this guard in the same transaction that
  // removes credentials issued by the session, including concurrent opt-ins.
  const browserProof = browserSession?.get("forgotten") === true ? undefined : rememberedBrowser;
  const freshId = active && binding.get("status") === "active" ? browserProof?.freshId : null;
  const submitted = body.submit === true && body.statusOnly !== true;
  const remembered = browserProof && (freshId || (!active && submitted))
    ? await readRememberedBrowser(db, tx, browserProof.existingId, teacherId, now) : null;
  const former = remembered?.binding?.get("status") === "active" ? remembered.binding : null;
  const transferFrom = former && former.ref.path !== binding.ref.path && isCurrentDevice(former, identity, hash) ? former : null;
  let restoring = false;
  if (!active && submitted && transferFrom) {
    const formerUid = transferFrom.ref.parent.parent!.id;
    const [source, recipient] = await tx.getAll(db.doc(`users/${formerUid}`), db.doc(`users/${uid}`));
    assertActiveProfile(recipient.data(), decoded);
    restoring = canReuseRememberedApproval(source.data(), transferFrom.get("approvedAt"));
  }
  if (active || restoring) {
    const oldGrants = transferFrom ? await readDeviceGrants(db, tx, transferFrom, teacherId, identity) : null;
    const previousRooms = oldGrants && new Map(oldGrants.memberships.map(member => [text(member.get("spaceId")), text(member.get("participantId"))]));
    const targets = await readTargets(db, tx, teacherId, uid, identity, previousRooms ?? undefined);
    assertEligibleTargets(targets, uid, teacherId, identity);
    if (oldGrants) revokeDeviceGrants(tx, pupil, oldGrants, remembered?.ticket.id);

    let rememberedBrowserCreated = false;
    if (restoring && transferFrom && remembered) {
      const originalApproval: unknown = transferFrom.get("approvedAt");
      const approvedAt = originalApproval instanceof Timestamp ? originalApproval : FieldValue.serverTimestamp();
      tx.set(binding.ref, { identity, hash, status: "active", approvedAt, rememberedBrowserId: remembered.ticket.id });
      tx.set(pupil.ref.collection("devices").doc(uid), { status: "active", approvedAt });
      tx.update(remembered.ticket.ref, new FieldPath("teachers", teacherId), uid);
      if (pending && sameRequest) tx.update(request.ref, { status: "approved", approvalCode: FieldValue.delete() });
    } else if (freshId && browserSessionRef && (!browserProof?.existingId || remembered)) {
      // Explicit consent for a different pupil starts a separate browser credential.
      const ticket = remembered && (!former || former.get("identity") === identity) ? remembered.ticket : null;
      if (ticket) {
        if (binding.get("rememberedBrowserId") !== ticket.id) tx.update(binding.ref, { rememberedBrowserId: ticket.id });
        if (ticket.get(new FieldPath("teachers", teacherId)) !== uid) tx.update(ticket.ref, new FieldPath("teachers", teacherId), uid);
      } else if (canIssueBrowserTicket) {
        const expiresAt = Timestamp.fromMillis(now + rememberedPupilBrowserTtlMs);
        tx.create(rememberedPupilBrowserRef(db, freshId), { expiresAt, teachers: { [teacherId]: uid } });
        tx.set(browserSessionRef, { issuedIds: FieldValue.arrayUnion(freshId), expiresAt }, { merge: true });
        tx.update(binding.ref, { rememberedBrowserId: freshId });
        rememberedBrowserCreated = true;
      }
    }
    writeTargets(tx, targets, uid, teacherId, identity);
    return { ok: true, preview: false, ...(rememberedBrowserCreated ? { rememberedBrowserCreated: true as const } : {}) };
  }
  if (pending && sameRequest) return { ok: true, preview: true, approvalRequired: true, approvalCode: request.get("approvalCode") };
  if (body.statusOnly === true || body.submit !== true) throw new PrivatePupilCodeError("request_expired", 409);
  const targets = await readTargets(db, tx, teacherId, uid, identity);
  assertEligibleTargets(targets, uid, teacherId, identity);
  const approvalCode = String(randomInt(100000, 1000000));
  tx.set(requestRef, { identity, hash, pupilId, displayName: text(targets[0].registration.get("displayName")),
    approvalCode, expiresAt: now + approvalWindow, status: "pending", failures: 0 });
  if (attempts.exists) tx.set(attemptRef, { start: now, failures: 0 });
  return { ok: true, preview: true, approvalRequired: true, approvalCode };
}

export async function managePrivatePupilRequests(db: Firestore, tx: Transaction, decoded: DecodedIdToken,
  spaceId: string, body?: Record<string, unknown>) {
  const teacherId = decoded.uid;
  const room = await privateRoomForOwner(db, tx, teacherId, spaceId);
  if (!room || !canRestorePrivateRoomAccess(room)) throw new PrivatePupilCodeError("forbidden");
  const teacher = scope(db, teacherId);
  if (!body) {
    const pending = (await tx.get(teacher.collection("requests").where("expiresAt", ">", Date.now()).limit(100))).docs
      .filter(row => row.get("status") === "pending" && documentId(row.get("pupilId")));
    if (!pending.length) return { requests: [] };
    const pupils = await tx.getAll(...[...new Set(pending.map(row => text(row.get("pupilId"))))]
      .map(id => teacher.collection("pupils").doc(id)));
    const hashes = new Map(pupils.map(pupil => [pupil.id, pupil.get("hash")]));
    return { requests: pending.filter(row => hashes.get(row.get("pupilId")) === row.get("hash")).map(row => ({
      id: row.id, displayName: row.get("displayName"), expiresAt: row.get("expiresAt"),
    })) };
  }
  const uid = documentId(body.requestId);
  if (!uid || (body.action !== "approve" && body.action !== "reject")) throw new PrivatePupilCodeError("invalid_request", 400);
  const request = await tx.get(teacher.collection("requests").doc(uid));
  if (request.get("status") !== "pending") throw new PrivatePupilCodeError("request_unavailable", 409);
  if (Number(request.get("expiresAt")) <= Date.now()) throw new PrivatePupilCodeError("request_expired", 409);
  if (body.action === "reject") {
    tx.set(request.ref, { status: "rejected", identity: request.get("identity"), hash: request.get("hash"), expiresAt: request.get("expiresAt") });
    return { ok: true };
  }
  const failures = Number(request.get("failures")) || 0;
  if (failures >= 6) throw new PrivatePupilCodeError("request_expired", 409);
  if (!/^\d{6}$/.test(text(body.confirmationCode)) || body.confirmationCode !== request.get("approvalCode")) {
    tx.update(request.ref, failures + 1 >= 6
      ? { status: "expired", expiresAt: Date.now(), approvalCode: FieldValue.delete() }
      : { failures: failures + 1 });
    return { error: "confirmation_mismatch" };
  }
  const identity = text(request.get("identity"));
  const hash = text(request.get("hash"));
  const [binding, pupil, profile] = await tx.getAll(device(db, uid, teacherId),
    teacher.collection("pupils").doc(pupilKey(identity)), db.doc(`users/${uid}`));
  if (!identity || (binding.exists && (binding.get("identity") !== identity || binding.get("status") !== "revoked"))
    || !isGloballyEnabled(profile.data()) || pupil.get("hash") !== hash) {
    throw new PrivatePupilCodeError("request_unavailable", 409);
  }
  const targets = await readTargets(db, tx, teacherId, uid, identity);
  assertEligibleTargets(targets, uid, teacherId, identity);
  const approvedAt = FieldValue.serverTimestamp();
  tx.set(binding.ref, { identity, hash, status: "active", approvedAt });
  tx.set(pupil.ref.collection("devices").doc(uid), { status: "active", approvedAt });
  tx.set(request.ref, { status: "approved" });
  writeTargets(tx, targets, uid, teacherId, identity);
  return { ok: true };
}

export async function refreshPrivatePupilRooms(db: Firestore, tx: Transaction, decoded: DecodedIdToken) {
  if (decoded.firebase?.sign_in_provider !== "anonymous") return 0;
  const { uid } = decoded;
  const bindings = (await tx.get(db.collection(`privatePupilDevices/${uid}/teachers`))).docs;
  const grants = [];
  for (const binding of bindings) {
    const identity = text(binding.get("identity"));
    if (!identity) continue;
    const pupil = await tx.get(scope(db, binding.id).collection("pupils").doc(pupilKey(identity)));
    if (!isCurrentDevice(binding, identity, pupil.get("hash"))) continue;
    const profile = await tx.get(db.doc(`users/${binding.id}`));
    if (!isGloballyEnabled(profile.data())) continue;
    grants.push({ teacherId: binding.id, identity, targets: await readTargets(db, tx, binding.id, uid, identity) });
  }
  return grants.reduce((added, grant) => added + writeTargets(tx, grant.targets, uid, grant.teacherId, grant.identity), 0);
}
