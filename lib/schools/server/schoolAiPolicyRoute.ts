import "server-only";

import type { DecodedIdToken } from "firebase-admin/auth";
import { FieldValue, type DocumentReference, type DocumentSnapshot, type Firestore } from "firebase-admin/firestore";
import { NextResponse } from "next/server";

import { getAdmin } from "@/lib/firebaseAdmin";
import { canAccessSchoolAdmin, isActiveSchoolAdminMember } from "@/lib/schools/access";
import type { SchoolMemberDoc } from "@/lib/schools/types";
import { accountErrorStatus, assertActiveProfile } from "@/lib/security/accountAccess.server";
import {
  readSchoolAiPolicy,
  schoolAiRestrictions,
  schoolAiSelection,
  updateSchoolAiPolicy,
} from "@/lib/security/schoolAiPolicy.server";

export type SchoolAiPolicyContext = { params: Promise<{ schoolId: string }> };
type Scope = "platform" | "school";
type ReadDocument = (ref: DocumentReference) => Promise<DocumentSnapshot>;

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

function errorResponse(error: string, status: number) {
  return json({ ok: false, error }, status);
}

function response(schoolId: string, policy: ReturnType<typeof readSchoolAiPolicy>, canEdit: boolean) {
  return json({
    ok: true,
    schoolId,
    policy: schoolAiSelection(policy),
    restrictions: schoolAiRestrictions(policy),
    version: policy.version,
    canEdit,
  });
}

async function authorize(
  db: Firestore, token: DecodedIdToken, schoolId: string, scope: Scope, read: ReadDocument,
) {
  const profile = (await read(db.collection("users").doc(token.uid))).data();
  assertActiveProfile(profile, token);

  if (scope === "platform") {
    const roles = profile?.roles && typeof profile.roles === "object" ? profile.roles as Record<string, unknown> : {};
    if ((profile?.role !== "admin" && roles.admin !== true) || profile?.adminLevel === "moderator") return null;
    return { canEdit: profile?.adminLevel === "superadmin" };
  }

  if (profile?.schoolId !== schoolId || !canAccessSchoolAdmin(profile)) return null;
  const member = (await read(db.collection("schools").doc(schoolId).collection("members").doc(token.uid)))
    .data() as SchoolMemberDoc | undefined;
  if (member?.uid !== token.uid || (member.schoolId !== undefined && member.schoolId !== schoolId)
    || !isActiveSchoolAdminMember(member)) return null;
  return { canEdit: true };
}

function parseChange(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const value = body as Record<string, unknown>;
  const { expectedVersion, pupilHelpDisabled, teacherFeedbackDisabled } = value;
  if (Object.keys(value).some(key => key !== "expectedVersion" && key !== "pupilHelpDisabled" && key !== "teacherFeedbackDisabled")
    || typeof expectedVersion !== "number" || !Number.isSafeInteger(expectedVersion) || expectedVersion < 0
    || (pupilHelpDisabled !== undefined && typeof pupilHelpDisabled !== "boolean")
    || (teacherFeedbackDisabled !== undefined && typeof teacherFeedbackDisabled !== "boolean")
    || (pupilHelpDisabled === undefined && teacherFeedbackDisabled === undefined)) return null;
  return {
    expectedVersion,
    patch: {
      ...(typeof pupilHelpDisabled === "boolean" ? { pupilHelpDisabled } : {}),
      ...(typeof teacherFeedbackDisabled === "boolean" ? { teacherFeedbackDisabled } : {}),
    },
  };
}

export async function handleSchoolAiPolicy(req: Request, context: SchoolAiPolicyContext, scope: Scope) {
  const bearer = req.headers.get("authorization");
  if (!bearer) return errorResponse("Unauthorized", 401);
  const token = bearer.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return errorResponse("Forbidden", 403);
  const write = req.method === "PATCH";

  try {
    const { auth, db } = getAdmin();
    const actor = await auth.verifyIdToken(token, true);
    if (!actor.uid || actor.firebase?.sign_in_provider === "anonymous") return errorResponse("Forbidden", 403);

    const schoolId = (await context.params).schoolId.trim();
    if (!schoolId || schoolId.includes("/")) return errorResponse("Invalid school", 400);
    const schoolRef = db.collection("schools").doc(schoolId);

    if (!write) {
      const permission = await authorize(db, actor, schoolId, scope, ref => ref.get());
      if (!permission) return errorResponse("Forbidden", 403);

      const school = await schoolRef.get();
      if (!school.exists) return errorResponse("School not found", 404);
      return response(schoolId, readSchoolAiPolicy(school.data()), permission.canEdit);
    }

    const input = parseChange(await req.json().catch(() => null));
    return await db.runTransaction(async tx => {
      const permission = await authorize(db, actor, schoolId, scope, ref => tx.get(ref));
      if (!permission?.canEdit) return errorResponse("Forbidden", 403);
      if (!input) return errorResponse("Invalid policy", 400);

      const school = await tx.get(schoolRef);
      if (!school.exists) return errorResponse("School not found", 404);
      const before = readSchoolAiPolicy(school.data());
      if (before.version !== input.expectedVersion) return errorResponse("Policy changed; reload before saving", 409);

      const after = updateSchoolAiPolicy(before, input.patch);
      tx.update(schoolRef, { aiPolicy: after, updatedAt: FieldValue.serverTimestamp() });
      tx.create(db.collection("adminAuditEvents").doc(), {
        type: "school_ai_policy_updated", schoolId, actorUid: actor.uid,
        before, after, createdAt: FieldValue.serverTimestamp(),
      });
      return response(schoolId, after, permission.canEdit);
    });
  } catch (error) {
    const message = write ? "Could not update school AI policy" : "Could not load school AI policy";
    return errorResponse(message, accountErrorStatus(error) ?? 500);
  }
}
