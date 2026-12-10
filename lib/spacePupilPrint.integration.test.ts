import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { GET as printCodes } from "@/app/api/teacher/spaces/[spaceId]/members/print-codes/route";
import { POST as createStudent } from "@/app/api/teacher/spaces/[spaceId]/members/create-student/route";

const projectId = "demo-space-pupil-print";
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const localEmulators = /^127\.0\.0\.1:\d+$/.test(authHost ?? "")
  && /^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? "")
  && process.env.GOOGLE_CLOUD_PROJECT === projectId;

test("room print uses current code permissions and only prints eligible pupils", { skip: !localEmulators }, async t => {
  const previousKey = process.env.SCHOOL_PUPIL_CODE_ENCRYPTION_KEY;
  process.env.SCHOOL_PUPIL_CODE_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  const app = initializeApp({ projectId });
  const db = getFirestore(app);
  const auth = getAuth(app);
  t.after(async () => {
    if (previousKey === undefined) delete process.env.SCHOOL_PUPIL_CODE_ENCRYPTION_KEY;
    else process.env.SCHOOL_PUPIL_CODE_ENCRYPTION_KEY = previousKey;
    await deleteApp(app);
  });

  async function account(label: string, profile: Record<string, unknown>) {
    const email = label + "-" + randomUUID() + "@synthetic.invalid";
    const password = randomUUID();
    const user = await auth.createUser({ email, emailVerified: true, password });
    await db.doc("users/" + user.uid).set(profile);
    const response = await fetch("http://" + authHost + "/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=local", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    assert.equal(response.status, 200);
    const { idToken } = (await response.json()) as { idToken: string };
    return { uid: user.uid, idToken };
  }
  function context(spaceId: string) {
    return { params: Promise.resolve({ spaceId }) };
  }
  async function print(spaceId: string, member?: { idToken: string }, expected = 200) {
    const response = await printCodes(new Request("http://localhost/print", {
      headers: member ? { Authorization: "Bearer " + member.idToken } : {},
    }), context(spaceId));
    assert.equal(response.status, expected);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    return response.json();
  }

  const suffix = randomUUID().slice(0, 8);
  const schoolId = "school-" + suffix;
  const room = "room-" + suffix;
  const otherRoom = "other-" + suffix;
  const privateRoom = "private-" + suffix;
  const teacherProfile = { role: "teacher", schoolId, schoolRole: "school_teacher", schoolStatus: "active" };
  const [owner, colleague, observer, pupil, outsider] = await Promise.all([
    account("owner", teacherProfile), account("colleague", teacherProfile), account("observer", teacherProfile),
    account("pupil", { role: "student" }), account("outsider", { role: "teacher" }),
  ]);
  const school = db.doc("schools/" + schoolId);
  await school.set({ status: "active", allowPupilCodeAccess: true });
  for (const { uid } of [owner, colleague, observer]) {
    await school.collection("members").doc(uid).set({ uid, schoolId, role: "school_teacher", status: "active" });
  }
  const schoolAccount = db.doc("spaceMembers/" + room + "_" + pupil.uid);
  const schoolAccountAlias = db.doc("spaceMembers/" + room + "_account_alias");
  const privateAccount = db.doc("spaceMembers/" + privateRoom + "_" + pupil.uid);
  const privateAccountAlias = db.doc("spaceMembers/" + privateRoom + "_account_alias");
  await Promise.all([
    db.doc("spaces/" + room).set({ title: "Syntetisk skoleklasse", code: "DEMO01", ownerId: owner.uid, schoolId, isOpen: true }),
    db.doc("spaces/" + otherRoom).set({ code: "DEMO02", ownerId: owner.uid, schoolId, isOpen: true }),
    db.doc("spaces/" + privateRoom).set({ code: "DEMO03", ownerId: outsider.uid, isOpen: true }),
    db.doc("spaceMembers/" + room + "_" + colleague.uid).set({ uid: colleague.uid, spaceId: room, role: "co_teacher", active: true, archived: false, status: "active" }),
    db.doc("spaceMembers/" + room + "_" + observer.uid).set({ uid: observer.uid, spaceId: room, role: "observer", active: true, archived: false, status: "active" }),
    schoolAccount.set({
      uid: pupil.uid, participantId: pupil.uid, spaceId: room, role: "student", active: true, archived: false, status: "active",
      isAnon: false, displayName: "Kontoelev", studentCode: "ACC01", studentCodeKey: room + ":ACC01",
    }),
    schoolAccountAlias.set({
      uid: "school-guest-alias", participantId: pupil.uid, spaceId: room, role: "student", active: true, status: "active",
      isAnon: true, displayName: "Tidligere gjest", studentCode: "ACC02", studentCodeKey: room + ":ACC02",
    }),
    privateAccount.set({
      uid: pupil.uid, spaceId: privateRoom, role: "student", active: true, status: "active", isAnon: false, displayName: "Privat konto",
    }),
    privateAccountAlias.set({
      uid: "private-guest-alias", participantId: pupil.uid, spaceId: privateRoom, role: "student", active: true, status: "active",
      isAnon: true, displayName: "Tidligere privat gjest", studentCode: "ACC03", studentCodeKey: privateRoom + ":ACC03",
    }),
  ]);

  async function createSchoolCode(spaceId: string, displayName: string) {
    const response = await createStudent(new Request("http://localhost/create-student", {
      method: "POST", headers: { Authorization: "Bearer " + owner.idToken, "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: displayName + " Syntetisk", displayName }),
    }), context(spaceId));
    assert.equal(response.status, 200);
    const { member } = (await response.json()) as { member: { id: string; participantId: string; studentCode: string } };
    const ref = db.doc("spaceMembers/" + member.id);
    const pupilId = (await ref.get()).get("schoolPupilId");
    assert.equal(typeof pupilId, "string");
    return { ...member, ref, card: school.collection("spacePupils").doc(pupilId) };
  }
  const first = await createSchoolCode(room, "Alias");
  const older = await createSchoolCode(room, "Eldre kode");
  const removed = await createSchoolCode(room, "Fjernet elev");
  const linked = await createSchoolCode(room, "Koblet konto");
  const inOtherRoom = await createSchoolCode(otherRoom, "Annet rom");

  await Promise.all([
    older.card.update({ encryptedCode: FieldValue.delete() }),
    removed.ref.update({ active: false, status: "removed", archived: true }),
    linked.ref.update({ schoolPupilAccountUid: pupil.uid, schoolPupilCodeAccess: false }),
    db.doc("spaceMembers/" + room + "_stale").set({
      displayName: "Gammel koblet rad", participantId: linked.participantId, studentCode: "OLD01", studentCodeKey: room + ":OLD01",
      role: "student", spaceId: room, active: true, status: "active",
    }),
    db.doc("spaceMembers/" + room + "_legacy").set({
      displayName: "Romkodeelev", participantId: "legacy", studentCode: "AB3C4", studentCodeKey: room + ":AB3C4",
      role: "student", spaceId: room, active: true, status: "active",
    }),
    db.doc("spaceMembers/" + room + "_legacy_duplicate").set({
      displayName: "Samme kodeelev", participantId: "legacy", studentCode: "AB3C4", studentCodeKey: room + ":AB3C4",
      role: "student", spaceId: room, active: true, status: "active",
    }),
    db.doc("spaceMembers/" + room + "_removed_account").set({
      uid: "removed-account", participantId: "legacy", spaceId: room, role: "student", status: "removed", active: false, archived: true, isAnon: false,
    }),
    db.doc("spaceMembers/" + privateRoom + "_legacy").set({
      displayName: "Privat kodeelev", studentCode: "PRV23", studentCodeKey: privateRoom + ":PRV23", role: "student", spaceId: privateRoom, active: true, status: "active",
    }),
  ]);

  const accountRows = [schoolAccount, schoolAccountAlias, privateAccount, privateAccountAlias];
  const beforePrint = (await db.getAll(...accountRows)).map(row => row.data());
  const printed = await print(room, owner);
  assert.deepEqual(printed.room, { title: "Syntetisk skoleklasse", roomCode: "DEMO01", schoolId });
  assert.equal(printed.schoolCodes, "available");
  assert.equal(printed.unavailableSchoolCodes, 1);
  assert.equal(printed.students.length, 2);
  assert.deepEqual(printed.students.find((row: { kind: string }) => row.kind === "school"), {
    id: first.id, name: "Alias", studentCode: first.studentCode, kind: "school",
  });
  const serialized = JSON.stringify(printed);
  assert(serialized.includes("AB3C4"));
  for (const ignored of [removed.studentCode, linked.studentCode, inOtherRoom.studentCode, "Alias Syntetisk", "OLD01", "Kontoelev", "ACC01", "ACC02"]) {
    assert(!serialized.includes(ignored));
  }

  const coTeacher = await print(room, colleague);
  assert.equal(coTeacher.schoolCodes, "restricted");
  assert.deepEqual(coTeacher.students.map((row: { studentCode: string }) => row.studentCode), ["AB3C4"]);
  await print(room, observer, 403);
  await print(room, pupil, 403);
  await print(room, outsider, 403);
  await print(room, undefined, 401);

  const privateCodes = await print(privateRoom, outsider);
  assert.equal(privateCodes.room.schoolId, null);
  assert.deepEqual(privateCodes.students.map((row: { studentCode: string }) => row.studentCode), ["PRV23"]);
  assert.deepEqual((await db.getAll(...accountRows)).map(row => row.data()), beforePrint);

  const key = process.env.SCHOOL_PUPIL_CODE_ENCRYPTION_KEY;
  delete process.env.SCHOOL_PUPIL_CODE_ENCRYPTION_KEY;
  assert.equal((await print(room, owner, 503)).error, "pupil_code_read_failed");
  process.env.SCHOOL_PUPIL_CODE_ENCRYPTION_KEY = key;

  await school.update({ allowPupilCodeAccess: false });
  const disabled = await print(room, owner);
  assert.equal(disabled.schoolCodes, "disabled");
  assert.deepEqual(disabled.students, []);
  await school.update({ allowPupilCodeAccess: true });

  await db.doc("spaces/" + room).update({ roomArchived: true });
  await print(room, owner, 409);
});
