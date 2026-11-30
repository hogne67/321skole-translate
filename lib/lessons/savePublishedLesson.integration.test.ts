import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { test } from "node:test";
import { cert, deleteApp as deleteAdminApp, initializeApp as initializeAdminApp } from "firebase-admin/app";
import { getFirestore as getAdminFirestore, Timestamp } from "firebase-admin/firestore";
import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, signInAnonymously, signOut } from "firebase/auth";
import { POST } from "../../app/api/content/save-published-lesson/route";

const projectId = "demo-preserve-student-drafts";
const firestore = /^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? "");
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "";

test("adding a published assignment preserves saved student work", {
  skip: !firestore || !/^127\.0\.0\.1:\d+$/.test(authHost) || process.env.GOOGLE_CLOUD_PROJECT !== projectId,
}, async (t) => {
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  const admin = initializeAdminApp({ projectId, credential: cert({ projectId, clientEmail: "test@example.invalid", privateKey }) });
  const client = initializeApp({ projectId, apiKey: "synthetic-only", authDomain: projectId + ".example.invalid" });
  t.after(async () => {
    await deleteApp(client);
    await deleteAdminApp(admin);
  });
  const db = getAdminFirestore(admin);
  const auth = getAuth(client);
  connectAuthEmulator(auth, "http://" + authHost, { disableWarnings: true });
  const { user } = await createUserWithEmailAndPassword(auth, "student@example.invalid", "synthetic-test-password");
  const uid = user.uid;
  const token = await user.getIdToken();
  const practice = (lessonId: string) => db.collection("practiceSubmissions").doc(`${uid}_${lessonId}`);
  const legacy = (lessonId: string) => db.collection("submissions").doc(`${uid}_${lessonId}`);
  const submit = (lessonId: string, bearer: string = token) => POST(new Request("http://127.0.0.1/api/content/save-published-lesson", {
    method: "POST",
    headers: { authorization: `Bearer ${bearer}`, "content-type": "application/json" },
    body: JSON.stringify({ lessonId, title: "Syntetisk oppgave" }),
  }));

  await t.test("concurrent first saves initialize one blank draft", async () => {
    const responses = await Promise.all([submit("new"), submit("new")]);
    assert.deepEqual(responses.map(({ status }) => status), [200, 200]);
    const result = await practice("new").get();
    assert.equal(result.get("uid"), uid);
    assert.equal(result.get("lessonId"), "new");
    assert.deepEqual(result.get("answers"), {});
    assert.equal(result.get("status"), "draft");
    assert.ok(result.get("createdAt") instanceof Timestamp);
    assert.equal((await legacy("new").get()).exists, false);
  });

  await t.test("repeat saves leave draft and submitted records untouched", async () => {
    for (const status of ["draft", "submitted"]) {
      const ref = practice(status);
      await ref.set({ uid, lessonId: status, status, answers: { answer: "Elevens svar" }, feedback: "Tilbakemelding", updatedAt: Timestamp.fromMillis(1000) });
      const before = await ref.get();
      assert.equal((await submit(status)).status, 200);
      const after = await ref.get();
      assert.deepEqual(after.data(), before.data());
      assert.deepEqual(after.updateTime, before.updateTime);
    }
  });

  await t.test("older answers and delivery status follow the lesson into practice", async () => {
    const ref = legacy("older");
    const record = {
      uid, publishedLessonId: "older", status: "submitted", answers: { answer: "Tidligere svar" },
      createdAt: Timestamp.fromMillis(1000), submittedAt: Timestamp.fromMillis(2000),
    };
    await ref.set(record);
    assert.equal((await submit("older")).status, 200);
    const saved = await practice("older").get();
    assert.deepEqual(saved.get("answers"), record.answers);
    assert.equal(saved.get("status"), "submitted");
    assert.deepEqual(saved.get("updatedAt"), record.submittedAt);
    assert.deepEqual((await ref.get()).data(), record);
  });

  await t.test("guest and disabled accounts cannot use the account save route", async () => {
    await db.collection("users").doc(uid).set({ disabled: true });
    assert.equal((await submit("disabled")).status, 403);
    assert.equal((await practice("disabled").get()).exists, false);

    await signOut(auth);
    const guest = await signInAnonymously(auth);
    assert.equal((await submit("guest", await guest.user.getIdToken())).status, 403);
    assert.equal((await db.collection("practiceSubmissions").doc(`${guest.user.uid}_guest`).get()).exists, false);
  });
});
