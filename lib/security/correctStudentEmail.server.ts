import "server-only";

import { createHash, randomUUID } from "node:crypto";
import type { Auth, DecodedIdToken, UserRecord } from "firebase-admin/auth";
import { FieldValue, type DocumentData, type Firestore } from "firebase-admin/firestore";
import { isSuperAdmin } from "@/lib/adminAccess";
import { assertActiveProfile, isGloballyEnabled } from "./accountAccess.server";

export type StudentEmailCorrection = {
  currentEmail: string;
  newEmail: string;
  reason: string;
};

export class StudentEmailCorrectionError extends Error {
  constructor(readonly code: string, readonly status: number) {
    super(code);
  }
}

function correctionError(code: string, status = 409): never {
  throw new StudentEmailCorrectionError(code, status);
}

function emailKey(value: string | undefined) {
  return value?.trim().toLowerCase();
}

function eligibleProfile(data: DocumentData | undefined) {
  return data?.role === "student" && isGloballyEnabled(data)
    && !data.adminLevel && data.admin !== true && data.isAdmin !== true
    && data.roles?.admin !== true && data.roles?.teacher !== true && data.roles?.parent !== true
    && data.schoolRole !== "school_teacher" && data.schoolRole !== "school_admin";
}

function eligibleAccount(account: UserRecord) {
  return !account.disabled && Boolean(account.email)
    && account.providerData.length === 1 && account.providerData[0].providerId === "password";
}

function authorizeAdmin(profile: DocumentData | undefined, actor: DecodedIdToken, uid: string) {
  assertActiveProfile(profile, actor);
  if (!isSuperAdmin(profile) || uid === actor.uid || actor.firebase?.sign_in_provider === "anonymous") {
    correctionError("forbidden", 403);
  }
  const age = Math.floor(Date.now() / 1000) - actor.auth_time;
  if (!Number.isFinite(age) || age < 0 || age > 600) correctionError("reauthentication_required", 401);
}

function errorCode(error: unknown) {
  return error && typeof error === "object" && "code" in error ? error.code : null;
}

export async function correctStudentEmail(
  auth: Pick<Auth, "getUser" | "updateUser" | "revokeRefreshTokens">,
  db: Firestore,
  actor: DecodedIdToken,
  uid: string,
  input: StudentEmailCorrection,
) {
  const actorRef = db.collection("users").doc(actor.uid);
  authorizeAdmin((await actorRef.get()).data(), actor, uid);
  const userRef = db.collection("users").doc(uid);
  const operationRef = db.collection("adminStudentEmailCorrections").doc(uid);
  const auditCollection = db.collection("adminAuditEvents");
  const requestId = createHash("sha256").update(JSON.stringify([input.currentEmail, input.newEmail])).digest("hex");
  const attempt = randomUUID();
  const leaseUntil = Date.now() + 60_000;
  const account = await auth.getUser(uid).catch((error: unknown) => {
    if (errorCode(error) === "auth/user-not-found") correctionError("user_not_found", 404);
    throw error;
  });
  if (!eligibleAccount(account)) correctionError("account_not_eligible", 409);
  const actualEmail = emailKey(account.email);

  const operation = await db.runTransaction(async tx => {
    const [admin, profile, pending] = await tx.getAll(actorRef, userRef, operationRef);
    authorizeAdmin(admin.data(), actor, uid);
    if (!profile.exists) correctionError("user_not_found", 404);
    if (!eligibleProfile(profile.data())) correctionError("account_not_eligible", 409);

    const current = pending.data();
    const sameRequest = current?.requestId === requestId;
    if (sameRequest && current?.status === "completed" && actualEmail === input.newEmail) {
      return null;
    }
    if (current?.status === "pending" && current.leaseUntil > Date.now()) correctionError("correction_in_progress");
    if (actualEmail !== input.currentEmail && !(sameRequest && current?.status === "pending" && actualEmail === input.newEmail)) {
      correctionError("account_changed");
    }

    const auditRef = sameRequest && current?.status === "pending" && typeof current.auditId === "string"
      ? auditCollection.doc(current.auditId) : auditCollection.doc();
    if (auditRef.id !== current?.auditId) {
      tx.create(auditRef, {
        event: "correct_student_email",
        actorUid: actor.uid,
        targetUid: uid,
        reason: input.reason,
        status: "pending",
        createdAt: FieldValue.serverTimestamp(),
      });
      if (current?.status === "pending" && typeof current.auditId === "string") {
        tx.update(auditCollection.doc(current.auditId), { status: "superseded", completedAt: FieldValue.serverTimestamp() });
      }
    }

    tx.set(operationRef, { requestId, attempt, leaseUntil, status: "pending", auditId: auditRef.id });
    return auditRef;
  });
  if (!operation) return { ok: true, email: account.email, emailVerified: account.emailVerified };

  try {
    const fresh = await auth.getUser(uid);
    if (!eligibleAccount(fresh)) correctionError("account_not_eligible");
    const freshEmail = emailKey(fresh.email);
    if (freshEmail === input.currentEmail) {
      await auth.updateUser(uid, { email: input.newEmail, emailVerified: false });
    } else if (freshEmail !== input.newEmail || actualEmail !== input.newEmail) {
      correctionError("account_changed");
    }
  } catch (error) {
    const rejected = errorCode(error) === "auth/email-already-exists"
      ? new StudentEmailCorrectionError("address_in_use", 409)
      : errorCode(error) === "auth/invalid-email"
        ? new StudentEmailCorrectionError("invalid_request", 400)
        : error;
    if (rejected instanceof StudentEmailCorrectionError) {
      await db.runTransaction(async tx => {
        const state = await tx.get(operationRef);
        if (state.get("attempt") !== attempt) return;
        tx.update(operationRef, { status: "failed" });
        tx.update(operation, { status: "failed", error: rejected.code, completedAt: FieldValue.serverTimestamp() });
      });
    }
    throw rejected;
  }

  // Firebase revokes refresh tokens on an email change. Mirror the cutoff for cached client tokens too.
  await auth.revokeRefreshTokens(uid);
  const updated = await auth.getUser(uid);
  const cutoff = Math.floor(Date.parse(updated.tokensValidAfterTime ?? "") / 1000);
  if (emailKey(updated.email) !== input.newEmail) correctionError("account_changed");
  if (!Number.isFinite(cutoff)) correctionError("correction_unavailable", 503);

  await db.runTransaction(async tx => {
    const [state, profile] = await tx.getAll(operationRef, userRef);
    if (state.get("attempt") !== attempt || !profile.exists) correctionError("account_changed");
    const priorCutoff = profile.get("authRevokedBefore");
    tx.update(userRef, {
      email: updated.email,
      emailVerified: updated.emailVerified,
      emailVerifiedAt: updated.emailVerified ? FieldValue.serverTimestamp() : FieldValue.delete(),
      authRevokedBefore: Math.max(typeof priorCutoff === "number" ? priorCutoff : 0, cutoff),
      updatedAt: FieldValue.serverTimestamp(),
    });
    tx.update(operation, { status: "completed", completedByUid: actor.uid, completedAt: FieldValue.serverTimestamp() });
    tx.update(operationRef, { status: "completed" });
  });
  return { ok: true, email: updated.email, emailVerified: updated.emailVerified };
}
