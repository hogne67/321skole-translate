import "server-only";

import { createHmac } from "node:crypto";
import type { DocumentReference, Firestore, Transaction } from "firebase-admin/firestore";
const commonCodePattern = /^X[A-HJ-NP-Z2-9]{12}$/;
const documentIdPattern = /^[A-Za-z0-9_-]{1,128}$/;

type CodeScope = { kind: "school" | "private"; scopeId: string };
type CodeBinding = CodeScope & { scopedHash: string };
type CodeReservation = { ref: DocumentReference | null };

export function hasCommonPupilCodeFormat(code: string): boolean {
  return code.length === 13 && commonCodePattern.test(code);
}

function isDocumentId(value: unknown): value is string {
  return typeof value === "string" && documentIdPattern.test(value);
}

function configuredKey(): Buffer | null {
  const configured = process.env.COMMON_PUPIL_CODE_LOOKUP_KEY?.trim() ?? "";
  const key = Buffer.from(configured, "base64");
  return key.length === 32 && key.toString("base64") === configured ? key : null;
}

export function commonPupilCodeConfigured(): boolean {
  return configuredKey() !== null;
}

function digest(key: Buffer, fields: string[]): string {
  return createHmac("sha256", key).update(JSON.stringify(fields)).digest("hex");
}

export function commonPupilCodeAttemptKey(kind: "session" | "network", value: string): string {
  const key = configuredKey();
  if (!key) throw new Error("common_pupil_code_unavailable");
  return digest(key, ["common-pupil-code-attempt", kind, value]);
}

function codeRef(db: Firestore, code: string): DocumentReference | null {
  const key = configuredKey();
  if (!key || !hasCommonPupilCodeFormat(code)) return null;
  return db.collection("spaceCommonPupilCodes").doc(digest(key, ["common-pupil-code", code]));
}

export async function reserveCommonPupilCode(
  db: Firestore, tx: Transaction, code: string,
): Promise<CodeReservation | null> {
  const ref = codeRef(db, code);
  if (ref && (await tx.get(ref)).exists) return null;
  return { ref };
}

function commonCodeEntryEnabled(): boolean {
  return process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED === "true";
}

export function pupilCodeForIssue(scopedCode: string): string {
  return commonCodeEntryEnabled() && commonPupilCodeConfigured() ? `X${scopedCode}` : scopedCode;
}

export function registerNewCommonPupilCode(
  tx: Transaction, { ref }: CodeReservation, { kind, scopeId, scopedHash }: CodeBinding,
): boolean {
  if (!ref) return false;
  tx.create(ref, { kind, scopeId, scopedHash });
  return commonCodeEntryEnabled();
}

async function scopedCodeIsCurrent(
  db: Firestore, tx: Transaction, { kind, scopeId, scopedHash }: CodeBinding, expectedPupilId?: string,
): Promise<boolean> {
  const school = kind === "school";
  const scope = db.doc(school ? `schools/${scopeId}` : `privatePupilTeachers/${scopeId}`);
  const code = await tx.get(scope.collection(school ? "spacePupilCodes" : "codes").doc(scopedHash));
  const pupilId: unknown = code.get("pupilId");
  if (!isDocumentId(pupilId) || code.get("retired") === true || (expectedPupilId !== undefined && pupilId !== expectedPupilId)) return false;
  const pupil = await tx.get(scope.collection(school ? "spacePupils" : "pupils").doc(pupilId));
  return pupil.get(school ? "codeHash" : "hash") === scopedHash;
}

export async function registerExistingCommonPupilCode(
  db: Firestore, tx: Transaction, code: string, binding: CodeBinding, expectedPupilId: string,
): Promise<boolean> {
  const ref = codeRef(db, code);
  if (!ref || !(await scopedCodeIsCurrent(db, tx, binding, expectedPupilId))) return false;
  const current = await tx.get(ref);
  if (!current.exists) return registerNewCommonPupilCode(tx, { ref }, binding);
  if (current.get("conflict") === true) return false;
  const sameBinding = current.get("kind") === binding.kind && current.get("scopeId") === binding.scopeId
    && current.get("scopedHash") === binding.scopedHash;
  if (sameBinding) return commonCodeEntryEnabled();
  // Keep the directory blocked when it records different scoped bindings for the same code.
  tx.set(ref, { conflict: true });
  return false;
}

export async function findCommonPupilCode(db: Firestore, tx: Transaction, code: string): Promise<CodeScope | null> {
  const ref = codeRef(db, code);
  if (!ref) return null;
  const row = (await tx.get(ref)).data();
  if (!row || row.conflict === true || (row.kind !== "school" && row.kind !== "private")) return null;
  const { kind, scopedHash } = row;
  const scopeId: unknown = row.scopeId;
  if (!isDocumentId(scopeId) || typeof scopedHash !== "string" || !/^[a-f0-9]{64}$/.test(scopedHash)) return null;

  // Scoped code records invalidate old lookups even when the common key was absent during rotation.
  const current = await scopedCodeIsCurrent(db, tx, { kind, scopeId, scopedHash });
  return current ? { kind, scopeId } : null;
}
