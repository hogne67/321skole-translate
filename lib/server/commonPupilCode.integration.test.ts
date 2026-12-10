import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import type { DecodedIdToken } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { findCommonPupilCode, registerExistingCommonPupilCode, reserveCommonPupilCode } from "./commonPupilCode";
import { joinWithCommonPupilCode } from "./joinWithCommonPupilCode";
import { createSchoolPupilCode, schoolPupilCodeHash } from "./schoolSpacePupilCode";

test("common codes reserve globally, block duplicate scoped credentials, and reject stale lookups", {
  skip: !process.env.FIRESTORE_EMULATOR_HOST,
}, async () => {
  const previousKey = process.env.COMMON_PUPIL_CODE_LOOKUP_KEY;
  const previousFlag = process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED;
  process.env.COMMON_PUPIL_CODE_LOOKUP_KEY = Buffer.alloc(32, 42).toString("base64");
  process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED = "true";

  const app = initializeApp({ projectId: "demo-spaces-common-pupil-code" }, `common-code-test-${randomUUID()}`);
  const db = getFirestore(app);
  try {
    const schoolA = `school-${randomUUID()}`;
    const schoolB = `school-${randomUUID()}`;
    async function seedScopedSchoolCode(scopeId: string, code: string) {
      const pupilId = randomUUID();
      const scopedHash = schoolPupilCodeHash(scopeId, code);
      const pupil = db.doc(`schools/${scopeId}/spacePupils/${pupilId}`);
      await Promise.all([
        pupil.set({ codeHash: scopedHash }),
        db.doc(`schools/${scopeId}/spacePupilCodes/${scopedHash}`).set({ pupilId }),
      ]);
      return { pupil, pupilId, binding: { kind: "school" as const, scopeId, scopedHash } };
    }

    const legacy = createSchoolPupilCode();
    const legacyA = await seedScopedSchoolCode(schoolA, legacy);
    const legacyB = await seedScopedSchoolCode(schoolB, legacy);
    assert.equal(await db.runTransaction(tx => registerExistingCommonPupilCode(db, tx, legacy, legacyA.binding, legacyA.pupilId)), false);
    assert.equal(await db.runTransaction(tx => registerExistingCommonPupilCode(db, tx, legacy, legacyB.binding, legacyB.pupilId)), false);
    assert.equal(await db.runTransaction(tx => findCommonPupilCode(db, tx, legacy)), null);

    const duplicate = "X" + createSchoolPupilCode();
    const a = await seedScopedSchoolCode(schoolA, duplicate);
    const b = await seedScopedSchoolCode(schoolB, duplicate);
    assert.equal(await db.runTransaction(tx => registerExistingCommonPupilCode(db, tx, duplicate, a.binding, a.pupilId)), true);
    assert.deepEqual(await db.runTransaction(tx => findCommonPupilCode(db, tx, duplicate)), { kind: "school", scopeId: schoolA });
    assert.equal(await db.runTransaction(tx => reserveCommonPupilCode(db, tx, duplicate)), null);
    assert.equal(await db.runTransaction(tx => registerExistingCommonPupilCode(db, tx, duplicate, b.binding, b.pupilId)), false);
    assert.equal(await db.runTransaction(tx => findCommonPupilCode(db, tx, duplicate)), null);
    assert.equal(await db.runTransaction(tx => registerExistingCommonPupilCode(db, tx, duplicate, a.binding, a.pupilId)), false);

    const previousCode = "X" + createSchoolPupilCode();
    const old = await seedScopedSchoolCode(schoolA, previousCode);
    assert.equal(await db.runTransaction(tx => registerExistingCommonPupilCode(db, tx, previousCode, old.binding, old.pupilId)), true);
    await old.pupil.update({ codeHash: schoolPupilCodeHash(schoolA, createSchoolPupilCode()) });
    assert.equal(await db.runTransaction(tx => findCommonPupilCode(db, tx, previousCode)), null);

    const pupil = { uid: randomUUID(), firebase: { sign_in_provider: "anonymous" } } as DecodedIdToken;
    const body = { studentCode: "X" + createSchoolPupilCode(), submit: true };
    for (let attempt = 0; attempt < 8; attempt++) {
      assert.deepEqual(await joinWithCommonPupilCode(db, pupil, new Headers(), body), {
        status: 403, body: { error: "invalid_student_code" },
      });
    }
    assert.deepEqual(await joinWithCommonPupilCode(db, pupil, new Headers(), body), {
      status: 429, body: { error: "student_code_attempts" },
    });
  } finally {
    if (previousKey === undefined) delete process.env.COMMON_PUPIL_CODE_LOOKUP_KEY;
    else process.env.COMMON_PUPIL_CODE_LOOKUP_KEY = previousKey;
    if (previousFlag === undefined) delete process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED;
    else process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED = previousFlag;
    await deleteApp(app);
  }
});
