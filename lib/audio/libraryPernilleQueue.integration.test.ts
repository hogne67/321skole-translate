import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { POST as publish } from "@/app/api/publish/route";
import { getAdmin } from "@/lib/firebaseAdmin";
import { libraryAudioPilotProject } from "./libraryAudioPilot";
import { stageLibraryAudioPilot } from "./libraryAudioPilot.server";

const project = libraryAudioPilotProject;
assert.equal(process.env.GOOGLE_CLOUD_PROJECT, project);
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9538");
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8538");
assert.equal(process.env.FIREBASE_STORAGE_EMULATOR_HOST, "127.0.0.1:9638");
assert.equal(process.env.LOCAL_LIBRARY_AUDIO_PILOT, "true");
assert.equal(process.env.LOCAL_LIBRARY_PERNILLE_QUEUE, "true");
const app = initializeApp({ projectId: project });
const { auth, db } = getAdmin();
const jobs = db.collection("libraryPernillePilotJobs");
const links = db.collection("libraryPernillePilotPublications");
const tokens = new Map<string, string>();
const manuscript = "Katten sitter på trappa.";

before(async () => {
  for (const uid of ["library-publisher", "practice-teacher"]) {
    const email = uid + "@example.test";
    const password = "local-pernille-practice";
    await auth.createUser({ uid, email, password, emailVerified: true });
    await db.doc("users/" + uid).set({ role: "teacher", plan: "plus" });
    const response = await fetch("http://127.0.0.1:9538/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=emulator", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    assert.equal(response.status, 200);
    tokens.set(uid, (await response.json()).idToken);
  }
  await db.doc("libraryPernillePilotPublishers/library-publisher").set({
    state: "approved", policy: "321school-editorial-originals-v1",
  });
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
  await createDraft("presentation-a1", {
    level: "A1_START", textType: "reading_practice_one_to_three_syllables", sourceText: " **Kat-ten** sitter på trappa.\r\n",
  });
  const second = await publishDraft("presentation-a1", "library-publisher");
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

  await db.doc("lessons/presentation-a1").update({ sourceText: manuscript + " Det regner." });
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
