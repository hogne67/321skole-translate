import assert from "node:assert/strict";
import { after, before, beforeEach, mock, test } from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import OpenAI from "openai";
import { POST } from "../../app/api/teacher/ai-feedback/route";
import { createPracticeWorksheet } from "./practice";
import { DEFAULT_PRACTICE_SELECTION } from "./catalog";
import { gradeGrammar, type GrammarFocus } from "./types";

assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8336", "Use only the local grammar emulator");
assert.equal(process.env.GOOGLE_CLOUD_PROJECT, "demo-grammar-feedback-20261206");
assert.equal(process.env.OPENAI_API_KEY, "synthetic-feedback-no-network");
const app = initializeApp({ projectId: process.env.GOOGLE_CLOUD_PROJECT }), db = getFirestore(app);
const submission = db.doc("spaces/room/lessons/task/submissions/pupil");
type Call = { store: boolean; input: { role: string; content: string }[] };
const calls: Call[] = [];
const modelText = "SVARENE DINE\nDu valgte riktig svar i alle 12 oppgavene om og/å.\n\nØV VIDERE\nPrøv å skrive egne setninger med og og å.";

before(() => {
  mock.method(globalThis, "fetch", () => { throw Error("No HTTP or provider calls are allowed in this test"); });
  mock.method(getAuth(app), "verifyIdToken", async (token: string) => ({ uid: token, firebase: { sign_in_provider: "oidc.feide" } }));
  mock.method(OpenAI.Responses.prototype, "create", async (body: Call) => { calls.push(body); return { output_text: modelText }; });
});
beforeEach(async () => {
  calls.length = 0;
  await db.doc("users/teacher").set({ role: "teacher", plan: "plus" });
  await db.doc("users/other").set({ role: "teacher", plan: "plus" });
  await db.doc("spaces/room").set({ ownerId: "teacher", title: "Synthetic room", isOpen: true });
  await db.doc("spaceSubmissions/pupil").delete();
});
after(async () => {
  mock.restoreAll();
  // This project is exclusively for this test; never clear another project's emulator data.
  for (const collection of ["spaces", "users", "spaceSubmissions"]) await db.recursiveDelete(db.collection(collection));
  await deleteApp(app);
});
function request(locale = "nb", uid: string | null = "teacher") {
  return new Request("http://synthetic.invalid/api/teacher/ai-feedback", {
    method: "POST", headers: { "Content-Type": "application/json", ...(uid ? { Authorization: `Bearer ${uid}` } : {}) },
    body: JSON.stringify({ spaceId: "room", assignmentId: "task", subId: "pupil", locale }),
  });
}
async function prepare(count = 12, focus: GrammarFocus = "og_aa") {
  const worksheet = createPracticeWorksheet({ ...DEFAULT_PRACTICE_SELECTION, focus, count })!;
  const answers = Object.fromEntries(worksheet.tasks.map(task => [task.id, task.correctAnswer]));
  const auto = gradeGrammar(worksheet.tasks, answers);
  await db.doc("spaces/room/lessons/task").set({ lessonType: "grammar_test", title: worksheet.title, language: "nb", level: "A2", tasks: worksheet.tasks });
  await submission.set({ uid: "pupil", studentUid: "pupil", participantId: "pupil", spaceId: "room", assignmentId: "task", status: "submitted", answers, auto, feedback: "Existing teacher comment" });
  return { worksheet, answers, auto };
}

test("the actual all-correct og/å case uses a narrow grammar prompt and preserves automatic marking", async () => {
  const { worksheet, answers, auto } = await prepare();
  const response = await POST(request());
  assert.equal(response.status, 200, await response.clone().text());
  assert.equal(calls.length, 1); assert.equal(calls[0].store, false);
  const system = calls[0].input[0].content, data = JSON.parse(calls[0].input[1].content);
  assert.match(system, /selected|SELECTED/); assert.match(system, /Automatic marking.*main feedback/);
  assert.match(system, /Do not assess general language ability/); assert.match(system, /Do not include a LANGUAGE/);
  assert.ok(system.endsWith("SVARENE DINE\nØV VIDERE"));
  assert.deepEqual(data.result, { total: 12, correct: 12, wrong: 0, unanswered: 0 });
  assert.equal(data.items[0].selectedAnswer, answers[worksheet.tasks[0].id]);
  assert.equal(data.items[0].explanation, worksheet.tasks[0].explanation);
  assert.equal(data.responseFormat, "selected options, not independently written sentences");
  assert.ok(!("level" in data)); assert.ok(!JSON.stringify(data).includes("pupil"));
  assert.equal((await response.json()).text, modelText);
  const saved = (await submission.get()).data()!;
  assert.deepEqual(saved.auto, auto); assert.deepEqual(saved.answers, answers);
  assert.equal(saved.feedback, "Existing teacher comment"); assert.equal(saved.aiFeedback.text, modelText);
  assert.equal((await db.doc("spaceSubmissions/pupil").get()).get("aiFeedback.text"), modelText);
});

test("feedback distinguishes actual wrong and blank choices and ignores an inconsistent stored total", async () => {
  const { worksheet, answers } = await prepare();
  answers[worksheet.tasks[1].id] = worksheet.tasks[1].options.find(option => option !== worksheet.tasks[1].correctAnswer)!;
  delete answers[worksheet.tasks[3].id];
  await submission.update({ answers, auto: { totalAuto: 99, correctAuto: 99 } });
  assert.equal((await POST(request())).status, 200);
  const data = JSON.parse(calls[0].input[1].content);
  assert.deepEqual(data.result, { total: 12, correct: 10, wrong: 1, unanswered: 1 });
  assert.equal(data.items[1].result, "wrong"); assert.equal(data.items[1].selectedAnswer, answers[worksheet.tasks[1].id]);
  assert.equal(data.items[3].result, "unanswered"); assert.equal(data.items[3].selectedAnswer, null);
  assert.deepEqual((await submission.get()).get("auto"), { totalAuto: 99, correctAuto: 99 });
});

for (const [locale, count, focus, headings] of [
  ["en", 10, "verb", "YOUR ANSWERS\nNEXT PRACTICE"],
  ["pt-BR", 15, "noun", "SUAS RESPOSTAS\nPRÓXIMA PRÁTICA"],
] as const) test(`${locale} prompt for ${count} ${focus} choices requests the right language and keeps the same factual limits`, async () => {
  await prepare(count, focus); assert.equal((await POST(request(locale))).status, 200);
  assert.ok(calls[0].input[0].content.endsWith(headings));
  const data = JSON.parse(calls[0].input[1].content);
  assert.equal(data.result.total, count); assert.equal(data.items.length, count);
  assert.equal(data.exerciseLanguage, "Norwegian Bokmål");
});

test("invalid grammar snapshots are not sent to the general language assessor or the provider", async () => {
  await prepare(); await db.doc("spaces/room/lessons/task").update({ tasks: [{ id: "bad", type: "mcq", prompt: "Invalid" }] });
  assert.equal((await POST(request())).status, 422); assert.equal(calls.length, 0);
});

test("feedback remains optional and existing login, room and AI-disabled guards precede generation", async () => {
  await prepare(); assert.equal(calls.length, 0); assert.equal((await submission.get()).get("aiFeedback"), undefined);
  assert.equal((await POST(request("nb", null))).status, 401);
  assert.equal((await POST(request("nb", "other"))).status, 403);
  await db.doc("spaces/room").update({ lessonAiFeedbackDisabled: true });
  assert.equal((await POST(request())).status, 403); assert.equal(calls.length, 0);
});

test("ordinary open writing still uses its existing prompt", async () => {
  await prepare(); await db.doc("spaces/room/lessons/task").set({ lessonType: "lesson", sourceText: "A short text", tasks: [{ id: "q", type: "open", prompt: "Write about your day" }] });
  await submission.update({ answers: { q: "Synthetic writing" } });
  assert.equal((await POST(request())).status, 200);
  assert.ok(!calls[0].input[0].content.includes("closed-choice grammar worksheet"));
});
