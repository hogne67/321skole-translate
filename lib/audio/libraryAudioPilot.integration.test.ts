import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { assertFails, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getBytes, getDownloadURL, ref } from "firebase/storage";
import { getAdmin } from "@/lib/firebaseAdmin";
import { TABLE_READING_EXAMPLE } from "@/lib/a1start/readingPractice";
import { POST as publish } from "@/app/api/publish/route";
import { POST as assign } from "@/app/api/teacher/spaces/[spaceId]/assign/route";
import { GET as libraryAudio } from "@/app/api/library/lessons/[lessonId]/prepared-audio/route";
import { GET as spacesAudio } from "@/app/api/student/spaces/[spaceId]/assignments/[assignmentId]/prepared-audio/route";
import { libraryAudioPilotProject, libraryAudioPilotProfile } from "./libraryAudioPilot";
import { libraryAudioPilotEnabled, libraryAudioPilotJobs, runLibraryAudioPilotJob } from "./libraryAudioPilot.server";
import { preparedSpaceAudioText } from "./preparedSpaceAudio";
import { preparedAudioDigest } from "./privatePreparedAudio.server";

const project = libraryAudioPilotProject;
assert.equal(process.env.GOOGLE_CLOUD_PROJECT, project);
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9538");
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8538");
assert.equal(process.env.FIREBASE_STORAGE_EMULATOR_HOST, "127.0.0.1:9638");
assert.equal(process.env.LOCAL_LIBRARY_AUDIO_PILOT, "true");
process.env.FIREBASE_STORAGE_BUCKET = project + ".appspot.com";
const app = initializeApp({ projectId: project, storageBucket: process.env.FIREBASE_STORAGE_BUCKET });
const { db, auth, storage } = getAdmin();
const jobCollection = db.collection(libraryAudioPilotJobs);
const tokens = new Map<string, string>();
let rules: RulesTestEnvironment;
const room = "practice-class";
const texts = {
  "pa-bordet": TABLE_READING_EXAMPLE.text,
  "i-hagen": "I hagen står et epletre. Det er tre røde epler på en gren. En liten fugl sitter i treet.",
};
const edited = texts["i-hagen"] + " Så flyr fuglen bort.";
const oldOutputs = new Map<string, { publishedId: string; assignmentId: string; bytes: Buffer }>();
const digest = (text: string) => preparedAudioDigest(preparedSpaceAudioText(text));

function req(route: string, uid: string | null, init: RequestInit = {}, text?: string) {
  const headers = new Headers(init.headers);
  if (uid) headers.set("Authorization", "Bearer " + tokens.get(uid));
  if (text) headers.set("X-321school-Reading-Text", digest(text));
  return new Request("http://127.0.0.1" + route, { ...init, headers });
}

async function publishDraft(draftId: string, uid = "editor", visibility = "public") {
  const response = await publish(req("/api/publish", uid, { method: "POST", body: JSON.stringify({ id: draftId, visibility }) }));
  const payload = await response.json();
  assert.equal(response.status, 200, JSON.stringify(payload));
  assert.equal(payload.ok, true);
  return payload.publishedId as string;
}

async function assignLibrary(publicationId: string) {
  const res = await assign(req("/api/teacher/spaces/" + room + "/assign", "teacher", { method: "POST",
    body: JSON.stringify({ sourceType: "library", sourceId: publicationId }),
  }), { params: Promise.resolve({ spaceId: room }) });
  const data = await res.json();
  assert.equal(res.status, 200, JSON.stringify(data));
  assert.ok(data.assignmentId);
  return data.assignmentId as string;
}

function getLibrary(lessonId: string, text: string, uid: string | null = "reader") {
  return libraryAudio(req("/api/library/audio", uid, {}, text), { params: Promise.resolve({ lessonId }) });
}

function getSpaces(assignmentId: string, text: string, uid: string | null = "pupil") {
  return spacesAudio(req("/api/student/spaces/audio?part=original", uid, {}, text),
    { params: Promise.resolve({ spaceId: room, assignmentId }) });
}

function fixtureWav(text: string) {
  const rate = 16000;
  const samples = 4000;
  const bytes = Buffer.alloc(44 + samples * 2);
  bytes.write("RIFF");
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(rate, 24);
  bytes.writeUInt32LE(rate * 2, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(samples * 2, 40);
  const frequency = text === texts["pa-bordet"] ? 300 : 450;
  for (let sample = 0; sample < samples; sample++) {
    bytes.writeInt16LE(Math.round(600 * Math.sin(2 * Math.PI * frequency * sample / rate)), 44 + sample * 2);
  }
  return bytes;
}

before(async () => {
  rules = await initializeTestEnvironment({
    projectId: project,
    firestore: { host: "127.0.0.1", port: 8538, rules: await readFile("firestore.rules", "utf8") },
    storage: { host: "127.0.0.1", port: 9638, rules: await readFile("storage.rules", "utf8") },
  });
  for (const [uid, role, studentAccessMode] of [
    ["editor", "teacher", null], ["teacher", "teacher", null], ["reader", "student", "self_study"],
    ["pupil", "student", "space_only"], ["outsider", "student", "space_only"],
  ] as const) {
    const email = uid + "@example.test";
    const password = "practice-library-local";
    await auth.createUser({ uid, email, password, emailVerified: true });
    await db.doc("users/" + uid).set({ role, plan: "plus", ...(studentAccessMode && { studentAccessMode }) });
    const login = await fetch("http://127.0.0.1:9538/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=emulator", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    assert.equal(login.status, 200);
    tokens.set(uid, (await login.json()).idToken);
  }
  await Promise.all([
    db.doc("schools/practice-school").set({ status: "active" }),
    db.doc("spaces/" + room).set({ ownerId: "teacher", schoolId: "practice-school", kind: "class", isOpen: true }),
    db.doc("spaceMembers/" + room + "_pupil").set({ uid: "pupil", spaceId: room, participantId: "pupil", role: "student", status: "active", active: true }),
  ]);
  for (const [id, text] of Object.entries(texts)) {
    await db.doc("lessons/" + id).set({
      ownerId: "editor", title: id === "pa-bordet" ? "På bordet" : "I hagen",
      sourceText: text, language: "nb", level: "A2", tasks: [],
    });
    await db.doc("libraryAudioPilotEditorial/" + id).set({
      ownerId: "editor", policy: "321school-own-library-bokmal-v1",
      rightsCleared: true, personFree: true, editoriallyPublished: true,
      practiceManuscripts: [digest(text), ...(id === "i-hagen" ? [digest(edited)] : [])],
    });
  }
});

after(async () => {
  await rules?.cleanup();
  await deleteApp(app);
});

test("ordinary publication enqueues both texts, with one local background render per revision", async () => {
  const gate = Promise.withResolvers<void>();
  const rendered: string[] = [];
  // Independent local runner waits while publication is exercised.
  const worker = (async () => {
    await gate.promise;
    for (let attempt = 0; attempt < 15; attempt++) {
      const jobs = await jobCollection.where("state", "==", "queued").get();
      await Promise.all(jobs.docs.flatMap(job => [0, 1].map(() => runLibraryAudioPilotJob(job.id, async text => {
        rendered.push(text);
        await delay(50);
        return fixtureWav(text);
      }))));
      if (rendered.length >= 2) return;
      await delay(100);
    }
    throw new Error("Local audio worker did not complete");
  })();
  const entries: [keyof typeof texts, string][] = [["pa-bordet", ""], ["i-hagen", ""]];
  for (const entry of entries) entry[1] = await publishDraft(entry[0]);
  assert.equal((await jobCollection.where("state", "==", "queued").get()).size, 2);
  assert.equal(rendered.length, 0);
  assert.equal((await getLibrary(entries[0][1], texts["pa-bordet"])).status, 204);
  assert.equal(await publishDraft("pa-bordet"), entries[0][1]);
  assert.equal((await jobCollection.get()).size, 2);
  gate.resolve();
  await worker;
  assert.deepEqual(rendered.toSorted(), Object.values(texts).toSorted());
  const jobs = await jobCollection.get();
  assert.ok(jobs.docs.every(job => job.get("state") === "ready" && job.get("source") === libraryAudioPilotProfile.source));
  assert.equal((await storage.bucket(project + ".appspot.com").getFiles({ prefix: "private-library-audio-pilot/" }))[0].length, 2);

  for (const [id, publishedId] of entries) {
    const assignmentId = await assignLibrary(publishedId);
    const library = await getLibrary(publishedId, texts[id]);
    const spaces = await getSpaces(assignmentId, texts[id]);
    assert.equal(library.status, 200);
    assert.equal(spaces.status, 200);
    assert.equal(library.headers.get("Cache-Control"), "private,no-store");
    assert.equal(spaces.headers.get("Cache-Control"), "private,no-store");
    assert.equal(library.headers.get("Content-Type"), "audio/wav");
    assert.equal(spaces.headers.get("Content-Type"), "audio/wav");
    const libraryBytes = Buffer.from(await library.arrayBuffer());
    assert.deepEqual(libraryBytes, fixtureWav(texts[id]));
    assert.deepEqual(Buffer.from(await spaces.arrayBuffer()), libraryBytes);
    oldOutputs.set(id, { publishedId, assignmentId, bytes: libraryBytes });
  }
  assert.equal((await storage.bucket(project + ".appspot.com").getFiles({ prefix: "private-library-audio-pilot/" }))[0].length, 2);
  assert.equal((await db.collection("ttsUsage").get()).size, 0);
});

test("a teacher draft cannot opt into the editorial category, and the queue stays off outside the pilot", async () => {
  await db.doc("lessons/teacher-copy").set({
    ownerId: "teacher", title: "Kopi", sourceText: texts["i-hagen"], language: "nb",
    rightsCleared: true, personFree: true, editoriallyPublished: true,
  });
  await publishDraft("teacher-copy", "teacher");
  assert.equal((await jobCollection.get()).size, 2);
  process.env.LOCAL_LIBRARY_AUDIO_PILOT = "false";
  try {
    assert.equal(libraryAudioPilotEnabled(), false);
    assert.equal((await getLibrary(oldOutputs.get("i-hagen")!.publishedId, texts["i-hagen"])).status, 404);
    assert.equal((await getSpaces(oldOutputs.get("i-hagen")!.assignmentId, texts["i-hagen"])).status, 404);
  } finally {
    process.env.LOCAL_LIBRARY_AUDIO_PILOT = "true";
  }
});

test("library audio preserves sign-in policy and Spaces rechecks actual room access", async () => {
  const file = oldOutputs.get("pa-bordet")!;
  const job = (await jobCollection.where("publicationId", "==", file.publishedId).get()).docs[0];
  const pupil = rules.authenticatedContext("pupil");
  const jobDoc = doc(pupil.firestore(), job.ref.path);
  const editorialDoc = doc(pupil.firestore(), "libraryAudioPilotEditorial/pa-bordet");
  const object = ref(pupil.storage("gs://" + project + ".appspot.com"), "private-library-audio-pilot/" + job.id + ".wav");
  await assertFails(getDoc(jobDoc));
  await assertFails(setDoc(editorialDoc, { rightsCleared: true }));
  await assertFails(getBytes(object));
  await assertFails(getDownloadURL(object));
  assert.equal((await getLibrary(file.publishedId, texts["pa-bordet"], null)).status, 401);
  assert.equal((await getLibrary(file.publishedId, texts["pa-bordet"], "pupil")).status, 403);
  assert.equal((await getSpaces(file.assignmentId, texts["pa-bordet"], "outsider")).status, 403);
  const member = db.doc("spaceMembers/" + room + "_pupil");
  await member.update({ status: "removed", active: false });
  try {
    assert.equal((await getSpaces(file.assignmentId, texts["pa-bordet"])).status, 403);
    assert.equal((await getLibrary(file.publishedId, texts["pa-bordet"])).status, 200);
  } finally {
    await member.update({ status: "active", active: true });
  }
});

test("an edited text gets its own job and the previous recording cannot replace it", async () => {
  const old = oldOutputs.get("i-hagen")!;
  await db.doc("lessons/i-hagen").update({ sourceText: edited });
  assert.equal(await publishDraft("i-hagen"), old.publishedId);
  assert.equal((await getLibrary(old.publishedId, edited)).status, 204);
  assert.equal((await getLibrary(old.publishedId, texts["i-hagen"])).status, 204);
  assert.equal((await getSpaces(old.assignmentId, texts["i-hagen"])).status, 404);
  const jobs = await jobCollection.where("state", "==", "queued").get();
  assert.equal(jobs.size, 1);
  let attempts = 0;
  const failed = async () => { attempts++; throw new Error("Simulated transport error"); };
  assert.equal(await runLibraryAudioPilotJob(jobs.docs[0].id, failed), false);
  assert.equal(await runLibraryAudioPilotJob(jobs.docs[0].id, failed), false);
  assert.equal(attempts, 1);
  assert.equal((await jobs.docs[0].ref.get()).get("state"), "failed");
  assert.equal((await getLibrary(old.publishedId, edited)).status, 204);
  assert.equal((await jobCollection.get()).size, 3);
});
