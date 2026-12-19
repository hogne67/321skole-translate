import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

const project = process.env.GCLOUD_PROJECT ?? "";
const hosts = [process.env.FIREBASE_AUTH_EMULATOR_HOST, process.env.FIRESTORE_EMULATOR_HOST, process.env.FIREBASE_STORAGE_EMULATOR_HOST];
const isolated = project.startsWith("demo-") && hosts.every(host => /^127\.0\.0\.1:\d+$/.test(host ?? ""));

test("walking beta accepts only verified teachers and throttles calls without saving locations", { skip: !isolated }, async t => {
  const { getApps, initializeApp } = await import("firebase-admin/app");
  const { getAuth } = await import("firebase-admin/auth");
  const { getFirestore } = await import("firebase-admin/firestore");
  const { POST } = await import("../../app/api/explore/walking-route/route");
  const app = getApps()[0] ?? initializeApp({ projectId: project, storageBucket: project + ".appspot.com" });
  const db = getFirestore(app);
  const limit = db.doc("exploreServiceLimits/walking");
  const original = process.env.EXPLORE_WALKING_ROUTER;
  t.after(() => {
    if (original === undefined) delete process.env.EXPLORE_WALKING_ROUTER;
    else process.env.EXPLORE_WALKING_ROUTER = original;
  });
  async function user(role: string, emailVerified: boolean) {
    const email = randomUUID() + "@example.test";
    const password = randomUUID();
    const actor = await getAuth(app).createUser({ email, password, emailVerified });
    await db.doc("users/" + actor.uid).set({ role });
    const response = await fetch("http://" + hosts[0] + "/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    assert.equal(response.status, 200);
    return (await response.json()).idToken as string;
  }
  const teacher = await user("teacher", true);
  const pupil = await user("student", true);
  const unverified = await user("teacher", false);
  const points = [{ lat: 62.737101, lng: 7.154321 }, { lat: 62.737989, lng: 7.157205 }];
  const send = (token: string, body: unknown = { points }) => POST(new Request("http://localhost/test", {
    method: "POST", headers: token ? { authorization: "Bearer " + token } : {}, body: JSON.stringify(body),
  }));
  const shape = "ykdtvBahtsLov@??gsD";
  const calls: RequestInit[] = [];
  const localFetch = globalThis.fetch;
  t.mock.method(globalThis, "fetch", (url: string, options: RequestInit) => {
    if (String(url).startsWith("http://127.0.0.1:")) return localFetch(url, options);
    assert.equal(url, "https://valhalla1.openstreetmap.de/route");
    calls.push(options);
    return Promise.resolve(Response.json({ trip: { legs: [{ shape }] } }));
  });
  delete process.env.EXPLORE_WALKING_ROUTER;
  assert.equal((await send(teacher)).status, 503);
  process.env.EXPLORE_WALKING_ROUTER = "valhalla-demo";
  assert.equal((await send("")).status, 401);
  assert.equal((await send(pupil)).status, 403);
  assert.equal((await send(unverified)).status, 403);
  assert.equal((await send(teacher, { points, script: "private" })).status, 422);
  assert.equal((await send(teacher, "a".repeat(4100))).status, 413);
  assert.equal(calls.length, 0);
  await limit.set({ requestedAt: 0 });
  const ok = await send(teacher);
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { legs: [shape] });
  assert.equal((await send(teacher)).status, 429);
  assert.equal(calls.length, 1);
  assert.equal(new Headers(calls[0].headers).has("authorization"), false);
  assert.deepEqual(Object.keys((await limit.get()).data()!), ["requestedAt"]);
});
