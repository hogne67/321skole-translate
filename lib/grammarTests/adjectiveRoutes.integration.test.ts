import assert from "node:assert/strict";
import { before, beforeEach, after, mock, test } from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { Responses } from "openai/resources/responses/responses";
import { POST as generate } from "../../app/api/grammar-tests/generate/route";
import { POST as save } from "../../app/api/grammar-tests/saved/route";
import { GET as load } from "../../app/api/grammar-tests/saved/[id]/route";
import { createPracticeWorksheet } from "./practice";
import { DEFAULT_PRACTICE_SELECTION, PRACTICE_LEVELS } from "./catalog";
import { acceptedReviewFixture } from "./fixtures";
import { parseGenerated } from "./generation";

assert.equal(process.env.GOOGLE_CLOUD_PROJECT, "demo-grammar-adjective-routes-20261207");
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8360");
assert.equal(process.env.OPENAI_API_KEY, "synthetic-adjective-no-network");
const app = initializeApp({ projectId: process.env.GOOGLE_CLOUD_PROJECT }), db = getFirestore(app);
type Draft = { title: string; tasks: { prompt: string; explanation: string }[] };
let drafts: Draft[] = [], audits: unknown[] = [], calls: { name: string; instructions: string; input: Record<string, unknown> }[] = [];
const prepared = () => createPracticeWorksheet({ ...DEFAULT_PRACTICE_SELECTION, focus: "adjective" })!;
const draft = (): Draft => ({ title: "Adjektiv i hverdagen", tasks: prepared().tasks.map(({ prompt, explanation }) => ({ prompt, explanation })) });
const parsed = (value: Draft) => parseGenerated(value, "A2", "adjective", "Hverdag", 12)!;
const request = (path: string, body?: unknown, uid = "teacher") => new Request(`http://synthetic.invalid/api/grammar-tests/${path}`, {
  method: body === undefined ? "GET" : "POST", headers: { authorization: `Bearer ${uid}`, "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});
const generateRequest = () => request("generate", { language: "nb", focus: "adjective", level: "A2", count: 12, topic: "Hverdag" });
async function usage() { const docs = await db.collection("users/teacher/usage").get(); return docs.docs.map(doc => JSON.stringify(doc.data())); }
before(() => {
  mock.method(globalThis, "fetch", () => { throw Error("External HTTP/provider calls forbidden"); });
  mock.method(getAuth(app), "verifyIdToken", async (uid: string) => ({ uid, email_verified: true, firebase: { sign_in_provider: "oidc.feide" } }));
  mock.method(Responses.prototype, "create", async (body: { text: { format: { name: string } }; input: { content: string }[] }) => {
    const name = body.text.format.name; calls.push({ name, instructions: body.input[0].content, input: JSON.parse(body.input[1].content) });
    const output = name === "grammar_test" ? drafts.shift() : audits.shift(); assert.ok(output, "Unexpected simulated model call");
    return { output_text: JSON.stringify(output) };
  });
});
beforeEach(async () => {
  drafts = []; audits = []; calls = [];
  await db.recursiveDelete(db.collection("users"));
  for (const uid of ["teacher", "other"]) await db.doc(`users/${uid}`).set({ role: "teacher", plan: "plus" });
});
after(async () => { mock.restoreAll(); for (const collection of ["users", "lessons"]) await db.recursiveDelete(db.collection(collection)); await deleteApp(app); });

test("all adjective levels/counts save and load through ordinary routes; foreign reads remain denied", async () => {
  for (const level of PRACTICE_LEVELS) for (const count of [10, 12, 15]) {
    const worksheet = createPracticeWorksheet({ ...DEFAULT_PRACTICE_SELECTION, focus: "adjective", level, count })!;
    const response = await save(request("saved", { test: worksheet })); assert.equal(response.status, 200);
    const version = await response.json(), params = { params: Promise.resolve({ id: version.id }) };
    assert.deepEqual((await (await load(request(`saved/${version.id}`), params)).json()).test, worksheet);
    assert.equal((await load(request(`saved/${version.id}`, undefined, "other"), params)).status, 404);
  }
  assert.equal(calls.length, 0);
});

test("simulated adjective generation uses adjective targets and mandatory independent review", async () => {
  const good = draft(); drafts = [good]; audits = [acceptedReviewFixture(parsed(good).tasks)];
  const response = await generate(generateRequest()); assert.equal(response.status, 200);
  const result = (await response.json()).test; assert.equal(result.focus, "adjective"); assert.equal(result.tasks.length, 12);
  assert.ok(result.tasks.every((task: { focus: string }) => task.focus === "adjective"));
  assert.deepEqual(calls.map(call => call.name), ["grammar_test", "grammar_review"]);
  assert.match(calls[0].instructions, /agreement.*gender, number and definiteness/u);
  assert.match(calls[1].instructions, /legitimate Bokmål variant/u);
  assert.equal((calls[0].input.targets as { correctAnswer: string }[])[0].correctAnswer, "gammelt");
  assert.equal((await usage()).length, 1);
});

test("a repeated adjective answer is repaired before review, with its explanation preserved", async () => {
  const bad = draft(), good = draft(); bad.tasks[0].prompt += " Svaret er gammelt.";
  drafts = [bad, good]; audits = [acceptedReviewFixture(parsed(good).tasks)];
  const response = await generate(generateRequest()); assert.equal(response.status, 200);
  assert.deepEqual(calls.map(call => call.name), ["grammar_test", "grammar_test", "grammar_review"]);
  assert.match(String(calls[1].input.correction), /answer_revealed/u);
  assert.equal((await response.json()).test.tasks[0].explanation, good.tasks[0].explanation);
});

test("incorrect adjective explanations still require repair in the draft itself", async () => {
  const bad = draft(), good = draft(); bad.tasks[0].explanation = "Etter et bruker vi flertall: gamle.";
  const audit = acceptedReviewFixture(parsed(bad).tasks); audit.items[0].explanationCorrect = false; audit.items[0].reason = "Et kart er intetkjønn entall, ikke flertall.";
  drafts = [bad, good]; audits = [audit, acceptedReviewFixture(parsed(good).tasks)];
  const response = await generate(generateRequest()); assert.equal(response.status, 200);
  assert.deepEqual(calls.map(call => call.name), ["grammar_test", "grammar_review", "grammar_test", "grammar_review"]);
  assert.equal((await response.json()).test.tasks[0].explanation, good.tasks[0].explanation);
});

test("two failed punctuation reviews expose no adjective draft and consume no quota", async () => {
  const bad = draft(); bad.tasks[0].prompt = bad.tasks[0].prompt.slice(0, -1);
  const audit = acceptedReviewFixture(parsed(bad).tasks); audit.items[0].punctuationCorrect = false; audit.items[0].reason = "Setningen mangler punktum.";
  drafts = [bad, bad]; audits = [audit, audit];
  const response = await generate(generateRequest()); assert.equal(response.status, 422); assert.equal((await response.json()).test, undefined);
  assert.equal((await usage()).length, 0); assert.equal(calls.length, 4);
});

test("reserve rejects new adjective generation before model calls or quota consumption", async () => {
  assert.equal((await generate(generateRequest())).status, 503);
  assert.equal(calls.length, 0); assert.equal((await usage()).length, 0);
});
