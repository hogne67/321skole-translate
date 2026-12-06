import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, mock, test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import OpenAI from "openai";

const fixture = randomUUID().slice(0, 8);
const schoolId = `school-${fixture}`;
const spaceId = `room-${fixture}`;
const pupil = `pupil-${fixture}`;
const assignmentId = "workshop";
const submissionId = `${spaceId}_${assignmentId}_${pupil}`;
const projectId = process.env.GCLOUD_PROJECT ?? "demo-podcast-ai-policy-test";
assert.match(projectId, /^demo-[a-z0-9-]+$/);
const app = initializeApp({ projectId });
const db = getFirestore(app);
const school = db.doc(`schools/${schoolId}`);
const assignment = db.doc(`spaces/${spaceId}/lessons/${assignmentId}`);
const config = {
  assignmentText: "Fiktiv oppgave om planlegging av en podkast.",
  aiSupport: "coach",
  aiUsageLimit: 3,
  segments: [{ id: "intro", title: "Innledning" }],
};

before(async () => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? "", /^127\.0\.0\.1:\d+$/);
  assert.equal(process.env.OPENAI_API_KEY, "isolated-test-no-network");
  mock.method(getAuth(app), "verifyIdToken", async (token: string) => {
    assert.equal(token, pupil);
    return { uid: pupil, firebase: { sign_in_provider: "password" } };
  });
  await Promise.all([
    db.doc(`users/${pupil}`).set({ role: "student" }),
    db.doc(`spaces/${spaceId}`).set({ ownerId: "synthetic-teacher", schoolId, isOpen: true, writingAiDisabled: true }),
    db.doc(`spaceMembers/${spaceId}_${pupil}`).set({
      spaceId, uid: pupil, participantId: pupil, role: "student", status: "active", active: true, archived: false,
    }),
    assignment.set({ title: "Fiktiv podkast", language: "nb", podcastWorkshopConfig: config }),
    school.set({ status: "active", aiPolicy: {
      version: 1, pupilHelpDisabled: true, lessonFeedbackDisabled: false, writingFeedbackDisabled: false, writingDisabled: true,
    } }),
  ]);
});

after(async () => {
  mock.restoreAll();
  await deleteApp(app);
});

async function requestAiHelp() {
  const { POST } = await import("../../app/api/spaces/[spaceId]/lessons/[assignmentId]/podcast-ai-support/route");
  return POST(new Request("http://127.0.0.1/api/synthetic", {
    method: "POST",
    headers: { Authorization: `Bearer ${pupil}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      sectionId: "ideas", sectionTitle: "Ideer", currentText: "Fiktivt elevnotat", room: "ideas",
    }),
  }), { params: Promise.resolve({ spaceId, assignmentId }) });
}

test("school pupil-help settings take effect for an already assigned podcast before any provider call", async () => {
  const provider = mock.method(OpenAI.Responses.prototype, "create", async () => ({ output_text: "Øving: foreslå ett eksempel." }));
  try {
    const disabled = await requestAiHelp();
    assert.equal(disabled.status, 403);
    assert.equal((await disabled.json()).code, "pupil_help_disabled");
    assert.equal(provider.mock.callCount(), 0);
    assert.equal((await assignment.collection("submissions").doc(submissionId).get()).exists, false);
    assert.equal((await db.doc(`spaceSubmissions/${submissionId}`).get()).exists, false);

    await school.update({
      "aiPolicy.pupilHelpDisabled": false,
      "aiPolicy.writingFeedbackDisabled": true,
      "aiPolicy.version": 2,
    });
    const allowed = await requestAiHelp();
    assert.equal(allowed.status, 200, await allowed.clone().text());
    assert.equal((await allowed.json()).usage.remaining, 2);
    assert.equal(provider.mock.callCount(), 1);

    await assignment.update({ "podcastWorkshopConfig.aiSupport": "off" });
    const assignmentDisabled = await requestAiHelp();
    assert.equal(assignmentDisabled.status, 403);
    assert.equal(provider.mock.callCount(), 1);
  } finally {
    provider.mock.restore();
  }
});
