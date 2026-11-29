import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestContext, type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, deleteField, doc, getDoc, serverTimestamp, setDoc, updateDoc, writeBatch, type Firestore } from "firebase/firestore";

const projectId = "demo-room-archive-rules";
const room = "archive-school-room";
const schoolId = "synthetic-archive-school";
const owner = "owner";
const coTeacher = "co-teacher";
const pupil = "pupil";
const codePupil = "code-pupil";
const codeParticipant = "code-participant";
const peer = "peer";
const visitor = "visitor";
const admin = "admin";
const assignment = "synthetic-lesson";
const writing = "synthetic-writing";
const savedFeedback = "Syntetisk tilbakemelding";
const review = { status: "reviewed", teacherFeedback: { text: "Endret vurdering" } };

let env: RulesTestEnvironment;

function modularFirestore(context: RulesTestContext): Firestore {
  // The rules testing SDK exposes a compat wrapper over the same modular instance.
  return context.firestore() as unknown as Firestore;
}

function firestore(uid: string) {
  return modularFirestore(env.authenticatedContext(uid, {
    firebase: { sign_in_provider: uid === codePupil ? "anonymous" : "password" },
  }));
}

function memberRef(db: Firestore, uid: string) {
  return doc(db, "spaceMembers", room + "_" + uid);
}

function lessonRef(db: Firestore, participantId: string, activityId = assignment) {
  return doc(db, "spaces", room, "lessons", activityId, "submissions", [room, activityId, participantId].join("_"));
}

function writingRef(db: Firestore, participantId: string) {
  return doc(db, "spaces", room, "writingActivities", writing, "submissions", [room, writing, participantId].join("_"));
}

function indexRef(db: Firestore, participantId: string) {
  return doc(db, "spaceSubmissions", [room, assignment, participantId].join("_"));
}

function work(uid: string, participantId = uid) {
  return {
    spaceId: room, assignmentId: assignment, uid, participantId,
    answers: { example: "Øvingssvar" }, status: "submitted", teacherFeedback: { text: savedFeedback },
  };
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
    const db = modularFirestore(context);
    const batch = writeBatch(db);
    batch.set(doc(db, "users", owner), { role: "teacher" });
    batch.set(doc(db, "users", admin), { role: "admin" });
    batch.set(doc(db, "users", coTeacher), { role: "teacher", schoolId, schoolRole: "school_teacher", schoolStatus: "active" });
    batch.set(doc(db, "schools", schoolId), { status: "active", pupilAccountProviders: ["email"] });
    batch.set(doc(db, "schools", schoolId, "members", coTeacher), { uid: coTeacher, schoolId, role: "school_teacher", status: "active" });
    batch.set(doc(db, "spaces", room), { ownerId: owner, schoolId, title: "Syntetisk arkivrom", isOpen: true, roomClosed: true, roomArchived: true });
    batch.set(doc(db, "spaces", "adjacent"), { ownerId: owner, title: "Syntetisk åpent naborom", isOpen: true });
    batch.set(doc(db, "spaces", room, "lessons", assignment), { title: "Leseoppgave" });
    batch.set(doc(db, "spaces", room, "writingActivities", writing), { title: "Skriveoppgave" });
    batch.set(doc(db, "spaces", room, "board", "state"), { active: true, sessionId: "synthetic" });
    batch.set(doc(db, "spaces", room, "boardResponses", "synthetic-response"), { sessionId: "synthetic", text: "Øvingssvar" });
    for (const uid of [pupil, codePupil, peer, coTeacher]) {
      const participantId = uid === codePupil ? codeParticipant : uid;
      const role = uid === coTeacher ? "co_teacher" : "student";
      batch.set(memberRef(db, uid), {
        spaceId: room, uid, role, participantId, status: "active", active: true, archived: false,
        ...(uid === codePupil ? { isAnon: true, schoolPupilCodeAccess: true } : {}),
      });
      if (role !== "student") continue;
      batch.set(lessonRef(db, participantId), work(uid, participantId));
      batch.set(indexRef(db, participantId), work(uid, participantId));
      batch.set(writingRef(db, participantId), {
        spaceId: room, activityId: writing, uid, studentUid: uid, participantId, status: "submitted",
        finalText: "Øvingstekst", teacherFeedback: { text: savedFeedback },
      });
    }
    await batch.commit();
  });
});

after(async () => { await env?.cleanup(); });

test("account and code pupils retain only their own work and feedback in the archive", async () => {
  for (const [uid, participantId] of [[pupil, pupil], [codePupil, codeParticipant]]) {
    const db = firestore(uid);
    await assertSucceeds(getDoc(doc(db, "spaces", room)));
    for (const ownWork of [lessonRef(db, participantId), writingRef(db, participantId), indexRef(db, participantId)]) {
      assert.equal((await assertSucceeds(getDoc(ownWork))).get("teacherFeedback.text"), savedFeedback);
    }
    for (const otherWork of [lessonRef(db, peer), writingRef(db, peer), indexRef(db, peer)]) {
      await assertFails(getDoc(otherWork));
    }
    await assertFails(updateDoc(lessonRef(db, participantId), { answers: { example: "Endring" } }));
    await assertFails(updateDoc(writingRef(db, participantId), { finalText: "Endring" }));
    await assertFails(updateDoc(indexRef(db, participantId), { status: "draft" }));
  }
  await assertFails(getDoc(doc(firestore(visitor), "spaces", room)));
});

test("staff can read earlier work but cannot grade, remove or change teaching content", async () => {
  for (const uid of [owner, coTeacher, admin]) {
    const db = firestore(uid);
    await assertSucceeds(getDoc(lessonRef(db, pupil)));
    await assertSucceeds(getDoc(writingRef(db, pupil)));
    await assertFails(updateDoc(lessonRef(db, pupil), review));
    await assertFails(updateDoc(writingRef(db, pupil), review));
    await assertFails(updateDoc(indexRef(db, pupil), review));
    await assertFails(setDoc(lessonRef(db, pupil, "another-lesson"), { ...work(pupil), assignmentId: "another-lesson" }));
    await assertFails(updateDoc(doc(db, "spaces", room, "lessons", assignment), { title: "Endring" }));
    await assertFails(updateDoc(doc(db, "spaces", room, "writingActivities", writing), { title: "Endring" }));
    await assertFails(deleteDoc(doc(db, "spaces", room, "lessons", assignment)));
    await assertFails(deleteDoc(writingRef(db, pupil)));
    await assertFails(updateDoc(doc(db, "spaces", room, "board", "state"), { active: false }));
    await assertFails(deleteDoc(doc(db, "spaces", room, "boardResponses", "synthetic-response")));
  }
});

test("archive status is server-only and staff may still revoke room access", async () => {
  for (const uid of [owner, admin]) {
    const db = firestore(uid);
    await assertFails(updateDoc(doc(db, "spaces", room), { roomArchived: deleteField() }));
    await assertFails(updateDoc(doc(db, "spaces", room), { title: "Endring" }));
    await assertFails(setDoc(doc(db, "spaces", "created-by-" + uid), {
      ownerId: uid, title: "Syntetisk", isOpen: true, roomArchived: true,
    }));
  }
  const db = firestore(owner);
  await assertFails(updateDoc(doc(db, "spaces", "adjacent"), { roomArchived: true }));
  await assertSucceeds(updateDoc(doc(db, "spaces", "adjacent"), { title: "Oppdatert naborom" }));
  await assertFails(updateDoc(memberRef(db, peer), { displayName: "Endret navn" }));
  await assertSucceeds(updateDoc(memberRef(db, peer), {
    status: "removed", active: false, archived: true, removedAt: serverTimestamp(), removedBy: owner,
  }));
  await assertFails(getDoc(lessonRef(firestore(peer), peer)));
});

test("returning to closed allows grading again and keeps pupil edits disabled", async () => {
  await env.withSecurityRulesDisabled(async (context) => {
    await updateDoc(doc(modularFirestore(context), "spaces", room), { roomArchived: deleteField() });
  });
  const db = firestore(owner);
  const grade = writeBatch(db);
  grade.update(lessonRef(db, pupil), review);
  grade.update(indexRef(db, pupil), review);
  grade.update(writingRef(db, pupil), review);
  await assertSucceeds(grade.commit());
  const pupilDb = firestore(pupil);
  assert.equal((await assertSucceeds(getDoc(lessonRef(pupilDb, pupil)))).get("teacherFeedback.text"), review.teacherFeedback.text);
  await assertFails(updateDoc(lessonRef(pupilDb, pupil), { answers: { example: "Endring" } }));
  await assertFails(setDoc(doc(db, "spaces", room, "lessons", "new-in-closed"), { title: "Ny oppgave" }));
});
