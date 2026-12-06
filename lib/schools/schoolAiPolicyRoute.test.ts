import assert from "node:assert/strict";
import { after, afterEach, beforeEach, mock, test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

import * as platform from "../../app/api/admin/schools/[schoolId]/ai-policy/route";
import * as school from "../../app/api/schools/[schoolId]/ai-policy/route";

// Use synthetic records and in-memory Auth/Firestore operations.
const app = initializeApp({ projectId: "demo-school-ai-policy-routes" });
const auth = getAuth(app);
const db = getFirestore(app);
const records = new Map<string, Record<string, unknown>>();
const legacyPolicy = { lessonFeedbackDisabled: true, writingDisabled: false, version: 5 };
const activeSchoolAdmin = { role: "teacher", schoolId: "A", schoolRole: "school_admin", schoolStatus: "active" };
const memberA = { uid: "adminA", schoolId: "A", role: "school_admin", status: "active" };

function snapshot(path: string) {
  return { exists: records.has(path), data: () => records.get(path) };
}

function ref(path: string) {
  return { path, get: async () => snapshot(path), collection: (name: string) => collection(`${path}/${name}`) };
}

function collection(path: string) {
  return {
    doc: (id = String([...records.keys()].filter(key => key.startsWith(`${path}/`)).length)) => ref(`${path}/${id}`),
  };
}

function call(
  route: typeof school | typeof platform, method: "GET" | "PATCH",
  token: string | null, schoolId = "A", body: unknown = {},
) {
  return route[method](new Request("http://localhost/api/synthetic", {
    method,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    ...(method === "PATCH" ? { body: JSON.stringify(body) } : {}),
  }), { params: Promise.resolve({ schoolId }) });
}

function auditEvents() {
  return [...records.entries()].filter(([key]) => key.startsWith("adminAuditEvents/")).map(([, value]) => value);
}

beforeEach(() => {
  records.clear();
  records.set("users/adminA", activeSchoolAdmin);
  records.set("users/teacherA", { ...activeSchoolAdmin, schoolRole: "school_teacher" });
  records.set("users/anonymous", activeSchoolAdmin);
  records.set("users/platformReader", { role: "admin", adminLevel: "admin" });
  records.set("users/platformWriter", { role: "admin", adminLevel: "superadmin" });
  records.set("users/moderator", { role: "admin", adminLevel: "moderator" });
  records.set("schools/A", { aiPolicy: legacyPolicy, allowPupilCodeAccess: false });
  records.set("schools/B", { allowPupilCodeAccess: true });
  records.set("schools/A/members/adminA", memberA);
  records.set("schools/A/members/anonymous", { ...memberA, uid: "anonymous" });
  records.set("schools/B/members/adminA", { ...memberA, schoolId: "B" });
  mock.method(auth, "verifyIdToken", async (token: string, checkRevoked?: boolean) => {
    assert.equal(checkRevoked, true);
    if (token === "revoked") throw Object.assign(new Error("Invalid token"), { code: "auth/id-token-revoked" });
    return { uid: token, firebase: { sign_in_provider: token === "anonymous" ? "anonymous" : "password" } };
  });
  mock.method(db, "doc", ref);
  mock.method(db, "collection", collection);
  mock.method(db, "runTransaction", async (fn: (tx: unknown) => Promise<Response>) => {
    const writes: (() => void)[] = [];
    const response = await fn({
      get: async (reference: { path: string }) => snapshot(reference.path),
      update: (reference: { path: string }, patch: Record<string, unknown>) => {
        writes.push(() => records.set(reference.path, { ...records.get(reference.path), ...patch }));
      },
      create: (reference: { path: string }, value: Record<string, unknown>) => {
        writes.push(() => records.set(reference.path, value));
      },
    });
    writes.forEach(write => write());
    return response;
  });
});

afterEach(() => mock.restoreAll());
after(() => deleteApp(app));

test("school AI settings require an active matching school administrator and keep the platform role separate", async () => {
  const update = { expectedVersion: 5, pupilHelpDisabled: true };
  for (const method of ["GET", "PATCH"] as const) {
    assert.equal((await call(school, method, null, "A", update)).status, 401);
    assert.equal((await call(school, method, "revoked", "A", update)).status, 401);
    for (const actor of ["teacherA", "anonymous", "platformReader", "platformWriter"]) {
      assert.equal((await call(school, method, actor, "A", update)).status, 403);
    }
    assert.equal((await call(school, method, "adminA", "B", update)).status, 403);
    assert.equal((await call(platform, method, "adminA", "A", update)).status, 403);
    assert.equal((await call(platform, method, "moderator", "A", update)).status, 403);
  }
  for (const membership of [{ ...memberA, status: "disabled" }, { ...memberA, uid: "other" }, { ...memberA, schoolId: "B" }]) {
    records.set("schools/A/members/adminA", membership);
    assert.equal((await call(school, "GET", "adminA")).status, 403);
    assert.equal((await call(school, "PATCH", "adminA", "A", update)).status, 403);
  }
  records.delete("schools/A/members/adminA");
  assert.equal((await call(school, "PATCH", "adminA", "A", update)).status, 403);
  records.set("schools/A/members/adminA", memberA);
  records.set("users/adminA", { ...activeSchoolAdmin, schoolStatus: "disabled" });
  assert.equal((await call(school, "PATCH", "adminA", "A", update)).status, 403);
  records.set("users/adminA", { ...activeSchoolAdmin, authDisabled: true });
  assert.equal((await call(school, "PATCH", "adminA", "A", update)).status, 403);
  records.set("users/adminA", activeSchoolAdmin);
  const own = await call(school, "GET", "adminA");
  assert.equal(own.status, 200);
  assert.equal(own.headers.get("cache-control"), "private, no-store");
  assert.equal((await own.json()).canEdit, true);
  const reader = await call(platform, "GET", "platformReader");
  assert.equal(reader.status, 200);
  assert.equal((await reader.json()).canEdit, false);
  assert.equal((await call(platform, "PATCH", "platformReader", "A", update)).status, 403);
  assert.equal((await (await call(platform, "GET", "platformWriter", "B")).json()).canEdit, true);
  assert.equal(auditEvents().length, 0);
  assert.equal(records.get("schools/A")?.aiPolicy, legacyPolicy);
});

test("own-school and platform changes share the same version and audit trail and preserve independent choices", async () => {
  const first = await call(school, "PATCH", "adminA", "A", { expectedVersion: 5, pupilHelpDisabled: true });
  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), {
    ok: true, schoolId: "A", canEdit: true, version: 6,
    policy: { pupilHelpDisabled: true, teacherFeedbackDisabled: null },
    restrictions: { pupilHelpDisabled: true, lessonFeedbackDisabled: true, writingPupilHelpDisabled: true, writingFeedbackDisabled: false },
  });
  const saved = records.get("schools/A")?.aiPolicy;
  assert.equal(auditEvents().length, 1);
  assert.deepEqual(auditEvents()[0]?.before, legacyPolicy);
  assert.deepEqual(auditEvents()[0]?.after, saved);
  assert.equal(auditEvents()[0]?.actorUid, "adminA");
  const stale = await call(platform, "PATCH", "platformWriter", "A", { expectedVersion: 5, teacherFeedbackDisabled: false });
  assert.equal(stale.status, 409);
  assert.equal(auditEvents().length, 1);
  assert.equal(records.get("schools/A")?.aiPolicy, saved);
  const retry = await call(platform, "PATCH", "platformWriter", "A", { expectedVersion: 6, teacherFeedbackDisabled: false });
  assert.equal(retry.status, 200);
  assert.deepEqual((await retry.json()).policy, { pupilHelpDisabled: true, teacherFeedbackDisabled: false });
  assert.equal(auditEvents().length, 2);
  assert.equal(auditEvents()[1]?.actorUid, "platformWriter");
  assert.equal(auditEvents()[1]?.schoolId, "A");
  assert.equal(auditEvents()[1]?.type, "school_ai_policy_updated");
  assert.deepEqual(auditEvents()[1]?.before, saved);
  assert.equal(records.get("schools/A")?.allowPupilCodeAccess, false);
  assert.deepEqual(records.get("schools/B"), { allowPupilCodeAccess: true });
});

test("updates reject non-boolean choices, extra fields and invalid or missing versions without touching school data", async () => {
  const invalid = [
    null, [], {}, { expectedVersion: 5 }, { pupilHelpDisabled: true },
    { expectedVersion: -1, pupilHelpDisabled: true }, { expectedVersion: "5", pupilHelpDisabled: true },
    { expectedVersion: 5, teacherFeedbackDisabled: null }, { expectedVersion: 5, pupilHelpDisabled: "false" },
    { expectedVersion: 5, pupilHelpDisabled: false, schoolId: "B" },
    { expectedVersion: 5, pupilHelpDisabled: false, writingDisabled: false },
  ];
  for (const value of invalid) {
    assert.equal((await call(school, "PATCH", "adminA", "A", value)).status, 400);
  }
  assert.equal(records.get("schools/A")?.aiPolicy, legacyPolicy);
  assert.equal(auditEvents().length, 0);
});
