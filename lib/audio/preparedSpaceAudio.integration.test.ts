import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { initializeTestEnvironment, assertFails, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getBytes, getDownloadURL, ref } from "firebase/storage";
import { getAdmin } from "@/lib/firebaseAdmin";
import { GET } from "@/app/api/student/spaces/[spaceId]/assignments/[assignmentId]/prepared-audio/route";
import { preparedSpaceAudioText } from "./preparedSpaceAudio";
import { PreparedSpaceAudioError, preparedSpaceAudioObject, readPreparedSpaceAudio } from "./preparedSpaceAudio.server";

const project = "demo-spaces-prepared-audio";
const scope = { spaceId: "norwegian", assignmentId: "garden" };
const roomPath = "spaces/" + scope.spaceId;
const assignmentPath = roomPath + "/lessons/" + scope.assignmentId;
const schoolPath = "schools/school-a";
const memberPath = "spaceMembers/norwegian_pupil-a";
const original = "I hagen står et epletre. Det er tre røde epler på en gren.";
const question = "Hvor mange epler er det på grenen?";
const assignment = { status: "active", sourceType: "myContent", sourceId: "garden-source",
  title: "I hagen", language: "nb", sourceText: original, tasks: [{ id: "q1", type: "open", prompt: question }] };
const readyPath = assignmentPath + "/preparedAudio/";
const authHost = "127.0.0.1:9537";
const bucketName = project + ".appspot.com";
assert.equal(process.env.GOOGLE_CLOUD_PROJECT, project);
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, authHost);
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8537");
assert.equal(process.env.FIREBASE_STORAGE_EMULATOR_HOST, "127.0.0.1:9637");
process.env.FIREBASE_STORAGE_BUCKET = bucketName;
const app = initializeApp({ projectId: project, storageBucket: bucketName });
const { db, auth, storage } = getAdmin();
const tokens = new Map<string, string>();
let rules: RulesTestEnvironment;
const sha = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");
const textDigest = (text: string) => sha(preparedSpaceAudioText(text));

function tone(frequency: number) {
  const samples = 4000;
  const bytes = Buffer.alloc(44 + samples * 2);
  bytes.write("RIFF");
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(16000, 24);
  bytes.writeUInt32LE(32000, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) bytes.writeInt16LE(Math.round(500 * Math.sin(2 * Math.PI * frequency * i / 16000)), 44 + i * 2);
  return bytes;
}
const originalBytes = tone(330);
const questionBytes = tone(440);

async function seedAudio(part: string, text: string, bytes: Buffer) {
  const room = (await db.doc(roomPath).get()).createTime!;
  const lesson = (await db.doc(assignmentPath).get()).createTime!;
  const object = storage.bucket(bucketName).file(preparedSpaceAudioObject(scope, part));
  await object.save(bytes, { resumable: false, metadata: { contentType: "audio/wav", cacheControl: "private,no-store" } });
  const [metadata] = await object.getMetadata();
  await db.doc(readyPath + part).set({
    status: "ready", schoolId: "school-a", language: "nb", roomVersion: room.seconds + ":" + room.nanoseconds,
    assignmentVersion: lesson.seconds + ":" + lesson.nanoseconds, generation: String(metadata.generation),
    textDigest: textDigest(text), contentType: "audio/wav", size: bytes.length, digest: sha(bytes),
  });
}

before(async () => {
  rules = await initializeTestEnvironment({
    projectId: project,
    firestore: { host: "127.0.0.1", port: 8537, rules: await readFile("firestore.rules", "utf8") },
    storage: { host: "127.0.0.1", port: 9637, rules: await readFile("storage.rules", "utf8") },
  });
  await Promise.all([
    db.doc(schoolPath).set({ status: "active" }),
    db.doc("schools/school-b").set({ status: "active" }),
    db.doc(roomPath).set({ ownerId: "teacher", schoolId: "school-a", kind: "class", isOpen: true }),
    db.doc("spaces/other-room").set({ ownerId: "other-teacher", schoolId: "school-b", kind: "class", isOpen: true }),
    db.doc(assignmentPath).set(assignment),
    db.doc(roomPath + "/lessons/no-audio").set(assignment),
  ]);
  for (const [uid, room, role, status] of [
    ["pupil-a", scope.spaceId, "student", "active"],
    ["pupil-b", scope.spaceId, "student", "active"],
    ["pending", scope.spaceId, "student", "pending"],
    ["outsider", "other-room", "student", "active"],
    ["teacher", scope.spaceId, "teacher", "active"],
  ]) {
    const email = uid + "@example.test";
    const password = "local-prepared-audio-test";
    await auth.createUser({ uid, email, password, emailVerified: true });
    await db.doc("users/" + uid).set({ role });
    await db.doc(`spaceMembers/${room}_${uid}`).set({ uid, spaceId: room, participantId: uid, role, status, active: status === "active" });
    const login = await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=emulator`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    assert.equal(login.status, 200);
    tokens.set(uid, (await login.json()).idToken);
  }
  await seedAudio("original", original, originalBytes);
  await seedAudio("question-q1", question, questionBytes);
});

after(async () => {
  await rules?.cleanup();
  await deleteApp(app);
});

function request(uid: string | null, part?: string, text?: string, chosenScope = scope) {
  const url = new URL("http://localhost/api/student/spaces/audio");
  if (part) url.searchParams.set("part", part);
  const headers = new Headers();
  if (uid) headers.set("Authorization", "Bearer " + (tokens.get(uid) ?? "invalid"));
  if (text) headers.set("X-321school-Reading-Text", textDigest(text));
  return GET(new Request(url, { headers }), { params: Promise.resolve(chosenScope) });
}

test("two authorized pupils play identical private source and question WAVs", async () => {
  for (const uid of ["pupil-a", "pupil-b"]) {
    const list = await request(uid);
    assert.equal(list.status, 200);
    assert.deepEqual(await list.json(), { parts: ["original", "question-q1"] });
    for (const [part, text, bytes] of [["original", original, originalBytes], ["question-q1", question, questionBytes]] as const) {
      const response = await request(uid, part, text);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("cache-control"), "private,no-store");
      assert.equal(response.headers.get("content-type"), "audio/wav");
      assert.equal(response.headers.get("content-length"), String(bytes.length));
      assert.equal(response.headers.has("location"), false);
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes);
    }
  }
});

test("unverified sessions, pending pupils, other schools and teachers get no list or bytes", async () => {
  for (const [uid, status] of [[null, 401], ["invalid", 401], ["pending", 403], ["outsider", 403], ["teacher", 403]] as const) {
    for (const response of [await request(uid), await request(uid, "original", original)]) {
      assert.equal(response.status, status);
      assert.equal(response.headers.get("cache-control"), "private,no-store");
      assert.equal((await response.arrayBuffer()).byteLength, 0);
    }
  }
  const teacherMember = db.doc("spaceMembers/norwegian_teacher");
  await teacherMember.update({ role: "student" });
  try {
    assert.equal((await request("teacher", "original", original)).status, 403);
  } finally {
    await teacherMember.update({ role: "teacher" });
  }
  assert.equal((await request("pupil-a", "original", original, { ...scope, assignmentId: "no-audio" })).status, 404);
  assert.equal((await request("pupil-a", "question-missing", question)).status, 404);
});

test("Firestore and Storage deny direct reads, bearer URL creation and changes to attachments", async () => {
  const pupil = rules.authenticatedContext("pupil-a");
  const attachment = doc(pupil.firestore(), readyPath + "original");
  const object = ref(pupil.storage("gs://" + bucketName), preparedSpaceAudioObject(scope, "original"));
  await assertFails(getDoc(attachment));
  await assertFails(setDoc(attachment, { status: "ready" }));
  await assertFails(getBytes(object));
  await assertFails(getDownloadURL(object));
});

test("a changed question invalidates only its clip and a stale client text is refused", async () => {
  assert.equal((await request("pupil-a", "original", original + " Ny setning.")).status, 409);
  await db.doc(assignmentPath).update({ tasks: [{ ...assignment.tasks[0], prompt: "Hva vokser i hagen?" }] });
  try {
    assert.deepEqual(await (await request("pupil-a")).json(), { parts: ["original"] });
    assert.equal((await request("pupil-a", "question-q1", question)).status, 404);
    assert.equal((await request("pupil-a", "original", original)).status, 200);
  } finally {
    await db.doc(assignmentPath).update({ tasks: assignment.tasks });
  }
});

test("membership revoked during file lookup is rechecked before bytes are returned", async () => {
  const actor = await auth.verifyIdToken(tokens.get("pupil-a")!, true);
  try {
    await assert.rejects(readPreparedSpaceAudio(scope, actor, "original", textDigest(original), async () => {
      await db.doc(memberPath).update({ status: "removed", active: false });
      return actor;
    }), error => error instanceof PreparedSpaceAudioError && error.status === 403);
    assert.equal((await request("pupil-a", "original", original)).status, 403);
    assert.equal((await request("pupil-b", "original", original)).status, 200);
  } finally {
    await db.doc(memberPath).update({ status: "active", active: true });
  }
});

test("closed schools and trashed rooms cannot play, and restore preserves the same file", async () => {
  await db.doc(schoolPath).update({ status: "inactive" });
  try {
    assert.equal((await request("pupil-a", "original", original)).status, 403);
  } finally {
    await db.doc(schoolPath).update({ status: "active" });
  }
  await db.doc(roomPath).update({ deletedAt: 1 });
  try {
    assert.equal((await request("pupil-a", "original", original)).status, 403);
  } finally {
    await db.doc(roomPath).update({ deletedAt: null });
  }
  assert.deepEqual(Buffer.from(await (await request("pupil-a", "original", original)).arrayBuffer()), originalBytes);
});

test("a damaged descriptor and a recreated assignment cannot expose the old audio", async () => {
  await db.doc(readyPath + "original").update({ digest: "0".repeat(64) });
  assert.equal((await request("pupil-a", "original", original)).status, 503);
  await db.doc(assignmentPath).delete();
  assert.equal((await request("pupil-a", "original", original)).status, 404);
  await db.doc(assignmentPath).set(assignment);
  assert.deepEqual(await (await request("pupil-a")).json(), { parts: [] });
  assert.equal((await request("pupil-a", "question-q1", question)).status, 404);
});
