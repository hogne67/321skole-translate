import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { Timestamp } from "firebase-admin/firestore";
import { POST as publish } from "@/app/api/publish/route";
import { POST as assign } from "@/app/api/teacher/spaces/[spaceId]/assign/route";
import { GET as readLibrary } from "@/app/api/library/lessons/[lessonId]/prepared-audio/route";
import { GET as readSpaces } from "@/app/api/student/spaces/[spaceId]/assignments/[assignmentId]/prepared-audio/route";
import { getAdmin } from "@/lib/firebaseAdmin";
import { libraryAudioPilotProject } from "./libraryAudioPilot";
import { stageLibraryAudioPilot } from "./libraryAudioPilot.server";
import { LibraryPernilleAzureError } from "./libraryPernilleAzure.server";
import { runLocalLibraryPernilleBatch, runOneLocalLibraryPernilleJob } from "./libraryPernilleWorker.server";
import { encodePcmMp3 } from "./pcm-mp3.server";
import { preparedAudioDigest } from "./privatePreparedAudio.server";

const project = libraryAudioPilotProject;
assert.equal(process.env.GOOGLE_CLOUD_PROJECT, project);
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9538");
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8538");
assert.equal(process.env.FIREBASE_STORAGE_EMULATOR_HOST, "127.0.0.1:9638");
assert.equal(process.env.LOCAL_LIBRARY_AUDIO_PILOT, "true");
assert.equal(process.env.LOCAL_LIBRARY_PERNILLE_QUEUE, "true");
process.env.FIREBASE_STORAGE_BUCKET = project + ".appspot.com";
const app = initializeApp({ projectId: project, storageBucket: process.env.FIREBASE_STORAGE_BUCKET });
const { auth, db } = getAdmin();
const jobs = db.collection("libraryPernillePilotJobs");
const links = db.collection("libraryPernillePilotPublications");
const tokens = new Map<string, string>();
const manuscript = "Katten sitter på trappa.";
const newVersion = manuscript + " Det regner.";
const room = "pernille-practice-room";
const budget = db.doc("libraryPernillePilotBudgets/first-cohort");
let firstPublicationId: string;
let secondPublicationId: string;

before(async () => {
  for (const [uid, role, studentAccessMode] of [
    ["library-publisher", "teacher", null], ["practice-teacher", "teacher", null],
    ["practice-reader", "student", "self_study"], ["practice-pupil", "student", "space_only"],
    ["outside-pupil", "student", "space_only"],
  ] as const) {
    const email = uid + "@example.test";
    const password = "local-pernille-practice";
    await auth.createUser({ uid, email, password, emailVerified: true });
    await db.doc("users/" + uid).set({ role, plan: "plus", ...(studentAccessMode && { studentAccessMode }) });
    const response = await fetch("http://127.0.0.1:9538/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=emulator", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    assert.equal(response.status, 200);
    tokens.set(uid, (await response.json()).idToken);
  }
  await db.doc("libraryPernillePilotPublishers/library-publisher").set({
    state: "approved", policy: "321school-editorial-originals-v1",
  });
  await Promise.all([
    db.doc("schools/pernille-practice-school").set({ status: "active" }),
    db.doc("spaces/" + room).set({ ownerId: "library-publisher", schoolId: "pernille-practice-school", kind: "class", isOpen: true }),
    db.doc("spaceMembers/" + room + "_practice-pupil").set({
      uid: "practice-pupil", spaceId: room, participantId: "practice-pupil", role: "student", status: "active", active: true,
    }),
  ]);
});

after(async () => { await deleteApp(app); });

async function publishDraft(id: string, uid: string, showInLibrary = true) {
  const res = await publish(new Request("http://127.0.0.1/api/publish", {
    method: "POST",
    headers: { Authorization: "Bearer " + tokens.get(uid), "Content-Type": "application/json" },
    body: JSON.stringify({ id, visibility: "public", showInLibrary }),
  }));
  const payload = await res.json();
  assert.equal(res.status, 200, JSON.stringify(payload));
  assert.ok(payload.publishedId);
  return payload.publishedId as string;
}

function createDraft(id: string, fields: Record<string, unknown> = {}, ownerId = "library-publisher") {
  return db.doc("lessons/" + id).set({
    ownerId, title: "Øvingsleksjon " + id, language: "nb", level: "A2", sourceText: manuscript, tasks: [], ...fields,
  });
}

test("ordinary publisher gets one queued rendition for two lessons and unchanged republication", async () => {
  await createDraft("presentation-a2");
  const first = await publishDraft("presentation-a2", "library-publisher");
  firstPublicationId = first;
  await createDraft("presentation-a1", {
    level: "A1_START", textType: "reading_practice_one_to_three_syllables", sourceText: " **Kat-ten** sitter på trappa.\r\n",
  });
  const second = await publishDraft("presentation-a1", "library-publisher");
  secondPublicationId = second;
  assert.notEqual(first, second);
  assert.equal(await publishDraft("presentation-a1", "library-publisher"), second);

  const queue = await jobs.get();
  assert.equal(queue.size, 1);
  assert.equal((await links.get()).size, 2);
  const [job] = queue.docs;
  assert.equal(job.get("priority"), 0);
  assert.equal(job.get("state"), "queued");
  assert.equal(job.get("characterCount"), manuscript.length);
  assert.equal(job.get("voice"), "nb-NO-PernilleNeural");
  assert.equal(job.get("sourceText"), undefined);
  assert.equal((await links.doc(first).get()).get("renditionId"), job.id);
  assert.equal((await links.doc(second).get()).get("renditionId"), job.id);

  await db.doc("lessons/presentation-a1").update({ sourceText: newVersion });
  assert.equal(await publishDraft("presentation-a1", "library-publisher"), second);
  assert.equal((await jobs.get()).size, 2);
  assert.notEqual((await links.doc(second).get()).get("renditionId"), job.id);
  assert.equal((await links.doc(first).get()).get("renditionId"), job.id);
});

test("teacher drafts and out-of-scope originals cannot enter the Pernille queue", async () => {
  await createDraft("ordinary-teacher", { rightsCleared: true, editoriallyPublished: true }, "practice-teacher");
  await publishDraft("ordinary-teacher", "practice-teacher");
  await createDraft("translation", { isTranslation: true });
  await publishDraft("translation", "library-publisher");
  // Exercise the provider gate even when input has already passed a separate editorial control.
  await db.runTransaction(async tx => {
    await stageLibraryAudioPilot(tx, "public-contact-example", {
      ownerId: "library-publisher", signedBy: { uid: "library-publisher" },
      lessonId: "contact-example", status: "published", isActive: true, visibility: "public",
      showInLibrary: true, language: "nb", level: "A2", sourceText: "Kontakt elev@example.test.",
    });
  });
  await createDraft("library-hidden");
  await publishDraft("library-hidden", "library-publisher", false);
  assert.equal((await jobs.get()).size, 2);
  assert.equal((await links.get()).size, 2);
  assert.equal((await db.collection("ttsUsage").get()).size, 0);
});

test("ordinary publication still works when the pilot is off", async () => {
  process.env.LOCAL_LIBRARY_AUDIO_PILOT = "false";
  try {
    await createDraft("publication-off", { sourceText: "Katten sover inne." });
    await publishDraft("publication-off", "library-publisher");
    assert.equal((await jobs.get()).size, 2);
    assert.equal((await links.get()).size, 2);
  } finally {
    process.env.LOCAL_LIBRARY_AUDIO_PILOT = "true";
  }
});

async function setBudget(ids: string[], capMicroNok = 10_000_000) {
  await budget.set({
    state: "running", capMicroNok, rateMicroNokPerMillion: 147_149_300,
    reservedMicroNok: 0, estimatedBilledMicroNok: 0, active: 0, permittedRenditions: ids,
  });
}

async function practiceMp3() {
  const pcm = Buffer.alloc(24_000 * 2);
  for (let i = 0; i < pcm.length / 2; i++) pcm.writeInt16LE(Math.round(600 * Math.sin(i * 0.12)), i * 2);
  return encodePcmMp3(pcm, new AbortController().signal, 64_000, 96);
}

function playbackHeaders(uid: string, text: string) {
  return { Authorization: "Bearer " + tokens.get(uid), "X-321school-Reading-Text": preparedAudioDigest(text) };
}

test("a timed batch drains the publication queue in level order and both readers get the same MP3", async () => {
  const eligible = (await jobs.get()).docs.map(doc => doc.id);
  await setBudget(eligible);
  const bytes = await practiceMp3();
  const seen: string[] = [];
  const synthesize = async (text: string) => {
    seen.push(text);
    return bytes;
  };
  assert.deepEqual(await runLocalLibraryPernilleBatch(5, synthesize), ["ready", "ready", "empty"]);
  assert.deepEqual(seen, [newVersion, manuscript]);
  assert.deepEqual(await runLocalLibraryPernilleBatch(5, synthesize), ["empty"]);
  assert.equal(seen.length, 2);
  const spent = (await budget.get()).data()!;
  assert.equal(spent.reservedMicroNok, 0);
  assert.equal(spent.estimatedBilledMicroNok, Math.ceil(manuscript.length * 147.1493) + Math.ceil(newVersion.length * 147.1493));

  const res = await assign(new Request("http://127.0.0.1/api/teacher/spaces/" + room + "/assign", {
    method: "POST", headers: { Authorization: "Bearer " + tokens.get("library-publisher"), "Content-Type": "application/json" },
    body: JSON.stringify({ sourceType: "library", sourceId: secondPublicationId }),
  }), { params: Promise.resolve({ spaceId: room }) });
  const assigned = await res.json();
  assert.equal(res.status, 200, JSON.stringify(assigned));
  assert.ok(assigned.assignmentId);
  const library = await readLibrary(new Request("http://127.0.0.1/prepared-audio", {
    headers: playbackHeaders("practice-reader", newVersion),
  }), { params: Promise.resolve({ lessonId: secondPublicationId }) });
  const getSpaces = (uid: string, query = "part=original") => readSpaces(new Request("http://127.0.0.1/prepared-audio?" + query, {
    headers: playbackHeaders(uid, newVersion),
  }), { params: Promise.resolve({ spaceId: room, assignmentId: assigned.assignmentId }) });
  const libraryOriginal = "rendition=library&part=original";
  assert.deepEqual(await (await getSpaces("library-publisher", "rendition=library")).json(), { parts: ["original"] });
  for (const audio of [library, await getSpaces("practice-pupil"),
    await getSpaces("practice-pupil", libraryOriginal), await getSpaces("library-publisher", libraryOriginal)]) {
    assert.equal(audio.status, 200);
    assert.equal(audio.headers.get("Content-Type"), "audio/mpeg");
    assert.deepEqual(Buffer.from(await audio.arrayBuffer()), bytes);
  }
  assert.equal((await getSpaces("outside-pupil")).status, 403);
  assert.equal((await getSpaces("outside-pupil", libraryOriginal)).status, 403);
  assert.equal((await getSpaces("practice-teacher", libraryOriginal)).status, 403);
  assert.equal((await getSpaces("library-publisher")).status, 403);
  assert.equal((await getSpaces("library-publisher", "rendition=library&part=question-123")).status, 400);
  assert.equal((await readLibrary(new Request("http://127.0.0.1/prepared-audio", {
    headers: playbackHeaders("practice-reader", newVersion),
  }), { params: Promise.resolve({ lessonId: firstPublicationId }) })).status, 204);
});

test("an unaffordable job and an unknown dispatch cannot cause new provider work", async () => {
  await createDraft("worker-unknown", { sourceText: "Ei grein ligger i grøfta." });
  const id = await publishDraft("worker-unknown", "library-publisher");
  const renditionId = (await links.doc(id).get()).get("renditionId") as string;
  let requests = 0;
  const synthesize = async () => {
    requests++;
    throw new LibraryPernilleAzureError(503);
  };
  await setBudget([renditionId], 1);
  assert.equal(await runOneLocalLibraryPernilleJob(synthesize), "budget");
  assert.equal(requests, 0);
  await setBudget([renditionId]);
  assert.equal(await runOneLocalLibraryPernilleJob(synthesize), "unknown");
  const recorded = await jobs.doc(renditionId).get();
  assert.equal(recorded.get("state"), "unknown");
  assert.equal(recorded.get("httpStatus"), 503);
  assert.ok((await budget.get()).get("reservedMicroNok") > 0);
  assert.equal(await runOneLocalLibraryPernilleJob(synthesize), "paused");
  assert.equal(requests, 1);

  // Emulate a separate process that stopped after its durable dispatch marker.
  await createDraft("worker-lost", { sourceText: "En båt kommer sørfra." });
  const lost = await publishDraft("worker-lost", "library-publisher");
  const lostRendition = (await links.doc(lost).get()).get("renditionId") as string;
  await setBudget([lostRendition]);
  await budget.update({ active: 1, reservedMicroNok: 5000 });
  await jobs.doc(lostRendition).update({
    state: "dispatching", attemptId: "stopped-practice-process", reservedMicroNok: 5000,
    startedAt: Timestamp.fromMillis(Date.now() - 11 * 60 * 1000),
  });
  assert.equal(await runOneLocalLibraryPernilleJob(synthesize), "paused");
  assert.equal((await jobs.doc(lostRendition).get()).get("state"), "unknown");
  assert.equal((await budget.get()).get("reservedMicroNok"), 5000);
  assert.equal(requests, 1);
});
