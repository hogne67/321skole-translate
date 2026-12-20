import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { emptyGuide } from "./guide";
import type { ExploreRoom, ExploreTask } from "./room";

const project = process.env.GCLOUD_PROJECT ?? "";
const hosts = [process.env.FIREBASE_AUTH_EMULATOR_HOST, process.env.FIRESTORE_EMULATOR_HOST, process.env.FIREBASE_STORAGE_EMULATOR_HOST];
const isolated = project.startsWith("demo-") && hosts.every(host => /^127\.0\.0\.1:\d+$/.test(host ?? ""));

test("Spaces lists a teacher walk for direct viewing without creating a pupil submission", { skip: !isolated }, async t => {
  const { initializeApp, deleteApp } = await import("firebase-admin/app");
  const { getAuth } = await import("firebase-admin/auth");
  const { getFirestore, FieldValue } = await import("firebase-admin/firestore");
  const { exploreRoomRequest } = await import("./room.server");
  const { beginSpaceFileUpload, finishSpaceFileUpload, readSpaceFile } = await import("../spaceFiles.server");
  const bucket = project + ".appspot.com";
  process.env.FIREBASE_STORAGE_BUCKET = bucket;
  const app = initializeApp({ projectId: project, storageBucket: bucket });
  t.after(() => deleteApp(app));
  const db = getFirestore(app);
  const spaceId = randomUUID();
  const activityId = randomUUID();
  const space = db.doc("spaces/" + spaceId);
  const activities = space.collection("exploreActivities");
  const walk = activities.doc(activityId);
  const school = randomUUID();
  const otherSchool = randomUUID();
  const secondSpace = db.collection("spaces").doc();

  async function signIn(role: "teacher" | "student", schoolId: string, roomId?: string) {
    const email = randomUUID() + "@example.test";
    const password = randomUUID();
    const { uid } = await getAuth(app).createUser({ email, password, emailVerified: true });
    await db.doc("users/" + uid).set({ role, schoolId });
    if (roomId) await db.doc(`spaceMembers/${roomId}_${uid}`).set({
      uid, participantId: uid, spaceId: roomId, role, status: "active",
    });
    const response = await fetch("http://" + hosts[0] + "/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    assert.equal(response.status, 200);
    return { uid, token: (await response.json()).idToken as string };
  }
  const [teacher, pupil, otherRoom, foreign] = await Promise.all([
    signIn("teacher", school), signIn("student", school, spaceId), signIn("student", school, secondSpace.id), signIn("teacher", otherSchool),
  ]);
  await space.set({ ownerId: teacher.uid, schoolId: school, title: "Testrom" });
  await secondSpace.set({ ownerId: teacher.uid, schoolId: school, title: "Annet rom" });
  const api = "http://localhost/api/explore/spaces/" + spaceId;
  const detail = "?activity=" + activityId;
  const request = (actor: typeof teacher | null, query = "", body?: object) => exploreRoomRequest(new Request(api + query, {
    headers: actor ? { Authorization: "Bearer " + actor.token } : {},
    ...(body && { method: "POST", body: JSON.stringify(body) }),
  }), spaceId);
  async function get<T>(actor: typeof teacher, query = ""): Promise<T> {
    const result = await request(actor, query);
    assert.equal(result.status, 200);
    return result.json();
  }
  const post = (actor: typeof teacher, data: object) => request(actor, "", { activityId, ...data });
  const guide = emptyGuide("nb");
  guide.title = "Turen";
  Object.assign(guide.stops[0], { title: "Parken", text: "Lytt til fuglene", point: { lat: 62.73, lng: 7.15 } });
  const create = { action: "create", mode: "walk", title: "Gå turen", example: guide };
  assert.equal((await request(null)).status, 401);
  assert.equal((await post(pupil, create)).status, 403);
  assert.equal((await post(foreign, create)).status, 403);
  assert.equal((await post(teacher, { ...create, example: null })).status, 400);
  assert.equal((await post(teacher, { ...create, example: emptyGuide("nb") })).status, 400);
  assert.equal((await post(teacher, { ...create, mode: "unexpected", instructions: "Test" })).status, 400);
  assert.equal((await post(teacher, { ...create, instructions: " ".repeat(2401) })).status, 400);
  assert.equal((await post(teacher, { ...create, mode: "build", instructions: "" })).status, 400);

  async function upload(purpose: "explore_example_image" | "explore_example_audio", type: string) {
    const upload = await beginSpaceFileUpload(teacher.uid, { spaceId, activityId, purpose, segmentId: "start" }, type, 3);
    assert.equal(new URL(upload.uploadUrl).host, hosts[2]);
    const response = await fetch(upload.uploadUrl, { method: "PUT", headers: { "Content-Type": type }, body: new Uint8Array([1, 2, 3]) });
    assert.equal(response.status, 200);
    const { imageUrl } = await finishSpaceFileUpload(teacher.uid, upload.id);
    return { id: upload.id, url: imageUrl };
  }
  const image = await upload("explore_example_image", "image/png");
  const audio = await upload("explore_example_audio", "audio/wav");
  Object.assign(guide.stops[0], { image: image.url, audio: audio.url, text: "" });
  assert.equal((await post(teacher, { ...create, allowImage: true, allowAudio: true })).status, 201);
  assert.equal((await post(teacher, create)).status, 409);
  const room = await get<ExploreRoom>(pupil);
  assert.equal(room.activities.length, 1);
  const [item] = room.activities;
  assert.equal(item.mode, "walk");
  assert.equal(item.id, activityId);
  assert.equal(item.title, create.title);
  assert.ok(item.createdAtMs > 0);
  assert.equal(item.example, undefined);
  const task = await get<ExploreTask>(pupil, detail);
  assert.equal(task.activity.mode, "walk");
  assert.deepEqual(task.activity.example, guide);
  assert.deepEqual(task.activity.media, { audio: false, image: false });
  assert.equal(task.ownId, null);
  assert.equal(task.own, null);
  assert.equal(task.review, null);
  assert.deepEqual(task.visible, []);
  for (const actor of [otherRoom, foreign]) {
    assert.equal((await request(actor)).status, 403);
    assert.equal((await request(actor, detail)).status, 403);
  }
  for (const file of [image, audio]) {
    const response = await readSpaceFile(pupil.uid, file.id, null);
    assert.equal(response.status, 200);
    assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], [1, 2, 3]);
    for (const actor of [otherRoom, foreign]) await assert.rejects(readSpaceFile(actor.uid, file.id, null), { status: 403 });
  }

  const pupilGuide = emptyGuide("nb");
  pupilGuide.title = "Elevtur";
  Object.assign(pupilGuide.stops[0], { title: "Post", text: "Se på trærne." });
  for (const action of ["save", "submit"]) {
    const result = await post(pupil, { action, guide: pupilGuide, revision: 0 });
    assert.equal(result.status, 403);
  }
  assert.ok((await walk.collection("submissions").get()).empty);
  const remove = await post(teacher, { action: "remove_example", revision: 0, writeId: randomUUID() });
  assert.equal(remove.status, 409);
  assert.deepEqual((await get<ExploreTask>(pupil, detail)).activity.example, guide);

  const revised = { ...guide, description: "Ny innledning" };
  const update = { action: "set_example", revision: 0, replace: true, example: revised, writeId: randomUUID() };
  assert.equal((await post(pupil, update)).status, 403);
  assert.equal((await post(teacher, update)).status, 200);
  assert.equal((await post(teacher, update)).status, 409);
  const updatedWalk = await get<ExploreTask>(pupil, detail);
  assert.equal(updatedWalk.activity.mode, "walk");
  assert.deepEqual(updatedWalk.activity.example, revised);

  // Even a stray submission must not turn a walk into a review or a shared pupil guide.
  const stray = walk.collection("submissions").doc();
  await stray.set({ status: "submitted", guide: pupilGuide, revision: 1 });
  const submission = await request(teacher, detail + "&submission=" + stray.id);
  assert.equal(submission.status, 404);
  const review = await post(teacher, { action: "share", subId: stray.id, revision: 1 });
  assert.equal(review.status, 404);
  assert.deepEqual((await get<ExploreTask>(teacher, detail)).visible, []);

  // An old activity with a teacher example and no mode remains editable by the pupil.
  const legacy = activities.doc();
  await legacy.set({ title: "Lag en tur", instructions: "Bygg", example: pupilGuide, createdAt: FieldValue.serverTimestamp() });
  const listed = await get<ExploreRoom>(pupil);
  assert.equal(listed.activities.find(row => row.id === legacy.id)?.mode, "build");
  const oldTask = await get<ExploreTask>(pupil, "?activity=" + legacy.id);
  assert.equal(oldTask.activity.mode, "build");
  assert.ok(oldTask.ownId);
  assert.equal((await post(pupil, { activityId: legacy.id, action: "save", guide: pupilGuide, revision: 0 })).status, 200);
  const withNote = { ...create, activityId: randomUUID(), example: pupilGuide, instructions: "Møt opp ved parken." };
  assert.equal((await post(teacher, withNote)).status, 201);
  const updated = await get<ExploreRoom>(pupil);
  assert.equal(updated.activities.find(row => row.id === withNote.activityId)?.instructions, withNote.instructions);
  await space.update({ roomClosed: true });
  assert.equal((await post(teacher, { ...create, activityId: randomUUID(), instructions: "" })).status, 409);
});
