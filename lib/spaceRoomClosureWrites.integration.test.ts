import assert from "node:assert/strict";
import { generateKeyPairSync, randomUUID } from "node:crypto";
import { test } from "node:test";
import { cert, deleteApp as deleteAdminApp, initializeApp as initializeAdminApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, signInAnonymously, type User } from "firebase/auth";

const projectId = "demo-spaces-room-closure";
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST ?? "";
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "";
const loopback = /^127\.0\.0\.1:\d+$/;

test("the archive freezes reviews until the room returns to closed and keeps prior work readable", {
  skip: !loopback.test(firestoreHost) || !loopback.test(authHost) || process.env.GOOGLE_CLOUD_PROJECT !== projectId,
}, async t => {
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  const adminApp = initializeAdminApp({
    projectId,
    credential: cert({ projectId, clientEmail: "demo@example.invalid", privateKey }),
  });
  const db = getFirestore(adminApp);
  const suffix = randomUUID().slice(0, 8);
  const clients: ReturnType<typeof initializeApp>[] = [];
  t.after(async () => {
    await Promise.all(clients.map(deleteApp));
    await deleteAdminApp(adminApp);
  });

  async function studentClient(label: string, role?: "teacher" | "student") {
    const app = initializeApp({ apiKey: "local-synthetic", projectId, authDomain: projectId + ".invalid" }, label + "-" + suffix);
    clients.push(app);
    const auth = getAuth(app);
    connectAuthEmulator(auth, "http://" + authHost, { disableWarnings: true });
    const { user } = role
      ? await createUserWithEmailAndPassword(auth, label + "-" + suffix + "@example.invalid", "synthetic-" + randomUUID())
      : await signInAnonymously(auth);
    if (role) await db.doc("users/" + user.uid).set({ role, onboardingComplete: true });
    return user;
  }

  async function request(user: User, body?: object, method = body ? "POST" : "GET") {
    return new Request("http://127.0.0.1/spaces-test", {
      method,
      headers: { authorization: "Bearer " + await user.getIdToken(), "content-type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  }

  const [owner, account, codePupil, outsider] = await Promise.all([
    studentClient("owner", "teacher"), studentClient("account", "student"), studentClient("code"), studentClient("outsider"),
  ]);
  const spaceId = "room-" + suffix;
  const otherSpaceId = "open-room-" + suffix;
  const assignmentId = "synthetic-lesson";
  const room = { ownerId: owner.uid, ownershipType: "private", isOpen: true };
  const pupils = [account, codePupil];
  const classroom = db.doc("spaces/" + spaceId);
  const otherClassroom = db.doc("spaces/" + otherSpaceId);
  await Promise.all([
    classroom.set(room),
    otherClassroom.set(room),
    ...[spaceId, otherSpaceId].flatMap(id => pupils.map(student =>
      db.doc("spaceMembers/" + id + "_" + student.uid).set({
        spaceId: id, uid: student.uid, participantId: student.uid, role: "student", status: "active",
        ...(student.isAnonymous ? { isAnon: true } : {}),
      }))),
    ...[classroom, otherClassroom].map(ref => ref.collection("lessons").doc(assignmentId).set({ title: "Oppgave" })),
  ]);

  const { PATCH: changeRoom } = await import("../app/api/teacher/spaces/[spaceId]/closure/route");
  const { POST: save } = await import("../app/api/student/spaces/[spaceId]/lessons/[assignmentId]/submission/route");
  const { POST: assignGeometry } = await import("../app/api/spaces/[spaceId]/geometry-assign/route");
  const { POST: submitGeometry } = await import("../app/api/spaces/[spaceId]/lessons/[assignmentId]/geometry-submit/route");
  const { GET: readGeometry } = await import("../app/api/spaces/[spaceId]/lessons/[assignmentId]/geometry-submission/[studentUid]/route");
  const { POST: reviewGeometry } = await import("../app/api/spaces/[spaceId]/lessons/[assignmentId]/geometry-review/[studentUid]/route");
  const { POST: startFileUpload } = await import("../app/api/space-files/route");
  const { POST: notifyFeedback } = await import("../app/api/notifications/teacher-feedback/route");
  const { POST: inviteStaff } = await import("../app/api/teacher/spaces/[spaceId]/staff/route");
  const { PATCH: manageStudent } = await import("../app/api/teacher/spaces/[spaceId]/members/[memberId]/route");
  const roomContext = { params: Promise.resolve({ spaceId }) };
  const lessonContext = { params: Promise.resolve({ spaceId, assignmentId }) };
  const otherLessonContext = { params: Promise.resolve({ spaceId: otherSpaceId, assignmentId }) };
  const geometry = { worksheet: { title: "Arbeidsark" }, answersByTaskId: { example: "Syntetisk svar" } };

  function draft(uid: string, status: "draft" | "submitted", answer: string) {
    return { payload: { uid, participantId: uid, status, answers: { open: answer } } };
  }

  async function rejectsClosed(response: Response) {
    assert.equal(response.status, 409);
    assert.equal((await response.json()).error, "room_closed");
  }

  const firstAssignment = await assignGeometry(await request(owner, { worksheet: geometry.worksheet }), roomContext);
  assert.equal(firstAssignment.status, 200);
  const geometryAssignmentId: string = (await firstAssignment.json()).assignmentId;
  const geometryContext = { params: Promise.resolve({ spaceId, assignmentId: geometryAssignmentId }) };
  const reviewContext = { params: Promise.resolve({ spaceId, assignmentId: geometryAssignmentId, studentUid: account.uid }) };
  assert.equal((await submitGeometry(await request(account, geometry), geometryContext)).status, 200);

  for (const pupil of pupils) {
    const response = await save(await request(pupil, draft(pupil.uid, "draft", "Tidligere arbeid")), lessonContext);
    assert.equal(response.status, 200, await response.text());
  }

  const close = await changeRoom(await request(owner, { action: "close" }, "PATCH"), roomContext);
  assert.equal(close.status, 200);
  assert.equal((await close.json()).roomClosed, true);
  for (const pupil of pupils) {
    await rejectsClosed(await save(await request(pupil, draft(pupil.uid, "submitted", "Nytt svar")), lessonContext));
    await rejectsClosed(await save(await request(pupil, draft(pupil.uid, "draft", "Endret kladd")), lessonContext));
    const submissionId = [spaceId, assignmentId, pupil.uid].join("_");
    const stored = await classroom.collection("lessons").doc(assignmentId).collection("submissions").doc(submissionId).get();
    assert.equal(stored.get("answers.open"), "Tidligere arbeid");
    assert.equal(stored.get("status"), "draft");
  }
  assert.equal((await save(await request(account, draft(account.uid, "submitted", "Annet rom")), otherLessonContext)).status, 200);
  await rejectsClosed(await assignGeometry(await request(owner, { worksheet: geometry.worksheet }), roomContext));
  await rejectsClosed(await submitGeometry(await request(account, geometry), geometryContext));
  await rejectsClosed(await startFileUpload(await request(codePupil, {
    spaceId, activityId: assignmentId, submissionId: [spaceId, assignmentId, codePupil.uid].join("_"),
    purpose: "audio_reading", contentType: "audio/webm", size: 10,
  })));

  assert.equal((await readGeometry(await request(outsider), reviewContext)).status, 403);
  const review = await reviewGeometry(await request(owner, { status: "reviewed", feedback: "Godt jobbet" }), reviewContext);
  assert.equal(review.status, 200, await review.text());
  const read = await readGeometry(await request(account), reviewContext);
  assert.equal(read.status, 200);
  const { submission } = await read.json();
  assert.equal(submission.answersByTaskId.example, geometry.answersByTaskId.example);
  assert.equal(submission.teacherFeedback.summary, "Godt jobbet");

  const notice = { spaceId, assignmentId: geometryAssignmentId, subId: account.uid, locale: "nb" };
  const pupilId = [spaceId, account.uid].join("_");
  const pupilContext = { params: Promise.resolve({ spaceId, memberId: pupilId }) };
  async function change(action: "archive" | "unarchive" | "reopen", actor = owner) {
    return await changeRoom(await request(actor, { action }, "PATCH"), roomContext);
  }

  assert.equal((await change("archive", outsider)).status, 403);
  const archive = await change("archive");
  assert.equal(archive.status, 200, await archive.text());
  assert.equal((await classroom.get()).get("roomClosed"), true);
  assert.equal((await classroom.get()).get("roomArchived"), true);
  assert.equal((await change("reopen")).status, 409);

  const attemptedReview = await reviewGeometry(await request(owner, { status: "needs_work", feedback: "Endret" }), reviewContext);
  assert.equal(attemptedReview.status, 409);
  assert.equal((await attemptedReview.json()).error, "room_archived");
  assert.equal((await notifyFeedback(await request(owner, notice))).status, 409);
  assert.equal((await inviteStaff(await request(owner, { email: "new@example.invalid", role: "co_teacher" }), roomContext)).status, 409);
  assert.equal((await manageStudent(await request(owner, { displayName: "Endret navn" }, "PATCH"), pupilContext)).status, 409);
  for (const pupil of pupils) {
    await rejectsClosed(await save(await request(pupil, draft(pupil.uid, "submitted", "Forsøk fra arkivet")), lessonContext));
  }

  assert.equal((await readGeometry(await request(codePupil), reviewContext)).status, 403);
  const archivedRead = await readGeometry(await request(account), reviewContext);
  assert.equal(archivedRead.status, 200);
  assert.equal((await archivedRead.json()).submission.teacherFeedback.summary, "Godt jobbet");
  const teacherRead = await readGeometry(await request(owner), reviewContext);
  assert.equal(teacherRead.status, 200);

  const unarchive = await change("unarchive");
  assert.equal(unarchive.status, 200, await unarchive.text());
  assert.equal((await classroom.get()).get("roomClosed"), true);
  assert.equal((await classroom.get()).get("roomArchived") === true, false);
  const correction = await reviewGeometry(await request(owner, { status: "reviewed", feedback: "Justert vurdering" }), reviewContext);
  assert.equal(correction.status, 200);
  assert.equal((await notifyFeedback(await request(owner, notice))).status, 200);
  await rejectsClosed(await save(await request(account, draft(account.uid, "submitted", "Fortsatt lukket")), lessonContext));

  const reopen = await changeRoom(await request(owner, { action: "reopen" }, "PATCH"), roomContext);
  assert.equal(reopen.status, 200);
  assert.equal((await reopen.json()).roomClosed, false);
  for (const pupil of pupils) {
    assert.equal((await save(await request(pupil, draft(pupil.uid, "submitted", "Levert etter gjenåpning")), lessonContext)).status, 200);
  }
  assert.equal((await assignGeometry(await request(owner, { worksheet: geometry.worksheet }), roomContext)).status, 200);
});
