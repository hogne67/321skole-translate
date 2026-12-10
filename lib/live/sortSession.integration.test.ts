import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import fs from "node:fs";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { initializeTestEnvironment, assertFails, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { NextRequest } from "next/server";
import { POST as start } from "../../app/api/sort-sessions/start/route";
import { GET as read } from "../../app/api/sort-sessions/[sessionId]/route";
import { GET as hostRead } from "../../app/api/sort-sessions/[sessionId]/host/route";
import { POST as join } from "../../app/api/sort-sessions/[sessionId]/join/route";
import { POST as submit } from "../../app/api/sort-sessions/[sessionId]/submit/route";
import { POST as control } from "../../app/api/sort-sessions/[sessionId]/control/route";
import { GET as byCode } from "../../app/api/live/by-code/[code]/route";
import { joinSortSession, readSortSession, submitSortSession, sortCapability, SORT_MAX_PARTICIPANTS } from "./sortSession.server";
import type { SortSessionView } from "./sortSession";

const project = process.env.GCLOUD_PROJECT;
if (project !== "demo-sort-live" || process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8186" || process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9196") throw Error("This integration test requires the isolated demo-sort-live emulators");
const app = initializeApp({ projectId: project });
const db = getFirestore(app);
const tokens: Record<string, string> = {};
let rules: RulesTestEnvironment;
const draft = { title: "Synthetic sorting", groups: ["A", "B"], cards: "One\nTwo\nThree\nFour" };
const context = (sessionId: string) => ({ params: Promise.resolve({ sessionId }) });
function request(path: string, body?: unknown, actor?: string, cookie?: string, origin = "http://localhost:3143") {
  return new NextRequest(origin + path, { method: body === undefined ? "GET" : "POST", headers: { ...(body === undefined ? {} : { "Content-Type": "application/json", Origin: origin }), ...(actor ? { Authorization: "Bearer " + (tokens[actor] ?? actor) } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
}
async function newSession() {
  const response = await start(request("/api/sort-sessions/start", draft, "owner"));
  assert.equal(response.status, 201);
  return (await response.json()).session as SortSessionView;
}
async function action(id: string, action: string, actor = "owner") { return control(request("/api/sort-sessions/" + id + "/control", { action }, actor), context(id)); }
async function participant(id: string) {
  const response = await join(request("/api/sort-sessions/" + id + "/join", {}), context(id));
  assert.equal(response.status, 200);
  const cookie = response.headers.get("set-cookie")!;
  assert.ok(cookie.includes("HttpOnly") && cookie.includes("SameSite=lax") && cookie.includes("Path=/api/sort-sessions/" + id));
  return cookie.split(";")[0];
}
const answers = (session: SortSessionView, group = "group-0") => Object.fromEntries(session.activity.cards.map(card => [card.id, group]));

before(async () => {
  for (const [name, role, schoolId] of [["owner", "teacher", "school-a"], ["foreign", "teacher", "school-b"], ["colleague", "teacher", "school-a"], ["student", "student", "school-a"], ["parent", "parent", "school-a"], ["disabled", "teacher", "school-a"]]) {
    const uid = "sort-test-" + name;
    try { await getAuth(app).createUser({ uid, email: uid + "@example.test", password: "SyntheticSort321!", emailVerified: true }); } catch (error) { if (!(error && typeof error === "object" && "code" in error && error.code === "auth/uid-already-exists")) throw error; }
    await db.doc("users/" + uid).set({ role, schoolId, displayName: "Synthetic " + name, onboardingComplete: true, profileComplete: true, ...(name === "disabled" ? { disabled: true } : {}) });
    const response = await fetch("http://127.0.0.1:9196/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-sort-live", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: uid + "@example.test", password: "SyntheticSort321!", returnSecureToken: true }) });
    tokens[name] = (await response.json()).idToken;
    assert.ok(tokens[name]);
  }
  rules = await initializeTestEnvironment({ projectId: project, firestore: { host: "127.0.0.1", port: 8186, rules: fs.readFileSync("firestore.rules", "utf8") } });
});
after(async () => { await rules?.cleanup(); await deleteApp(app); });

test("create and host access require an enabled teacher and the exact session owner", async () => {
  assert.equal((await start(request("/api/sort-sessions/start", draft))).status, 401);
  assert.equal((await start(request("/api/sort-sessions/start", draft, "invalid"))).status, 401);
  for (const actor of ["student", "parent", "disabled"]) assert.equal((await start(request("/api/sort-sessions/start", draft, actor))).status, 403);
  const session = await newSession();
  for (const actor of ["foreign", "colleague"]) {
    assert.equal((await action(session.id, "start", actor)).status, 403);
    assert.equal((await hostRead(request("/api/sort-sessions/" + session.id + "/host", undefined, actor), context(session.id))).status, 403);
  }
  assert.equal((await hostRead(request("/api/sort-sessions/" + session.id + "/host"), context(session.id))).status, 401);
  assert.equal((await start(request("/api/sort-sessions/start", { ...draft, groups: ["A", "a"] }, "owner"))).status, 400);
});

test("public reads hide identities and distributions, even with forged host parameters", async () => {
  const session = await newSession();
  const cookie = await participant(session.id);
  assert.equal((await action(session.id, "start")).status, 200);
  assert.equal((await submit(request("/api/sort-sessions/" + session.id + "/submit", { round: 1, answers: answers(session) }, undefined, cookie), context(session.id))).status, 200);
  const response = await read(request("/api/sort-sessions/" + session.id + "?host=true"), context(session.id));
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  const data = await response.json();
  assert.equal(data.session.results, null); assert.equal(data.session.participant, null);
  assert.equal(data.session.responseCount, 1);
  for (const key of ["ownerId", "participants", "savedResults"]) assert.equal(key in data.session, false);
});

test("same-origin joins work behind the deployment proxy while foreign origins remain blocked", async () => {
  const session = await newSession();
  const local = request("/api/sort-sessions/" + session.id + "/join", {});
  local.headers.set("host", "127.0.0.1:3143"); local.headers.set("origin", "http://127.0.0.1:3143");
  assert.equal((await join(local, context(session.id))).status, 200);
  const proxy = request("/api/sort-sessions/" + session.id + "/join", {});
  proxy.headers.set("x-forwarded-host", "class.example"); proxy.headers.set("x-forwarded-proto", "https"); proxy.headers.set("origin", "https://class.example");
  assert.equal((await join(proxy, context(session.id))).status, 200);
  proxy.headers.set("origin", "https://foreign.example");
  assert.equal((await join(proxy, context(session.id))).status, 403);
});

test("anonymous submission requires the session cookie, complete answers and a current round", async () => {
  const first = await newSession(), second = await newSession();
  const cookie = await participant(first.id);
  const body = { round: 1, answers: answers(first) };
  assert.equal((await submit(request("/", body, undefined, cookie), context(first.id))).status, 409);
  await action(first.id, "start"); await action(second.id, "start");
  assert.equal((await submit(request("/", body), context(first.id))).status, 403);
  assert.equal((await submit(request("/", body, undefined, cookie), context(second.id))).status, 403);
  assert.equal((await submit(request("/", { ...body, answers: {} }, undefined, cookie), context(first.id))).status, 400);
  assert.equal((await submit(request("/", { ...body, answers: answers(first, "unknown") }, undefined, cookie), context(first.id))).status, 400);
  const path = "/api/sort-sessions/" + first.id + "/submit";
  const crossSite = request(path, body, undefined, cookie); crossSite.headers.set("origin", "https://foreign.example");
  assert.equal((await submit(crossSite, context(first.id))).status, 403);
  assert.equal((await submit(request(path, body, undefined, cookie), context(first.id))).status, 200);
  assert.equal((await submit(request(path, body, undefined, cookie), context(first.id))).status, 200);
  assert.equal((await submit(request(path, { ...body, answers: answers(first, "group-1") }, undefined, cookie), context(first.id))).status, 409);
  assert.equal((await readSortSession(db, first.id)).responseCount, 1);
});

test("reveal locks the round, hiding does not reopen it, and retry preserves the first distribution", async () => {
  const session = await newSession(), cookie = await participant(session.id), other = await participant(session.id);
  await action(session.id, "start");
  await submit(request("/", { round: 1, answers: answers(session) }, undefined, cookie), context(session.id));
  assert.equal((await action(session.id, "reveal")).status, 200);
  assert.equal((await readSortSession(db, session.id)).results?.first[0].groups[0].count, 1);
  await action(session.id, "hide");
  assert.equal((await submit(request("/", { round: 1, answers: answers(session) }, undefined, other), context(session.id))).status, 409);
  assert.equal((await readSortSession(db, session.id)).results, null);
  await action(session.id, "retry");
  assert.equal((await submit(request("/", { round: 1, answers: answers(session) }, undefined, cookie), context(session.id))).status, 409);
  await submit(request("/", { round: 2, answers: answers(session, "group-1") }, undefined, cookie), context(session.id));
  await action(session.id, "reveal");
  const results = (await readSortSession(db, session.id)).results!;
  assert.equal(results.first[0].groups[0].count, 1); assert.equal(results.second[0].groups[1].count, 1);
  assert.equal((await action(session.id, "retry")).status, 409);
  await action(session.id, "finish");
  const stored = (await db.doc("sortSessions/" + session.id).get()).data()!;
  assert.deepEqual(stored.participants, {}); assert.ok(stored.savedResults);
  assert.equal((await join(request("/", {}), context(session.id))).status, 409);
  assert.equal((await action(session.id, "start")).status, 409);
});

test("concurrent participants and submissions are counted once without lost answers", async () => {
  const session = await newSession();
  const capabilities = Array.from({ length: 32 }, () => sortCapability());
  await Promise.all(capabilities.map(capability => joinSortSession(db, session.id, capability)));
  await Promise.all(capabilities.map(capability => joinSortSession(db, session.id, capability)));
  assert.equal((await readSortSession(db, session.id)).participantCount, 32);
  await action(session.id, "start");
  await Promise.all(capabilities.map(capability => submitSortSession(db, session.id, capability, 1, answers(session))));
  await Promise.all(capabilities.map(capability => submitSortSession(db, session.id, capability, 1, answers(session))));
  assert.equal((await readSortSession(db, session.id)).responseCount, 32);
});

test("the shared Live code entry preserves existing activities and rejects expired or ambiguous sorting codes", async () => {
  const lookup = (code: string) => byCode(request("/api/live/by-code/" + code), { params: Promise.resolve({ code }) });
  const session = await newSession();
  let response = await lookup(session.code.toLowerCase());
  assert.equal(response.status, 200);
  assert.equal((await response.json()).type, "sort");
  for (const [type, collection, code] of [["quiz", "quizSessions", "TST111"], ["wordwall", "wordwallSessions", "TST222"], ["image", "imageSessions", "TST333"], ["poll", "pollSessions", "TST444"]]) {
    const ref = db.collection(collection).doc("sort-regression-" + code);
    await ref.set({ code });
    try {
      response = await lookup(code);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { ok: true, type, sessionId: ref.id, code });
    } finally { await ref.delete(); }
  }
  assert.equal((await lookup("!")).status, 400);
  assert.equal((await lookup("000000")).status, 404);
  const collision = db.collection("quizSessions").doc("sort-regression-collision");
  await collision.set({ code: session.code });
  try { assert.equal((await lookup(session.code)).status, 409); } finally { await collision.delete(); }
  await action(session.id, "finish");
  assert.equal((await lookup(session.code)).status, 410);
  const expired = await newSession();
  await db.doc("sortSessions/" + expired.id).update({ expiresAt: Timestamp.fromMillis(Date.now() - 1) });
  assert.equal((await lookup(expired.code)).status, 410);
});

test("a reveal racing submissions closes atomically and finishing cannot resurrect participant answers", async () => {
  const session = await newSession();
  const cookies = await Promise.all(Array.from({ length: 8 }, () => participant(session.id)));
  await action(session.id, "start");
  const send = (cookie: string, round: number) => submit(request("/api/sort-sessions/" + session.id + "/submit", { round, answers: answers(session) }, undefined, cookie), context(session.id));
  assert.equal((await send(cookies[0], 1)).status, 200);
  const [revealed, ...submissions] = await Promise.all([action(session.id, "reveal"), ...cookies.slice(1).map(cookie => send(cookie, 1))]);
  assert.equal(revealed.status, 200);
  assert.ok(submissions.every(response => [200, 409].includes(response.status)));
  const closed = await readSortSession(db, session.id);
  assert.equal(closed.phase, "closed");
  assert.equal(closed.responseCount, 1 + submissions.filter(response => response.status === 200).length);
  assert.equal(closed.results?.first[0].total, closed.responseCount);
  await action(session.id, "retry");
  const [ended, ...late] = await Promise.all([action(session.id, "finish"), ...cookies.map(cookie => send(cookie, 2))]);
  assert.equal(ended.status, 200);
  assert.ok(late.every(response => [200, 403, 409].includes(response.status)));
  const stored = (await db.doc("sortSessions/" + session.id).get()).data()!;
  assert.equal(stored.phase, "finished");
  assert.deepEqual(stored.participants, {});
  assert.equal(stored.savedResults.second[0].total, late.filter(response => response.status === 200).length);
});

test("expiry, capacity and direct Firestore access fail closed", async () => {
  const session = await newSession();
  await db.doc("sortSessions/" + session.id).update({ participantCount: SORT_MAX_PARTICIPANTS });
  assert.equal((await join(request("/", {}), context(session.id))).status, 409);
  await assertFails(getDoc(doc(rules.unauthenticatedContext().firestore(), "sortSessions", session.id)));
  await assertFails(getDoc(doc(rules.authenticatedContext("sort-test-owner").firestore(), "sortSessions", session.id)));
  await assertFails(setDoc(doc(rules.authenticatedContext("sort-test-owner").firestore(), "sortSessions", session.id), { phase: "collecting" }, { merge: true }));
  await db.doc("sortSessions/" + session.id).update({ expiresAt: Timestamp.fromMillis(Date.now() - 1) });
  assert.equal((await read(request("/"), context(session.id))).status, 410);
  assert.equal((await join(request("/", {}), context(session.id))).status, 410);
  assert.equal((await action(session.id, "start")).status, 410);
});
