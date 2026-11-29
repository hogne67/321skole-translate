import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestContext, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteField, doc, getDoc, setDoc, updateDoc, writeBatch, type Firestore } from "firebase/firestore";

const projectId = "demo-room-closure-rules";
const schoolRoom = "schoolroom";
const privateRoom = "privateroom";
const adjacentRoom = "oldroom";
const school = "synthetic-school";
const teacher = "owner";
const pupil = "pupil";
const codePupil = "codepupil";
const codeParticipant = "codedparticipant";
const peer = "peer";
const draft = "kladd";
const delivered = "levert";

let env: RulesTestEnvironment;

function emulatorFirestore(context: RulesTestContext): Firestore {
  // RulesTestContext supports the modular API but declares its instance with the compat type.
  return context.firestore() as unknown as Firestore;
}

function firestore(uid: string) {
  return emulatorFirestore(env.authenticatedContext(uid, {
    firebase: { sign_in_provider: uid === codePupil ? "anonymous" : "password" },
  }));
}

function member(room: string, uid: string, participantId = uid, active = true) {
  return { spaceId: room, uid, role: "student", participantId, status: active ? "active" : "removed", active, archived: !active };
}

function lessonWork(room: string, activity: string, uid: string, participantId = uid, status = "draft") {
  return { spaceId: room, assignmentId: activity, uid, participantId, status, answers: { q: "Øvingssvar" } };
}

function lessonRef(db: Firestore, room: string, activity: string, participantId: string) {
  return doc(db, "spaces", room, "lessons", activity, "submissions", [room, activity, participantId].join("_"));
}

function writingRef(db: Firestore, room: string, activity: string, participantId: string) {
  return doc(db, "spaces", room, "writingActivities", activity, "submissions", [room, activity, participantId].join("_"));
}

before(async () => {
  const emulator = /^(127\.0\.0\.1|localhost):(\d+)$/.exec(process.env.FIRESTORE_EMULATOR_HOST ?? "");
  assert.ok(emulator, "Use a loopback Firestore emulator.");
  env = await initializeTestEnvironment({
    projectId,
    firestore: { host: emulator[1], port: Number(emulator[2]), rules: await readFile("firestore.rules", "utf8") },
  });
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = emulatorFirestore(context);
    const batch = writeBatch(db);
    batch.set(doc(db, "users", teacher), { role: "teacher" });
    batch.set(doc(db, "users", pupil), { role: "student" });
    batch.set(doc(db, "users", peer), { role: "student" });
    batch.set(doc(db, "users", "admin"), { role: "admin" });
    batch.set(doc(db, "schools", school), { status: "active", pupilAccountProviders: ["email"] });
    batch.set(doc(db, "spaces", schoolRoom), { ownerId: teacher, schoolId: school, title: "Lukket skolerom", isOpen: true, roomClosed: true });
    batch.set(doc(db, "spaces", privateRoom), { ownerId: teacher, title: "Lukket privatrom", isOpen: true, roomClosed: true });
    batch.set(doc(db, "spaces", adjacentRoom), { ownerId: teacher, title: "Eldre rom", isOpen: false });
    batch.set(doc(db, "spaceMembers", schoolRoom + "_" + pupil), member(schoolRoom, pupil));
    batch.set(doc(db, "spaceMembers", schoolRoom + "_" + peer), member(schoolRoom, peer));
    batch.set(doc(db, "spaceMembers", schoolRoom + "_" + codePupil), {
      ...member(schoolRoom, codePupil, codeParticipant), isAnon: true, schoolPupilCodeAccess: true,
    });
    batch.set(doc(db, "spaceMembers", privateRoom + "_" + pupil), member(privateRoom, pupil));
    batch.set(doc(db, "spaceMembers", privateRoom + "_" + peer), member(privateRoom, peer, peer, false));
    batch.set(doc(db, "spaceMembers", adjacentRoom + "_" + pupil), member(adjacentRoom, pupil));
    for (const assignment of [draft, delivered, "newlesson"]) {
      batch.set(doc(db, "spaces", schoolRoom, "lessons", assignment), { title: "Syntetisk oppgave" });
    }
    const draftRecord = lessonWork(schoolRoom, draft, pupil);
    batch.set(lessonRef(db, schoolRoom, draft, pupil), draftRecord);
    batch.set(doc(db, "spaceSubmissions", [schoolRoom, draft, pupil].join("_")), draftRecord);
    batch.set(lessonRef(db, schoolRoom, draft, codeParticipant), lessonWork(schoolRoom, draft, codePupil, codeParticipant));
    batch.set(lessonRef(db, schoolRoom, delivered, pupil), lessonWork(schoolRoom, delivered, pupil, pupil, "submitted"));
    batch.set(doc(db, "spaces", schoolRoom, "writingActivities", delivered), { title: "Skriveoppgave" });
    batch.set(doc(db, "spaces", schoolRoom, "writingActivities", "newwriting"), { title: "Ny skriveoppgave" });
    batch.set(writingRef(db, schoolRoom, delivered, pupil), {
      spaceId: schoolRoom, activityId: delivered, uid: pupil, studentUid: pupil, participantId: pupil,
      status: "submitted", finalText: "Øvingstekst",
    });
    batch.set(doc(db, "spaces", schoolRoom, "board", "state"), { active: true, sessionId: "synthetic" });
    batch.set(doc(db, "spaces", adjacentRoom, "lessons", draft), { title: "Naborom" });
    batch.set(lessonRef(db, adjacentRoom, draft, pupil), lessonWork(adjacentRoom, draft, pupil));
    await batch.commit();
  });
});

after(async () => { await env?.cleanup(); });

test("clients cannot set or clear the trusted room status", async () => {
  for (const user of [teacher, "admin"]) {
    const db = firestore(user);
    const room = doc(db, "spaces", schoolRoom);
    await assertFails(updateDoc(room, { roomClosed: false }));
    await assertFails(updateDoc(room, { roomClosed: deleteField() }));
    await assertFails(setDoc(doc(db, "spaces", "client-" + user), {
      ownerId: user, title: "Syntetisk rom", isOpen: true, roomClosed: true,
    }));
  }
  await assertSucceeds(updateDoc(doc(firestore(teacher), "spaces", schoolRoom), { title: "Endret navn" }));
});

test("closed rooms keep existing work readable for both supported pupil sessions", async () => {
  const db = firestore(pupil);
  const visibleDraft = await assertSucceeds(getDoc(lessonRef(db, schoolRoom, draft, pupil)));
  assert.equal(visibleDraft.get("answers.q"), "Øvingssvar");
  await assertSucceeds(getDoc(doc(db, "spaces", schoolRoom, "lessons", delivered)));
  await assertSucceeds(getDoc(doc(db, "spaceSubmissions", [schoolRoom, draft, pupil].join("_"))));
  await assertSucceeds(getDoc(writingRef(db, schoolRoom, delivered, pupil)));
  await assertSucceeds(getDoc(lessonRef(firestore(codePupil), schoolRoom, draft, codeParticipant)));
  await assertFails(getDoc(lessonRef(firestore(peer), schoolRoom, draft, pupil)));
});

test("closed rooms reject SDK mutations from an existing pupil session", async () => {
  const db = firestore(pupil);
  await assertFails(updateDoc(lessonRef(db, schoolRoom, draft, pupil), { answers: { q: "Endring" } }));
  await assertFails(updateDoc(lessonRef(db, schoolRoom, draft, pupil), { status: "submitted" }));
  await assertFails(setDoc(lessonRef(db, schoolRoom, "newlesson", pupil), lessonWork(schoolRoom, "newlesson", pupil)));
  await assertFails(updateDoc(doc(db, "spaceSubmissions", [schoolRoom, draft, pupil].join("_")), { status: "submitted" }));
  await assertFails(updateDoc(writingRef(db, schoolRoom, delivered, pupil), { finalText: "Endring" }));
  await assertFails(setDoc(writingRef(db, schoolRoom, "newwriting", pupil), {
    spaceId: schoolRoom, activityId: "newwriting", uid: pupil, studentUid: pupil, participantId: pupil,
    status: "submitted", finalText: "Ny tekst",
  }));
  await assertFails(updateDoc(lessonRef(firestore(codePupil), schoolRoom, draft, codeParticipant), { status: "submitted" }));
  await assertFails(setDoc(doc(db, "spaces", schoolRoom, "boardResponses", "synthetic_anon_pupil"), {
    sessionId: "synthetic", pollChoice: "A",
  }));
});

test("teacher grading and removal survive closure, while new work and legacy reactivation stop", async () => {
  const db = firestore(teacher);
  const grade = writeBatch(db);
  const review = { status: "reviewed", teacherFeedback: { text: "Syntetisk tilbakemelding" } };
  grade.update(lessonRef(db, schoolRoom, delivered, pupil), review);
  grade.set(doc(db, "spaceSubmissions", [schoolRoom, delivered, pupil].join("_")), {
    ...lessonWork(schoolRoom, delivered, pupil, pupil, "submitted"), ...review,
  });
  grade.update(writingRef(db, schoolRoom, delivered, pupil), review);
  await assertSucceeds(grade.commit());
  const visibleGrade = await assertSucceeds(getDoc(lessonRef(firestore(pupil), schoolRoom, delivered, pupil)));
  assert.equal(visibleGrade.get("teacherFeedback.text"), review.teacherFeedback.text);
  await assertFails(setDoc(doc(db, "spaces", schoolRoom, "lessons", "new"), { title: "Ny oppgave" }));
  await assertFails(setDoc(doc(db, "spaces", schoolRoom, "writingActivities", "new"), { title: "Ny skriveoppgave" }));

  await assertFails(updateDoc(doc(db, "spaceMembers", privateRoom + "_" + peer), { status: "active", active: true, archived: false }));
  const activeMember = doc(db, "spaceMembers", privateRoom + "_" + pupil);
  await assertFails(updateDoc(activeMember, { uid: peer }));
  await assertSucceeds(updateDoc(activeMember, { status: "removed", active: false, archived: true }));
  await assertFails(getDoc(doc(firestore(pupil), "spaces", privateRoom)));
});

test("unmarked legacy rooms and a reopened room accept work normally", async () => {
  const db = firestore(pupil);
  await assertSucceeds(updateDoc(lessonRef(db, adjacentRoom, draft, pupil), { status: "submitted" }));
  await env.withSecurityRulesDisabled(async (context) => {
    await updateDoc(doc(emulatorFirestore(context), "spaces", schoolRoom), { roomClosed: deleteField() });
  });
  await assertSucceeds(updateDoc(lessonRef(db, schoolRoom, draft, pupil), { status: "submitted" }));
  await assertSucceeds(updateDoc(doc(db, "spaceSubmissions", [schoolRoom, draft, pupil].join("_")), { status: "submitted" }));
  await assertSucceeds(setDoc(doc(db, "spaces", schoolRoom, "boardResponses", "synthetic_anon_pupil"), {
    sessionId: "synthetic", pollChoice: "A",
  }));
});
