import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { isDeepStrictEqual } from "node:util";
import { PART_BYTES, partCount, validTourId, type TourDocument, type TourSummary } from "./cloudTours";
import { DEFAULT_EXPLORE_PLAN } from "./generation";
import { emptyGuide, type Guide } from "./guide";
import { updatePostTranslation } from "./localization";
import { markReviews } from "./reviews";
import { blankTaskText } from "./tasks";
import { validShareToken, type SharedTourManifest, type TourShare } from "./tourSharing";

const project = process.env.GCLOUD_PROJECT ?? "";
const hosts = [process.env.FIREBASE_AUTH_EMULATOR_HOST, process.env.FIRESTORE_EMULATOR_HOST, process.env.FIREBASE_STORAGE_EMULATOR_HOST];
const isolated = project.startsWith("demo-") && hosts.every(host => /^127\.0\.0\.1:\d+$/.test(host ?? ""));

test("one public tour link serves only the last published guide, survives updates and stops on withdrawal or deletion", { skip: !isolated }, async t => {
  const { initializeApp, deleteApp } = await import("firebase-admin/app");
  const { getAuth } = await import("firebase-admin/auth");
  const { getFirestore } = await import("firebase-admin/firestore");
  const tours = await import("../../app/api/explore/tours/route");
  const sharing = await import("../../app/api/explore/sharing/route");
  const shared = await import("../../app/api/explore/shared/route");
  const { shareRef, shareFile } = await import("./tourSharing.server");
  const storageBucket = project + ".appspot.com";
  process.env.FIREBASE_STORAGE_BUCKET = storageBucket;
  const app = initializeApp({ projectId: project, storageBucket });
  t.after(() => deleteApp(app));
  const db = getFirestore(app);
  const source = randomUUID();
  const school = randomUUID();

  async function signIn(role: "student" | "teacher", schoolId: string) {
    const email = randomUUID() + "@example.test";
    const password = randomUUID();
    const { uid } = await getAuth(app).createUser({ email, password, emailVerified: true });
    await db.doc("users/" + uid).set({ role, schoolId });
    const response = await fetch("http://" + hosts[0] + "/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    assert.equal(response.status, 200);
    return (await response.json()).idToken as string;
  }
  const [owner, pupil, colleague, foreign] = await Promise.all([
    signIn("teacher", school), signIn("student", school), signIn("teacher", school), signIn("teacher", randomUUID()),
  ]);
  const baseUrl = "http://localhost/api/explore/";
  const manage = (token: string, method: "GET" | "POST" | "DELETE", params: Record<string, string> = {}) =>
    sharing[method](new Request(baseUrl + "sharing?" + new URLSearchParams({ source, ...params }), {
      method, headers: token ? { Authorization: "Bearer " + token } : {},
    }));
  const view = (token: string, params: Record<string, string> = {}) =>
    shared.GET(new Request(baseUrl + "shared?" + new URLSearchParams(params), {
      headers: token ? { "X-Tour-Link": token } : {},
    }));
  async function json<T>(response: Response): Promise<T> {
    assert.equal(response.status, 200);
    return response.json();
  }
  const status = async () => (await json<{ share: TourShare | null }>(await manage(owner, "GET"))).share;
  async function publish(revision: string, previous = "new") {
    const { share } = await json<{ share: TourShare }>(await manage(owner, "POST", { revision, previous }));
    assert.ok(validShareToken(share.token) && validTourId(share.revision) && share.updatedAt > 0);
    assert.equal(share.sourceRevision, revision);
    assert.deepEqual(await status(), share);
    return share;
  }

  async function save(guide: Guide, base = "new") {
    const document: TourDocument = {
      guide, languages: ["en"], reviews: markReviews({}, guide.stops, "en", true),
      plan: { ...DEFAULT_EXPLORE_PLAN, notes: "Private teacher notes" },
    };
    const data = new TextEncoder().encode(JSON.stringify(document));
    const upload = randomUUID();
    const parts = partCount(data.length);
    for (let i = 0; i < parts; i++) {
      const query = new URLSearchParams({ id: source, base, upload, part: String(i), parts: String(parts) });
      const response = await tours.PUT(new Request(baseUrl + "tours?" + query, {
        method: "PUT", headers: { Authorization: "Bearer " + owner, "Content-Type": "application/octet-stream" },
        body: data.slice(i * PART_BYTES, (i + 1) * PART_BYTES),
      }));
      if (i === parts - 1) return json<TourSummary>(response);
      assert.equal(response.status, 200);
    }
    throw new Error("Empty test tour");
  }

  async function verifyPublicGuide({ token, revision }: TourShare, expected: Guide) {
    const response = await view(token);
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    const metadata = await json<SharedTourManifest>(response);
    const bytes = Buffer.byteLength(JSON.stringify(expected));
    assert.deepEqual(metadata, { revision, bytes, parts: partCount(bytes) });
    const chunks: Buffer[] = [];
    for (let i = 0; i < metadata.parts; i++) {
      const part = await view(token, { revision, part: String(i) });
      assert.equal(part.status, 200);
      assert.match(part.headers.get("cache-control") ?? "", /no-store/);
      const chunk = Buffer.from(await part.arrayBuffer());
      assert.equal(chunk.length, Math.min(PART_BYTES, bytes - i * PART_BYTES));
      chunks.push(chunk);
    }
    // No private envelope, teacher identity, planning notes, reviews or storage references.
    const guide = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    assert.ok(isDeepStrictEqual(guide, expected), "The public response must contain exactly the guide");
  }

  const draft = await save(emptyGuide("nb"));
  assert.equal(await status(), null);
  assert.equal((await manage(owner, "POST", { revision: draft.revision, previous: "new" })).status, 422);
  const sample = emptyGuide("nb");
  sample.title = "Molde ved sjøen";
  sample.coverImage = "data:image/jpeg;base64,AAAA";
  Object.assign(sample.stops[0], {
    title: "Ved brygga", text: "Hva hører du?", image: "data:image/png;base64,AAAA", point: { lat: 62.73, lng: 7.15 },
    audio: "data:audio/mpeg;base64," + "AAAA".repeat(PART_BYTES / 4),
    tasks: [{ ...blankTaskText(), id: "sketch", kind: "draw", response: "drawing", prompt: "Tegn en båt." },
      { ...blankTaskText(), id: "name", kind: "write", response: "lines", prompt: "Gi båten et navn." }],
  });
  sample.rebus = {
    kind: "word", solution: "Å", text: "I mål!", image: "data:image/jpeg;base64,AQID",
    clues: [{ stopId: "start", taskId: "name", symbol: "Å", when: "answered" }],
  };
  const original = updatePostTranslation(sample, "start", "en", { title: "On the pier", text: "What can you hear?" });
  const saved = await save(original, draft.revision);
  assert.ok(saved.bytes > PART_BYTES);
  assert.equal(await status(), null);
  for (const invalid of ["", "not-a-link", randomUUID(), source, saved.revision]) {
    assert.equal((await view(invalid)).status, 404);
  }

  const first = await publish(saved.revision);
  assert.deepEqual(await publish(saved.revision, first.revision), first);
  assert.equal((await view(first.revision)).status, 404);
  await verifyPublicGuide(first, original);
  // A valid link opens the viewer, never the underlying Firebase records.
  const { uid } = await getAuth(app).verifyIdToken(owner);
  const record = shareRef(db, uid, source);
  const object = encodeURIComponent(shareFile(first.revision).name);
  const directRecord = await fetch(`http://${hosts[1]}/v1/projects/${project}/databases/(default)/documents/${record.path}`);
  const directFile = await fetch(`http://${hosts[2]}/v0/b/${storageBucket}/o/${object}?alt=media`);
  assert.equal(directRecord.status, 403);
  assert.equal(directFile.status, 403);

  const profile = db.doc("users/" + uid);
  await profile.update({ disabled: true });
  assert.equal((await view(first.token)).status, 404);
  assert.equal((await view(first.token, { revision: first.revision, part: "0" })).status, 404);
  await profile.update({ disabled: false });
  assert.equal((await view(first.token, { revision: first.revision, part: "2" })).status, 400);
  for (const [actor, code] of [["", 401], [pupil, 403], [colleague, 404], [foreign, 404]] as const) {
    assert.equal((await manage(actor, "GET")).status, code);
    assert.equal((await manage(actor, "POST", { revision: saved.revision, previous: first.revision })).status, code);
    assert.equal((await manage(actor, "DELETE", { previous: first.revision })).status, code);
  }
  const revised = structuredClone(original);
  revised.stops[0].audio = "data:audio/mpeg;base64,SUQz";
  revised.description = "Oppdatert innledning";
  const updated = await save(revised, saved.revision);
  assert.deepEqual(await status(), first);
  await verifyPublicGuide(first, original);
  assert.equal((await manage(owner, "POST", { revision: saved.revision, previous: first.revision })).status, 409);
  assert.equal((await manage(owner, "POST", { revision: updated.revision, previous: "new" })).status, 409);
  const next = await publish(updated.revision, first.revision);
  assert.equal(next.token, first.token);
  assert.notEqual(next.revision, first.revision);
  assert.equal((await view(first.token, { revision: first.revision, part: "0" })).status, 409);
  assert.equal((await manage(owner, "DELETE", { previous: first.revision })).status, 409);
  await verifyPublicGuide(next, revised);

  assert.equal((await manage(owner, "DELETE", { previous: next.revision })).status, 200);
  assert.equal(await status(), null);
  assert.equal((await manage(owner, "POST", { revision: updated.revision, previous: next.revision })).status, 409);
  assert.equal((await view(next.token)).status, 404);
  assert.equal((await view(next.token, { revision: next.revision, part: "0" })).status, 404);
  const reopened = await publish(updated.revision);
  assert.notEqual(reopened.token, next.token);
  assert.equal((await view(next.token)).status, 404);
  await verifyPublicGuide(reopened, revised);

  const remove = (revision: string) => tours.DELETE(new Request(baseUrl + "tours?" + new URLSearchParams({ id: source, revision }), {
    method: "DELETE", headers: { Authorization: "Bearer " + owner },
  }));
  assert.equal((await remove(saved.revision)).status, 409);
  await verifyPublicGuide(reopened, revised);
  assert.equal((await remove(updated.revision)).status, 200);
  assert.equal((await view(reopened.token)).status, 404);
  assert.equal((await view(reopened.token, { revision: reopened.revision, part: "0" })).status, 404);
});
