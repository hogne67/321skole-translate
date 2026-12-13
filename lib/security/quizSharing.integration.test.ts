import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, mock, test } from "node:test";
import { assertFails, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { NextRequest } from "next/server";
import OpenAI from "openai";

import { POST as generate } from "@/app/api/tools/quiz-generator/route";
import { POST as save } from "@/app/api/producer/save-quiz/route";
import { POST as share } from "@/app/api/quiz/share/route";
import { POST as publish } from "@/app/api/publish/route";
import { POST as start } from "@/app/api/quiz-sessions/start/route";
import { GET as byCode } from "@/app/api/quiz-sessions/by-code/[code]/route";
import { POST as join } from "@/app/api/quiz-sessions/[sessionId]/join/route";
import { canReadOpenQuiz, type QuizSource } from "@/lib/quizPublishing";
import { quizSourceCollection, recordQuizSource } from "@/lib/quizPublishing.server";

const projectId = "demo-quiz-sharing";
const app = initializeApp({ projectId });
const db = getFirestore(app);
const oldKey = process.env.OPENAI_API_KEY;
const sourceText = "Syntetisk øvingstekst om temaet. Denne teksten brukes bare til å prøve deling.";
const questions = ["Første spørsmål", "Andre spørsmål", "Tredje spørsmål"].map(question => ({
  type: "multiple_choice", question, options: ["Første svar", "Andre svar"], correctIndex: 1, explanation: "Syntetisk forklaring.", seconds: 25,
}));
let env: RulesTestEnvironment;

before(async () => {
  const emulator = process.env.FIRESTORE_EMULATOR_HOST?.match(/^127\.0\.0\.1:(\d+)$/);
  assert.ok(emulator, "Quizprøven krever en isolert lokal Firestore-emulator.");
  env = await initializeTestEnvironment({
    projectId,
    firestore: { host: "127.0.0.1", port: Number(emulator[1]), rules: await readFile("firestore.rules", "utf8") },
  });
  process.env.OPENAI_API_KEY = "isolated-quiz-test-no-network";
  const fetchLocal = globalThis.fetch;
  mock.method(globalThis, "fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    assert.equal(url.hostname, "127.0.0.1", "Testen bruker kun lokal nettverkstrafikk.");
    return fetchLocal(input, init);
  });
  mock.method(getAuth(app), "verifyIdToken", async (uid: string) => ({
    uid, email_verified: true, auth_time: Math.floor(Date.now() / 1000), firebase: { sign_in_provider: "password" },
  }));
  mock.method(OpenAI.Responses.prototype, "create", async () => ({
    output_text: JSON.stringify({ title: "Syntetisk quiz", questions }),
  }));
  mock.method(OpenAI.Files.prototype, "create", async () => ({ id: "synthetic-pdf" }));
  mock.method(OpenAI.Files.prototype, "delete", async () => ({ deleted: true }));

  const users = {
    approved: { role: "teacher", teacherStatus: "approved", email: "quiz@example.test" },
    teacher: { role: "teacher", teacherStatus: "pending" },
    partner: { role: "creator", partnerAccess: true, partnerStatus: "active" },
    pendingPartner: { role: "teacher", partnerAccess: true, partnerStatus: "pending" },
    admin: { role: "admin" },
    permittedTeacher: { role: "teacher", caps: { publish: true } },
  };
  await Promise.all(Object.entries(users).map(([uid, profile]) => db.doc("users/" + uid).set({ plan: "plus", ...profile })));
});

after(async () => {
  mock.restoreAll();
  if (oldKey === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = oldKey;
  await env?.cleanup();
  await deleteApp(app);
});

function request(uid: string | null, body: object | FormData) {
  const headers = new Headers(uid ? { authorization: "Bearer " + uid } : {});
  if (!(body instanceof FormData)) headers.set("content-type", "application/json");
  return new NextRequest("http://localhost/synthetic", {
    method: "POST", headers, body: body instanceof FormData ? body : JSON.stringify(body),
  });
}

async function expectStatus(response: Response, status: number) {
  const raw = await response.text();
  assert.equal(response.status, status, raw);
  return JSON.parse(raw) as Record<string, unknown>;
}

async function savedQuiz(uid: string, source: QuizSource) {
  const generationId = await recordQuizSource(db, uid, source);
  await expectStatus(await save(request(uid, {
    generationId, title: "Syntetisk quiz", description: "Allment quizinnhold.", sourceMode: "topic",
    sourceText, coverImagePrompt: "Internt bildegrunnlag", questions,
  })), 200);
  return generationId;
}

test("lesson and PDF provenance follows generation, save and edit, and blocks both open surfaces", async () => {
  const pdf = new FormData();
  pdf.set("file", new File(["%PDF-1.4 synthetic"], "synthetic.pdf", { type: "application/pdf" }));
  for (const [source, body] of [
    ["lesson", { sourceMode: "lesson", topic: "Leseøving", sourceText }],
    ["pdf", pdf],
  ] as const) {
    const generated = await expectStatus(await generate(request("approved", body)), 200);
    const id = String(generated.generationId);
    assert.equal((await db.doc(quizSourceCollection + "/" + id).get()).get("source"), source);
    await expectStatus(await save(request("approved", { ...generated, sourceMode: "topic" })), 200);
    await expectStatus(await save(request("approved", { ...generated, id, generationId: undefined, sourceMode: "topic" })), 200);
    assert.equal((await db.doc("lessons/" + id).get()).get("quizSource"), source);
    await expectStatus(await share(request("approved", { lessonId: id })), 403);
    await expectStatus(await publish(request("approved", { id, visibility: "unlisted" })), 403);
    await expectStatus(await publish(request("approved", { id, visibility: "public" })), 403);
    assert.equal((await db.collection("published_lessons").where("lessonId", "==", id).get()).size, 0);

    const live = await expectStatus(await start(request("approved", { lessonId: id })), 200);
    assert.match(String(live.code), /^[A-Z0-9]{6}$/);
    const lookup = await expectStatus(await byCode(new NextRequest("http://localhost/synthetic"), {
      params: Promise.resolve({ code: String(live.code) }),
    }), 200);
    assert.equal(lookup.sessionId, live.sessionId);
    await expectStatus(await join(request(null, { alias: "Øvingsdeltaker" }), {
      params: Promise.resolve({ sessionId: String(live.sessionId) }),
    }), 200);
  }
});

test("publisher approval is independent of open sharing for a verified topic", async () => {
  for (const [uid, approved] of [
    ["teacher", false], ["pendingPartner", false], ["admin", false],
    ["approved", true], ["partner", true], ["permittedTeacher", true],
  ] as const) {
    const id = await savedQuiz(uid, "topic");
    await expectStatus(await share(request(uid, { lessonId: id })), 200);
    await expectStatus(await publish(request(uid, { id, visibility: "public" })), approved ? 200 : 403);
  }
});

test("a permitted pasted-text quiz shares only player content and can later be published", async () => {
  const id = await savedQuiz("approved", "paste");
  const shared = await expectStatus(await share(request("approved", { lessonId: id })), 200);
  const ref = db.doc("published_lessons/" + shared.publishedId);
  const prior = (await ref.get()).data();
  assert.equal(prior?.visibility, "unlisted");
  assert.equal(prior?.quiz?.questions?.[0]?.seconds, 25);
  assert.equal(prior?.quiz?.questions?.[0]?.correctIndex, 1);
  assert.ok(canReadOpenQuiz(prior));
  assert.equal(prior?.sourceText, undefined);
  assert.equal(prior?.text, undefined);
  assert.equal(prior?.coverImagePrompt, undefined);
  assert.equal(prior?.quiz?.sourceText, undefined);
  assert.equal(prior?.signedBy?.emailSnapshot, undefined);

  await ref.update({ sourceText, "quiz.sourceText": sourceText, ratingCount: 2, ratingSum: 9 });
  const published = await expectStatus(await publish(request("approved", { id, visibility: "public" })), 200);
  assert.equal(published.publishedId, shared.publishedId);
  const publicCopy = (await ref.get()).data();
  assert.equal(publicCopy?.visibility, "public");
  assert.equal(publicCopy?.ratingCount, 2);
  assert.equal(publicCopy?.sourceText, undefined);
  assert.equal(publicCopy?.quiz?.sourceText, undefined);
});

test("origin belongs to the generating account and old undifferentiated text stays Live-only", async () => {
  const id = await savedQuiz("approved", "lesson");
  const ownerDb = env.authenticatedContext("approved").firestore();
  await assertFails(getDoc(doc(ownerDb, quizSourceCollection, id)));
  await assertFails(setDoc(doc(ownerDb, quizSourceCollection, id), { ownerId: "approved", source: "topic" }));
  await expectStatus(await save(request("teacher", { generationId: id, title: "Synthetic", questions })), 403);

  await db.doc("lessons/legacy-text-quiz").set({
    ownerId: "approved", title: "Syntetisk eldre quiz", lessonType: "quiz", sourceMode: "text", quiz: { sourceMode: "text", questions },
  });
  await expectStatus(await share(request("approved", { lessonId: "legacy-text-quiz" })), 403);
  await expectStatus(await start(request("approved", { lessonId: "legacy-text-quiz" })), 200);
  const oldPublic = { visibility: "public", isActive: true, lessonType: "quiz" };
  assert.equal(canReadOpenQuiz({ ...oldPublic, sourceMode: "text" }), false);
  assert.equal(canReadOpenQuiz({ ...oldPublic, sourceMode: "pdf" }), false);
  assert.equal(canReadOpenQuiz({ ...oldPublic, sourceMode: "topic" }), true);
});
