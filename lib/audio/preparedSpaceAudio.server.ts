import "server-only";

import { createHash } from "node:crypto";
import type { DecodedIdToken } from "firebase-admin/auth";
import type { DocumentSnapshot, Transaction } from "firebase-admin/firestore";
import { getAdmin, getAdminApp } from "@/lib/firebaseAdmin";
import { assertActiveProfile } from "@/lib/security/accountAccess.server";
import { getSpaceAccess } from "@/lib/security/spaceAccess.server";
import { isSpaceOpenForSharing, isParentSpaceKind } from "@/lib/spaceSharing";
import { validSpaceFileId } from "@/lib/spaceFiles";
import {
  isPreparedSpaceAudioPart, maxPreparedSpaceAudioBytes, preparedQuestionPart,
  preparedSpaceAudioText, preparedSpaceAudioTypes,
} from "./preparedSpaceAudio";

export class PreparedSpaceAudioError extends Error {
  constructor(readonly status: number) { super("Prepared audio unavailable"); }
}

type Scope = { spaceId: string; assignmentId: string };
type AudioType = (typeof preparedSpaceAudioTypes)[number];

export function preparedSpaceAudioObject(scope: Scope, part: string) {
  return `private-spaces-prepared-audio/${scope.spaceId}/${scope.assignmentId}/${part}`;
}

function timestampId(time: NonNullable<DocumentSnapshot["createTime"]>) {
  return time.seconds + ":" + time.nanoseconds;
}

function sha256(input: string | Buffer) {
  return createHash("sha256").update(input).digest("hex");
}

function normalizeAssignmentText(value: unknown) {
  if (typeof value !== "string") return null;
  return preparedSpaceAudioText(value) || null;
}

function partText(lesson: Record<string, unknown>, part: string) {
  if (part === "original") return normalizeAssignmentText(lesson.sourceText ?? lesson.text);
  const tasks: unknown[] = Array.isArray(lesson.tasks) ? lesson.tasks : [];
  const matches = tasks.filter((item): item is { id: string; prompt: unknown } =>
    typeof item === "object" && item !== null && "id" in item && preparedQuestionPart(item.id) === part
  );
  return matches.length === 1 ? normalizeAssignmentText(matches[0].prompt) : null;
}

async function currentAssignment(tx: Transaction, scope: Scope, actor: DecodedIdToken) {
  const { db } = getAdmin();
  const access = await getSpaceAccess(db, scope.spaceId, actor.uid, tx, actor);
  const space = access.space;
  assertActiveProfile(access.profile, actor);
  if (!space || !access.active || !access.canRead || access.profile?.role !== "student" || access.member?.role !== "student"
    || access.member.uid !== actor.uid || access.member.spaceId !== scope.spaceId
    || !isSpaceOpenForSharing(space) || isParentSpaceKind(space.kind)) {
    throw new PreparedSpaceAudioError(403);
  }
  const schoolId = space.schoolId ?? null;
  if (schoolId !== null) {
    if (!validSpaceFileId(schoolId)) throw new PreparedSpaceAudioError(403);
    const school = await tx.get(db.doc(`schools/${schoolId}`));
    if (school.get("status") !== "active" || school.get("deletedAt")) throw new PreparedSpaceAudioError(403);
  }
  const [room, assignment] = await Promise.all([
    tx.get(db.doc(`spaces/${scope.spaceId}`)),
    tx.get(db.doc(`spaces/${scope.spaceId}/lessons/${scope.assignmentId}`)),
  ]);
  const lesson = assignment.data();
  if (!room.createTime || !lesson || !assignment.createTime || lesson.status !== "active"
    || lesson.deletedAt || lesson.archived === true || lesson.isActive === false
    || !["library", "myContent"].includes(lesson.sourceType)
    || lesson.lessonType || lesson.taskType || lesson.contentType) {
    throw new PreparedSpaceAudioError(404);
  }
  return {
    lesson, schoolId, assignment, roomVersion: timestampId(room.createTime),
    assignmentVersion: timestampId(assignment.createTime),
  };
}

type Assignment = Awaited<ReturnType<typeof currentAssignment>>;
type ReadyPart = { generation: string; contentType: AudioType; size: number; digest: string; textDigest: string };

function readyPart(attachment: DocumentSnapshot, state: Assignment): ReadyPart | null {
  const data = attachment.data();
  if (!data || data.status !== "ready" || data.schoolId !== state.schoolId
    || data.roomVersion !== state.roomVersion || data.assignmentVersion !== state.assignmentVersion
    || typeof state.lesson.language !== "string" || data.language !== state.lesson.language
    || !isPreparedSpaceAudioPart(attachment.id)) return null;
  const text = partText(state.lesson, attachment.id);
  if (!text || data.textDigest !== sha256(text)
    || typeof data.generation !== "string" || !/^[1-9]\d{0,19}$/.test(data.generation)
    || !preparedSpaceAudioTypes.includes(data.contentType)
    || !Number.isSafeInteger(data.size) || data.size <= 0 || data.size > maxPreparedSpaceAudioBytes
    || typeof data.digest !== "string" || !/^[a-f0-9]{64}$/.test(data.digest)) return null;
  return {
    generation: data.generation, contentType: data.contentType, size: data.size,
    digest: data.digest, textDigest: data.textDigest,
  };
}

export async function listPreparedSpaceAudio(scope: Scope, actor: DecodedIdToken) {
  return getAdmin().db.runTransaction(async tx => {
    const state = await currentAssignment(tx, scope, actor);
    const { docs } = await tx.get(state.assignment.ref.collection("preparedAudio").limit(64));
    return docs.filter(doc => readyPart(doc, state)).map(doc => doc.id);
  }, { readOnly: true });
}

function readingState(scope: Scope, actor: DecodedIdToken, part: string) {
  return getAdmin().db.runTransaction(async tx => {
    const state = await currentAssignment(tx, scope, actor);
    const attachment = await tx.get(state.assignment.ref.collection("preparedAudio").doc(part));
    const file = readyPart(attachment, state);
    if (!file || !attachment.updateTime) throw new PreparedSpaceAudioError(404);
    return {
      ...file, roomVersion: state.roomVersion, assignmentVersion: state.assignmentVersion,
      schoolId: state.schoolId, attachmentVersion: timestampId(attachment.updateTime),
    };
  }, { readOnly: true });
}

export async function readPreparedSpaceAudio(
  scope: Scope, actor: DecodedIdToken, part: string, expectedText: string, checkSession: () => Promise<DecodedIdToken>,
) {
  const first = await readingState(scope, actor, part);
  if (first.textDigest !== expectedText) throw new PreparedSpaceAudioError(409);

  const project = getAdminApp().options.projectId;
  const bucketName = process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (!project || !bucketName || ![`${project}.appspot.com`, `${project}.firebasestorage.app`].includes(bucketName)) {
    throw new PreparedSpaceAudioError(503);
  }
  const name = preparedSpaceAudioObject(scope, part);
  const object = getAdmin().storage.bucket(bucketName).file(name, { generation: first.generation });
  const [metadata] = await object.getMetadata();
  if (metadata.name !== name || metadata.bucket !== bucketName || metadata.generation !== first.generation
    || Number(metadata.size) !== first.size || metadata.contentType !== first.contentType
    || metadata.cacheControl !== "private,no-store" || metadata.contentEncoding
    || metadata.metadata?.firebaseStorageDownloadTokens
    || metadata.acl?.some(entry => ["allUsers", "allAuthenticatedUsers"].includes(entry.entity ?? ""))) {
    throw new PreparedSpaceAudioError(503);
  }
  const [bytes] = await object.download();
  if (bytes.length !== first.size || sha256(bytes) !== first.digest) throw new PreparedSpaceAudioError(503);

  const refreshed = await checkSession();
  if (refreshed.uid !== actor.uid) throw new PreparedSpaceAudioError(403);
  const latest = await readingState(scope, refreshed, part);
  if (latest.roomVersion !== first.roomVersion || latest.assignmentVersion !== first.assignmentVersion
    || latest.schoolId !== first.schoolId || latest.attachmentVersion !== first.attachmentVersion
    || latest.textDigest !== first.textDigest) throw new PreparedSpaceAudioError(409);
  return { bytes, contentType: first.contentType };
}
