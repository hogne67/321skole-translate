import "server-only";

import type { Firestore } from "firebase-admin/firestore";

import { isLessonAiFeedbackDisabled } from "@/lib/security/lessonAiFeedbackPolicy";
import { isWritingAiDisabled } from "@/lib/security/writingAiPolicy";

export type SchoolAiPolicy = {
  lessonFeedbackDisabled: boolean;
  writingDisabled: boolean;
  pupilHelpDisabled?: boolean;
  writingFeedbackDisabled?: boolean;
  version: number;
};

export type SchoolAiPolicyPatch = { pupilHelpDisabled?: boolean; teacherFeedbackDisabled?: boolean };

type SchoolAiRestrictions = {
  pupilHelpDisabled: boolean;
  lessonFeedbackDisabled: boolean;
  writingPupilHelpDisabled: boolean;
  writingFeedbackDisabled: boolean;
};

export type EffectiveSpaceAiPolicy = SchoolAiRestrictions & {
  school: SchoolAiRestrictions;
  writingDisabled: boolean;
};

const restrictionFor = {
  pupilHelp: "pupilHelpDisabled",
  lessonFeedback: "lessonFeedbackDisabled",
  writingPupilHelp: "writingPupilHelpDisabled",
  writingFeedback: "writingFeedbackDisabled",
} as const;

type SchoolAiKind = keyof typeof restrictionFor;

export function readSchoolAiPolicy(school: Record<string, unknown> | undefined): SchoolAiPolicy {
  const raw = school?.aiPolicy;
  if (raw === undefined) return { lessonFeedbackDisabled: false, writingDisabled: false, version: 0 };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { lessonFeedbackDisabled: true, writingDisabled: true, version: 0 };
  }
  const policy = raw as Record<string, unknown>;
  const validVersion = Number.isSafeInteger(policy.version) && (policy.version as number) >= 0;
  const version = validVersion ? policy.version as number : 0;
  const { pupilHelpDisabled, writingFeedbackDisabled } = policy;
  // Unknown stored values restrict AI until an administrator resolves the policy.
  if (typeof policy.lessonFeedbackDisabled !== "boolean" || typeof policy.writingDisabled !== "boolean"
    || !validVersion || (pupilHelpDisabled !== undefined && typeof pupilHelpDisabled !== "boolean")
    || (writingFeedbackDisabled !== undefined && typeof writingFeedbackDisabled !== "boolean")) {
    return { lessonFeedbackDisabled: true, writingDisabled: true, version };
  }
  return {
    lessonFeedbackDisabled: policy.lessonFeedbackDisabled,
    writingDisabled: policy.writingDisabled,
    ...(pupilHelpDisabled === undefined ? {} : { pupilHelpDisabled }),
    ...(writingFeedbackDisabled === undefined ? {} : { writingFeedbackDisabled }),
    version,
  };
}

export function schoolAiRestrictions(policy: SchoolAiPolicy): SchoolAiRestrictions {
  const pupilHelpDisabled = policy.pupilHelpDisabled ?? policy.writingDisabled;
  return {
    pupilHelpDisabled,
    lessonFeedbackDisabled: policy.lessonFeedbackDisabled,
    writingPupilHelpDisabled: pupilHelpDisabled,
    writingFeedbackDisabled: policy.writingFeedbackDisabled ?? policy.writingDisabled,
  };
}

export function schoolAiSelection(policy: SchoolAiPolicy) {
  const { pupilHelpDisabled, lessonFeedbackDisabled, writingFeedbackDisabled } = schoolAiRestrictions(policy);
  return {
    pupilHelpDisabled,
    teacherFeedbackDisabled: lessonFeedbackDisabled === writingFeedbackDisabled ? lessonFeedbackDisabled : null,
  };
}

export function updateSchoolAiPolicy(policy: SchoolAiPolicy, patch: SchoolAiPolicyPatch): SchoolAiPolicy {
  const before = schoolAiRestrictions(policy);
  const pupilHelpDisabled = patch.pupilHelpDisabled ?? before.pupilHelpDisabled;
  const writingFeedbackDisabled = patch.teacherFeedbackDisabled ?? before.writingFeedbackDisabled;
  return {
    pupilHelpDisabled,
    lessonFeedbackDisabled: patch.teacherFeedbackDisabled ?? before.lessonFeedbackDisabled,
    writingFeedbackDisabled,
    // Older readers use a single writing flag. Preserve their most restrictive setting.
    writingDisabled: pupilHelpDisabled || writingFeedbackDisabled,
    version: policy.version + 1,
  };
}

async function readRestrictionsForSpace(db: Firestore, space: Record<string, unknown> | null | undefined) {
  const schoolId = space?.schoolId;
  if (space && (schoolId === undefined || schoolId === null)) {
    return schoolAiRestrictions(readSchoolAiPolicy(undefined));
  }
  if (typeof schoolId === "string" && schoolId.trim() && !schoolId.includes("/")) {
    const school = await db.collection("schools").doc(schoolId).get();
    if (school.exists) return schoolAiRestrictions(readSchoolAiPolicy(school.data()));
  }
  return schoolAiRestrictions({ lessonFeedbackDisabled: true, writingDisabled: true, version: 0 });
}

function roomAiDisabled(space: Record<string, unknown> | null | undefined, kind: SchoolAiKind) {
  if (kind === "pupilHelp") return false;
  return kind === "lessonFeedback" ? isLessonAiFeedbackDisabled(space) : isWritingAiDisabled(space);
}

export async function isSpaceAiDisabled(
  db: Firestore,
  space: Record<string, unknown> | null | undefined,
  kind: SchoolAiKind,
): Promise<boolean> {
  if (roomAiDisabled(space, kind)) return true;
  return (await readRestrictionsForSpace(db, space))[restrictionFor[kind]];
}

export async function readEffectiveSpaceAiRestrictions(
  db: Firestore,
  space: Record<string, unknown> | null | undefined,
): Promise<EffectiveSpaceAiPolicy> {
  const school = await readRestrictionsForSpace(db, space);
  const lessonFeedbackDisabled = school.lessonFeedbackDisabled || roomAiDisabled(space, "lessonFeedback");
  const writingPupilHelpDisabled = school.writingPupilHelpDisabled || roomAiDisabled(space, "writingPupilHelp");
  const writingFeedbackDisabled = school.writingFeedbackDisabled || roomAiDisabled(space, "writingFeedback");
  return {
    school,
    pupilHelpDisabled: school.pupilHelpDisabled,
    lessonFeedbackDisabled,
    writingPupilHelpDisabled,
    writingFeedbackDisabled,
    writingDisabled: writingPupilHelpDisabled || writingFeedbackDisabled,
  };
}
