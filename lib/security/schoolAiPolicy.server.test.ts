import assert from "node:assert/strict";
import { test } from "node:test";

import { isSpaceAiDisabled, readEffectiveSpaceAiRestrictions, readSchoolAiPolicy, schoolAiSelection, updateSchoolAiPolicy } from "./schoolAiPolicy.server";

function database(schools: Record<string, Record<string, unknown>>) {
  return {
    collection: (name: string) => {
      assert.equal(name, "schools");
      return { doc: (id: string) => ({ get: async () => ({ exists: id in schools, data: () => schools[id] }) }) };
    },
  } as Parameters<typeof isSpaceAiDisabled>[0];
}

test("school policy defaults preserve current room behaviour", async () => {
  const db = database({ school: { name: "Synthetic" } });
  assert.deepEqual(readSchoolAiPolicy({}), { lessonFeedbackDisabled: false, writingDisabled: false, version: 0 });
  assert.equal(await isSpaceAiDisabled(db, { schoolId: "school", writingAiDisabled: false }, "writingPupilHelp"), false);
  assert.equal(await isSpaceAiDisabled(db, { schoolId: "school", writingAiDisabled: true }, "writingPupilHelp"), true);
  assert.equal(await isSpaceAiDisabled(db, { schoolId: "school", lessonAiFeedbackDisabled: true }, "lessonFeedback"), true);
});

test("school restriction overrides a room that permits AI", async () => {
  const db = database({ school: { aiPolicy: { lessonFeedbackDisabled: true, writingDisabled: true, version: 1 } } });
  assert.equal(await isSpaceAiDisabled(db, { schoolId: "school", writingAiDisabled: false }, "writingPupilHelp"), true);
  assert.equal(await isSpaceAiDisabled(db, { schoolId: "school", lessonAiFeedbackDisabled: false }, "lessonFeedback"), true);
  assert.equal(await isSpaceAiDisabled(db, { schoolId: null, writingAiDisabled: false }, "writingPupilHelp"), false);
});

test("broken school binding or malformed policy never enables AI", async () => {
  const db = database({ school: { aiPolicy: "broken" } });
  assert.equal(await isSpaceAiDisabled(db, { schoolId: "missing" }, "writingPupilHelp"), true);
  assert.equal(await isSpaceAiDisabled(db, { schoolId: "school" }, "lessonFeedback"), true);
  assert.equal(await isSpaceAiDisabled(db, { schoolId: "other/school" }, "writingPupilHelp"), true);
  assert.equal(await isSpaceAiDisabled(db, undefined, "writingPupilHelp"), true);
});

test("partial stored school policy does not enable unspecified AI features", async () => {
  const db = database({ school: { aiPolicy: { lessonFeedbackDisabled: false, version: 1 } } });
  assert.deepEqual(readSchoolAiPolicy({ aiPolicy: { lessonFeedbackDisabled: false, version: 1 } }), {
    lessonFeedbackDisabled: true, writingDisabled: true, version: 1,
  });
  assert.equal(await isSpaceAiDisabled(db, { schoolId: "school" }, "writingPupilHelp"), true);
  assert.equal(await isSpaceAiDisabled(db, { schoolId: "school" }, "lessonFeedback"), true);
  assert.deepEqual(readSchoolAiPolicy({ aiPolicy: {
    lessonFeedbackDisabled: false, writingDisabled: false, version: "1",
  } }), { lessonFeedbackDisabled: true, writingDisabled: true, version: 0 });
});

test("turning off pupil help preserves teacher feedback and applies to assigned podcasts", async () => {
  const policy = updateSchoolAiPolicy(readSchoolAiPolicy({}), { pupilHelpDisabled: true });
  const db = database({ school: { aiPolicy: policy }, other: {} });
  const space = { schoolId: "school" };
  assert.deepEqual(schoolAiSelection(policy), { pupilHelpDisabled: true, teacherFeedbackDisabled: false });
  assert.equal(await isSpaceAiDisabled(db, space, "pupilHelp"), true);
  assert.equal(await isSpaceAiDisabled(db, space, "writingPupilHelp"), true);
  assert.equal(await isSpaceAiDisabled(db, space, "writingFeedback"), false);
  assert.equal(await isSpaceAiDisabled(db, space, "lessonFeedback"), false);
  assert.equal(await isSpaceAiDisabled(db, { schoolId: "other" }, "pupilHelp"), false);
  assert.equal(await isSpaceAiDisabled(db, { writingAiDisabled: true }, "pupilHelp"), false);
  assert.equal(policy.writingDisabled, true);
});

test("turning off teacher feedback preserves pupil tools and the source of a room restriction", async () => {
  const policy = updateSchoolAiPolicy(readSchoolAiPolicy({}), { teacherFeedbackDisabled: true });
  const db = database({ school: { aiPolicy: policy } });
  const effective = await readEffectiveSpaceAiRestrictions(db, { schoolId: "school", writingAiDisabled: true });
  assert.equal(effective.school.pupilHelpDisabled, false);
  assert.equal(effective.school.lessonFeedbackDisabled, true);
  assert.equal(effective.school.writingFeedbackDisabled, true);
  assert.equal(effective.school.writingPupilHelpDisabled, false);
  assert.equal(effective.writingPupilHelpDisabled, true);
  assert.equal(await isSpaceAiDisabled(db, { schoolId: "school" }, "writingPupilHelp"), false);
});

test("saving the pupil choice preserves mixed legacy teacher restrictions", () => {
  const legacy = readSchoolAiPolicy({ aiPolicy: { lessonFeedbackDisabled: false, writingDisabled: true, version: 2 } });
  assert.deepEqual(schoolAiSelection(legacy), { pupilHelpDisabled: true, teacherFeedbackDisabled: null });
  const policy = updateSchoolAiPolicy(legacy, { pupilHelpDisabled: false });
  assert.deepEqual(schoolAiSelection(readSchoolAiPolicy({ aiPolicy: policy })), {
    pupilHelpDisabled: false, teacherFeedbackDisabled: null,
  });
  assert.equal(policy.version, 3);
});
