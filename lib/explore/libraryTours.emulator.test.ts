import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { emptyGuide, emptyStop } from "./guide";
import { blankTaskText } from "./tasks";
import { DEFAULT_EXPLORE_PLAN } from "./generation";
import { EMPTY_POST_TRANSLATION, updatePostTranslation } from "./localization";
import type { TourDocument, TourSummary } from "./cloudTours";
import type { LibraryTour } from "./libraryTours";

const project = process.env.GCLOUD_PROJECT ?? "";
const hosts = [process.env.FIREBASE_AUTH_EMULATOR_HOST, process.env.FIRESTORE_EMULATOR_HOST, process.env.FIREBASE_STORAGE_EMULATOR_HOST];
const isolated = project.startsWith("demo-") && hosts.every(host => /^127\.0\.0\.1:\d+$/.test(host ?? ""));

test("two teachers can publish, independently copy with either placement, update and withdraw a tour", { skip: !isolated }, async () => {
  const { initializeApp } = await import("firebase-admin/app");
  const { getAuth } = await import("firebase-admin/auth");
  const { getFirestore } = await import("firebase-admin/firestore");
  const library = await import("../../app/api/explore/library/route");
  const privateTours = await import("../../app/api/explore/tours/route");
  const bucket = project + ".appspot.com";
  process.env.FIREBASE_STORAGE_BUCKET = bucket;
  const app = initializeApp({ projectId: project, storageBucket: bucket });
  const db = getFirestore(app);

  async function signIn(role: string, schoolId: string) {
    const email = randomUUID() + "@example.test";
    const password = randomUUID();
    const user = await getAuth(app).createUser({ email, password });
    await db.doc("users/" + user.uid).set({ role, schoolId });
    const response = await fetch("http://" + hosts[0] + "/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    assert.equal(response.status, 200);
    return (await response.json()).idToken as string;
  }
  const [a, b, pupil] = await Promise.all([signIn("teacher", "school-a"), signIn("teacher", "school-b"), signIn("student", "school-a")]);
  const request = (token: string, method: string, query: Record<string, string>, body?: TourDocument) => new Request(
    "http://localhost/test?" + new URLSearchParams(query), { method,
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/octet-stream" },
      body: body && JSON.stringify(body) });
  const source = randomUUID();
  const keep = randomUUID();
  const local = randomUUID();
  const save = (token: string, id: string, base: string, doc: TourDocument) =>
    privateTours.PUT(request(token, "PUT", { id, base, upload: randomUUID(), part: "0", parts: "1" }, doc));
  const publish = (token: string, revision: string) => library.POST(request(token, "POST", { source, revision }));
  const copy = (row: LibraryTour, id: string, placement: string) =>
    library.POST(request(b, "POST", { id: row.id, revision: row.revision, copy: id, placement }));
  const withdraw = (token: string, row: LibraryTour) => library.DELETE(request(token, "DELETE", { id: row.id, revision: row.revision }));
  async function json<T>(response: Response): Promise<T> {
    const result = await response.json();
    assert.equal(response.status, 200, JSON.stringify(result));
    return result as T;
  }
  async function fetchCopy(id: string) {
    const summary = await json<TourSummary>(await privateTours.GET(request(b, "GET", { id })));
    const document = await json<TourDocument>(await privateTours.GET(request(b, "GET", { id, revision: summary.revision, part: "0" })));
    return { summary, document };
  }
  let guide = emptyGuide("nb");
  const original: TourDocument = { guide, plan: { ...DEFAULT_EXPLORE_PLAN, notes: "Privat lærerutkast", categories: ["nature"] }, languages: ["en"], reviews: {} };
  const draft = await json<TourSummary>(await save(a, source, "new", original));
  assert.equal((await publish(a, draft.revision)).status, 422);
  guide.title = "Rovdyr i Norge";
  guide.coverImage = "data:image/jpeg;base64,AAAA";
  Object.assign(guide.stops[0], { title: "Gaupe", text: "Se etter spor.", point: { lat: 62.47, lng: 6.15 }, radiusMeters: 44,
    image: "data:image/jpeg;base64,AAAA", gallery: [{ id: randomUUID(), alt: "Fotspor", source: "data:image/png;base64,AAAA" }],
    audio: "data:audio/mpeg;base64,SUQz", tasks: [{ ...blankTaskText(), id: "q", kind: "draw", response: "drawing", prompt: "Tegn et spor." }] });
  const polygon = [{ lat: 62.471, lng: 6.149 }, { lat: 62.471, lng: 6.151 }, { lat: 62.469, lng: 6.15 }];
  guide.showRouteLine = true;
  guide.walkingRoute = ["_vzcvB_vjvJgEwQfEnK"];
  guide.waypoints = [{ id: "bus", point: { lat: 62.47, lng: 6.15 }, radiusMeters: 5, kind: "bus", note: "Ved skiltet" }];
  guide.stops.push({ ...emptyStop("bjorn"), title: "Bjørn", point: { lat: 62.47, lng: 6.15 }, arrivalPolygon: polygon, audio: guide.stops[0].audio,
    tasks: [{ ...blankTaskText(), id: "q", kind: "action", response: "check", prompt: "Se etter spor." }] });
  guide.rebus = {
    kind: "code", solution: "3", text: "Du fant sporene!", image: "data:image/jpeg;base64,AQID",
    clues: [{ stopId: "bjorn", taskId: "q", symbol: "3", when: "answered" }],
  };
  guide = updatePostTranslation(guide, "start", "en", { ...EMPTY_POST_TRANSLATION, title: "Lynx", text: "Find a track.", audio: guide.stops[0].audio });
  original.guide = guide;
  const saved = await json<TourSummary>(await save(a, source, draft.revision, original));
  assert.equal((await publish(b, saved.revision)).status, 404);
  assert.equal((await privateTours.GET(request(b, "GET", { id: source }))).status, 404);
  assert.equal((await library.GET(new Request("http://localhost/test"))).status, 401);
  assert.equal((await library.GET(request(pupil, "GET", {}))).status, 403);
  const first = await json<LibraryTour>(await publish(a, saved.revision));
  assert.deepEqual(await json(await publish(a, saved.revision)), first);
  const list = await json<{ items: LibraryTour[] }>(await library.GET(request(b, "GET", {})));
  assert.equal(list.items.find(row => row.id === first.id)?.mine, false);
  assert.equal(list.items.find(row => row.id === first.id)?.coverImage, guide.coverImage);
  assert.equal((await withdraw(b, first)).status, 403);
  for (const response of await Promise.all([copy(first, keep, "keep"), copy(first, keep, "keep"), copy(first, local, "local")])) {
    assert.equal(response.status, 200);
  }
  const kept = await fetchCopy(keep);
  assert.deepEqual(kept.document.guide, guide);
  assert.deepEqual(kept.document.languages, ["en"]);
  assert.deepEqual(kept.document.plan, { ...DEFAULT_EXPLORE_PLAN, categories: ["nature"] });
  const relocated = await fetchCopy(local);
  const expected = structuredClone(guide);
  delete expected.walkingRoute;
  delete expected.waypoints;
  for (const stop of expected.stops) {
    stop.point = null; delete stop.radiusMeters; delete stop.arrivalPolygon;
  }
  assert.deepEqual(relocated.document.guide, expected);
  assert.equal((await copy(first, keep, "local")).status, 409);
  relocated.document.guide.stops[0].point = { lat: 59.91, lng: 10.75 };
  await json(await save(b, local, relocated.summary.revision, relocated.document));
  original.guide.title = "Ny utgave";
  delete original.guide.coverImage;
  const updated = await json<TourSummary>(await save(a, source, saved.revision, original));
  assert.equal((await json<{ items: LibraryTour[] }>(await library.GET(request(b, "GET", {})))).items.find(row => row.id === first.id)?.title, "Rovdyr i Norge");
  const latest = await json<LibraryTour>(await publish(a, updated.revision));
  assert.equal(latest.id, first.id);
  assert.equal(latest.title, original.guide.title);
  assert.equal(latest.coverImage, undefined);
  assert.equal((await copy(first, randomUUID(), "keep")).status, 409);
  await json(await privateTours.DELETE(request(a, "DELETE", { id: source, revision: updated.revision })));
  await json(await copy(latest, randomUUID(), "keep"));
  await json(await withdraw(a, latest));
  assert.equal((await copy(latest, randomUUID(), "keep")).status, 404);
  assert.equal((await fetchCopy(keep)).document.guide.title, "Rovdyr i Norge");
  assert.deepEqual((await fetchCopy(local)).document.guide.stops[0].point, { lat: 59.91, lng: 10.75 });
  assert.ok(!(await json<{ items: LibraryTour[] }>(await library.GET(request(b, "GET", {})))).items.some(row => row.id === latest.id));
});
