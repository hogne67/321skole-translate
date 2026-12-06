import assert from "node:assert/strict";
import { after, before, mock, test } from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import OpenAI from "openai";
import { POST as generate } from "../../app/api/grammar-tests/generate/route";
import { POST as save } from "../../app/api/grammar-tests/saved/route";
import { GET as load } from "../../app/api/grammar-tests/saved/[id]/route";
import { createOgAaPractice, createPracticeWorksheet } from "./practice";
import { DEFAULT_PRACTICE_SELECTION, PRACTICE_LEVELS } from "./catalog";

assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8336");
assert.equal(process.env.GOOGLE_CLOUD_PROJECT, "demo-grammar-levels-20261206");
assert.equal(process.env.OPENAI_API_KEY, "synthetic-levels-no-network");
const app = initializeApp({ projectId: process.env.GOOGLE_CLOUD_PROJECT }), db = getFirestore(app);
let providerCalls = 0;
before(async () => {
  mock.method(globalThis, "fetch", () => { throw Error("External HTTP is forbidden in this test"); });
  mock.method(getAuth(app), "verifyIdToken", async (token: string) => ({ uid: token, firebase: { sign_in_provider: "oidc.feide" } }));
  mock.method(OpenAI.Responses.prototype, "create", async () => { providerCalls++; throw Error("No model call expected"); });
  for (const uid of ["teacher", "other"]) await db.doc(`users/${uid}`).set({ role: "teacher", plan: "plus" });
});
after(async () => {
  mock.restoreAll();
  for (const collection of ["users", "lessons"]) await db.recursiveDelete(db.collection(collection));
  await deleteApp(app);
});
const req = (path: string, body?: unknown, uid = "teacher") => new Request(`http://synthetic.invalid/api/grammar-tests/${path}`, {
  method: body === undefined ? "GET" : "POST", headers: { Authorization: `Bearer ${uid}`, "Content-Type": "application/json" },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

test("new C1 and C2 generation is rejected before provider or usage consumption", async () => {
  for (const level of ["C1", "C2"]) {
    const response = await generate(req("generate", { language: "nb", level, focus: "og_aa", count: 12, topic: "Skole" }));
    assert.equal(response.status, 400); assert.equal(providerCalls, 0);
  }
  assert.equal((await db.collection("users/teacher/usage").get()).size, 0);
});

test("prepared worksheets from all five levels save and reopen without generation", async () => {
  for (const level of PRACTICE_LEVELS) {
    const worksheet = createPracticeWorksheet({ ...DEFAULT_PRACTICE_SELECTION, level })!;
    const saved = await save(req("saved", { test: worksheet })); assert.equal(saved.status, 200, await saved.clone().text());
    const version = await saved.json();
    const restored = await load(req(`saved/${version.id}`), { params: Promise.resolve({ id: version.id }) });
    assert.equal(restored.status, 200); assert.deepEqual((await restored.json()).test, worksheet);
  }
  assert.equal(providerCalls, 0);
});

test("legacy C1 and C2 worksheets still open, edit and save at the same level with revision control", async () => {
  for (const level of ["C1", "C2"] as const) {
    const worksheet = { ...createOgAaPractice(15), level, title: `Eldre ${level}` };
    const response = await save(req("saved", { test: worksheet })); assert.equal(response.status, 200);
    const version = await response.json(), edited = { ...worksheet, title: `Eldre ${level} – endret` };
    const updated = await save(req("saved", { test: edited, ...version })); assert.equal(updated.status, 200);
    assert.notEqual((await updated.json()).revision, version.revision);
    const restored = await load(req(`saved/${version.id}`), { params: Promise.resolve({ id: version.id }) });
    assert.deepEqual((await restored.json()).test, edited);
    assert.equal((await save(req("saved", { test: worksheet, ...version }))).status, 409);
    assert.equal((await load(req(`saved/${version.id}`, undefined, "other"), { params: Promise.resolve({ id: version.id }) })).status, 404);
  }
  assert.equal(providerCalls, 0);
});
