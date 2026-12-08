import { runCapacityTransaction } from "@/lib/server/runCapacityTransaction";
import "server-only";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { randomUUID, randomInt } from "crypto";
import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { isActiveTeacherPupil, teacherStudentIdentity } from "@/lib/teacherStudentIdentity";
import { isAccountSpacePupil, isActiveSpaceMember } from "@/lib/security/spaceAccess";
import { getSpaceOwnerUid, hasSpaceOwnerAccess } from "@/lib/security/spaceOwnership";
import { getSpaceAccess } from "@/lib/security/spaceAccess.server";
import { documentId } from "@/lib/server/schoolSpacePupilCode";
import { isSpaceRoomArchived, isSpaceRoomClosed } from "@/lib/spaceRoomClosure";
import { readRoomPupilPrintCodes, readSchoolPupilRoster, rotateSchoolPupilCode, SchoolPupilError, writeSchoolPupil } from "@/lib/server/schoolSpacePupilRoster";
import { availableTeacherRosterSlot, readTeacherRosterMembers, readTeacherRosterRooms, teacherRosterLimit } from "./teacherPupilCapacity";

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
class RosterError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
type Context = { params: Promise<{ spaceId: string }> };

async function authenticateRoom(req: Request, ctx: Context) {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) throw new RosterError("Missing Authorization Bearer token", 401);
  const { auth, db } = getAdmin();
  let uid: string;
  try { uid = (await auth.verifyIdToken(token, true)).uid; }
  catch (error) { throw new RosterError("Invalid token", accountErrorStatus(error) ?? 401); }
  const { spaceId } = await ctx.params;
  if (!documentId(spaceId)) throw new RosterError("Room not found", 404);
  return { db, uid, spaceId };
}

async function access({ db, uid, spaceId }: Awaited<ReturnType<typeof authenticateRoom>>) {
  const [room, requester] = await Promise.all([db.doc(`spaces/${spaceId}`).get(), db.doc(`users/${uid}`).get()]);
  if (!room.exists) throw new RosterError("Room not found", 404);
  const data = room.data()!;
  const owner = getSpaceOwnerUid(data);
  if (!owner) throw new RosterError("Room owner missing", 409);
  const schoolId = documentId(data.schoolId);
  if (data.schoolId != null && (!schoolId || data.schoolId !== schoolId)) {
    throw new RosterError("Invalid school reference", 409);
  }
  const admin = requester.data()?.role === "admin" || requester.data()?.roles?.admin === true;
  if (!admin && !(await getSpaceAccess(db, spaceId, uid)).owner) throw new RosterError("No access to manage members for this space", 403);
  const spaces = await readTeacherRosterRooms(db, owner, schoolId);
  // Retain the conservative legacy catalogue for quota counting only.
  // Display, import and writes require the authoritative ownership policy.
  const authorizedSpaceIds = new Set((await Promise.all([...spaces].map(async ([id, value]) =>
    getSpaceOwnerUid(value) === owner && (admin || (await getSpaceAccess(db, id, uid)).owner) ? id : null
  ))).filter((id): id is string => id !== null));
  const ownerProfile = uid === owner ? requester : await db.doc(`users/${owner}`).get();
  const profile = ownerProfile.data() ?? {};
  return { db, uid, owner, spaceId, schoolId, spaces, authorizedSpaceIds, admin, room, limit: teacherRosterLimit(profile, schoolId) };
}

function members(a: Awaited<ReturnType<typeof access>>, tx?: FirebaseFirestore.Transaction) {
  return readTeacherRosterMembers(a.db, [...a.spaces.keys()], tx);
}

function roomPupilKey(row: FirebaseFirestore.QueryDocumentSnapshot) {
  const data = row.data();
  return JSON.stringify([data.spaceId, text(data.participantId) || text(data.uid) || text(data.userId) || row.id]);
}

function roomPupilsWithAccounts(rows: FirebaseFirestore.QueryDocumentSnapshot[]) {
  return new Set(rows.filter(row => isActiveSpaceMember(row.data()) && isAccountSpacePupil(row.data())).map(roomPupilKey));
}

function handleError(error: unknown) {
  if (error instanceof RosterError || error instanceof SchoolPupilError) return json({ error: error.message }, error.status);
  console.error("Teacher pupil roster request failed", error);
  return json({ error: "Could not update pupil roster." }, 500);
}

export async function getTeacherPupilPrintCodes(req: Request, ctx: Context) {
  try {
    const room = await authenticateRoom(req, ctx);
    return json(await readRoomPupilPrintCodes(room));
  } catch (error) { return handleError(error); }
}

export async function getTeacherPupilRoster(req: Request, ctx: Context) {
  try {
    const a = await access(await authenticateRoom(req, ctx));
    if (a.schoolId) return json(await readSchoolPupilRoster(a, new URL(req.url).searchParams.get("memberId")));
    const roster = new Map<string, { id: string; sourceMemberId: string; displayName: string; spaces: { spaceId: string; title: string; displayName: string }[] }>();
    const rows = await members(a);
    const accounts = roomPupilsWithAccounts(rows);
    for (const doc of rows) {
      const data = doc.data();
      const id = teacherStudentIdentity(data);
      if (!id || !isActiveTeacherPupil(data) || !isActiveSpaceMember(data) || accounts.has(roomPupilKey(doc))) continue;
      const spaceId = text(data.spaceId);
      if (!a.authorizedSpaceIds.has(spaceId)) continue;
      const item = roster.get(id) ?? { id, sourceMemberId: doc.id, displayName: text(data.displayName), spaces: [] };
      if (!item.spaces.some(room => room.spaceId === spaceId)) item.spaces.push({ spaceId, title: text(a.spaces.get(spaceId)?.title), displayName: text(data.displayName) });
      roster.set(id, item);
    }
    return json({ students: [...roster.values()].sort((a, b) => a.displayName.localeCompare(b.displayName)), limit: a.limit });
  } catch (error) { return handleError(error); }
}

export async function createOrLinkTeacherPupil(req: Request, ctx: Context) {
  try {
    const room = await authenticateRoom(req, ctx);
    const rawBody = await req.json().catch(() => ({}));
    const body = rawBody && typeof rawBody === "object" && !Array.isArray(rawBody) ? rawBody : {};
    if (body.action === "rotate_code") {
      if (body.sourceMemberId && !documentId(body.sourceMemberId)) throw new SchoolPupilError("pupil_invalid_request");
      const result = await rotateSchoolPupilCode(room, body.targetMemberId);
      return json({ ok: true, ...result });
    }
    const a = await access(room);
    if (a.schoolId) {
      const result = await writeSchoolPupil(a, body, async tx => {
        const lock = await availableTeacherRosterSlot({ db: a.db, tx, owner: a.owner, spaceIds: [...a.spaces.keys()], limit: a.limit });
        if (!lock) throw new RosterError("Elevgrensen er nådd. Hent en eksisterende elev eller oppgrader lisensen.", 403);
        return lock;
      });
      return json({ ok: true, ...result });
    }
    if (body.action === "reveal_code") throw new RosterError("pupil_not_found", 404);
    const sourceMemberId = text(body.sourceMemberId);
    const targetMemberId = text(body.targetMemberId);
    if (targetMemberId && !sourceMemberId) throw new RosterError("Select an existing pupil first.");
    const name = text(body.displayName).replace(/\s+/g, " ").slice(0, 80);
    if (!sourceMemberId && !name) throw new RosterError("Display name is required");
    const result = await runCapacityTransaction(a.db, async tx => {
      // Serialise changes to this teacher's roster, including concurrent imports.
      const lock = a.db.doc(`teacherRosterLocks/${a.owner}`);
      await tx.get(lock);
      const currentRoom = await tx.get(a.room.ref);
      if (!currentRoom.exists || getSpaceOwnerUid(currentRoom.data()) !== a.owner) throw new RosterError("Room ownership changed", 409);
      const ownerMember = await tx.get(a.db.doc(`spaceMembers/${a.spaceId}_${a.owner}`));
      if (!a.admin && !hasSpaceOwnerAccess(currentRoom.data(), a.uid, ownerMember.exists ? ownerMember.data() : null)) throw new RosterError("Room ownership revoked", 403);
      if (isSpaceRoomArchived(currentRoom.data())) throw new RosterError("room_archived", 409);
      if (currentRoom.data()?.archived === true || currentRoom.data()?.status === "archived") throw new RosterError("Room is archived", 409);
      const rows = await members(a, tx);
      const source = sourceMemberId ? rows.find(doc => a.authorizedSpaceIds.has(text(doc.data().spaceId)) && doc.id === sourceMemberId && isActiveTeacherPupil(doc.data()) && isActiveSpaceMember(doc.data())) : undefined;
      if (sourceMemberId && !source) throw new RosterError("Pupil must belong to the same teacher and have an active registration.", 403);
      if (source && roomPupilsWithAccounts(rows).has(roomPupilKey(source))) throw new SchoolPupilError("school_pupil_account_required", 409);
      const identity = source ? teacherStudentIdentity(source.data()) : `teacher_pupil_${randomUUID()}`;
      const active = rows.filter(doc => isActiveTeacherPupil(doc.data()));
      const already = active.find(doc => isActiveSpaceMember(doc.data()) && doc.data().spaceId === a.spaceId && teacherStudentIdentity(doc.data()) === identity);
      const target = targetMemberId ? active.find(doc => isActiveSpaceMember(doc.data()) && doc.id === targetMemberId && doc.data().spaceId === a.spaceId) : undefined;
      if (targetMemberId && !target) throw new RosterError("Target pupil not found in this room", 404);
      if (!target && !already && isSpaceRoomClosed(currentRoom.data())) throw new RosterError("room_closed", 409);
      if (target && already && text(already.data().participantId) !== text(target.data().participantId)) throw new RosterError("This pupil is already registered in the room. Contact admin to resolve the duplicate.", 409);
      if (!source && new Set(active.map(doc => teacherStudentIdentity(doc.data())).filter(Boolean)).size >= a.limit) throw new RosterError("Elevgrensen er nådd. Gjenbruk en eksisterende elev eller oppgrader lisensen.", 403);
      const oldIdentity = target ? teacherStudentIdentity(target.data()) : "";
      const changed = rows.filter(doc => a.authorizedSpaceIds.has(text(doc.data().spaceId)) && (teacherStudentIdentity(doc.data()) === identity || (oldIdentity && teacherStudentIdentity(doc.data()) === oldIdentity)));
      // Only the licence identity changes. Room identities, names, codes and answers stay intact.
      for (const doc of changed) tx.update(doc.ref, { teacherStudentId: identity, updatedAt: FieldValue.serverTimestamp() });
      tx.set(lock, { updatedAt: FieldValue.serverTimestamp() });
      if (target) {
        tx.set(a.db.collection("teacherRosterAudit").doc(), {
          teacherUid: a.owner, actorUid: a.uid, targetIdentity: oldIdentity, teacherStudentId: identity,
          previous: changed.map(doc => ({ memberId: doc.id, teacherStudentId: doc.data().teacherStudentId ?? null })),
          createdAt: FieldValue.serverTimestamp(),
        });
        return { linked: true };
      }
      if (already) return { member: { id: already.id, ...already.data() }, reused: true };
      const participantId = `participant_${randomUUID()}`;
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let studentCode = "";
      for (let attempt = 0; attempt < 30; attempt++) {
        studentCode = Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join("");
        if (!active.some(doc => doc.data().spaceId === a.spaceId && doc.data().studentCode === studentCode)) break;
        studentCode = "";
      }
      if (!studentCode) throw new RosterError("Could not generate pupil code", 409);
      const displayName = name || text(source?.data().displayName);
      if (!displayName) throw new RosterError("Display name is required");
      const id = `${a.spaceId}_${participantId}`;
      tx.create(a.db.doc(`spaceMembers/${id}`), {
        spaceId: a.spaceId, participantId, teacherStudentId: identity, role: "student", displayName, studentName: displayName,
        studentCode, studentCodeKey: `${a.spaceId}:${studentCode}`, isAnon: true, teacherManaged: true,
        active: true, archived: false, status: "active", createdByUid: a.uid,
        createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
      });
      return { member: { id, participantId, teacherStudentId: identity, displayName, studentCode } };
    });
    return json({ ok: true, ...result });
  } catch (error) { return handleError(error); }
}
