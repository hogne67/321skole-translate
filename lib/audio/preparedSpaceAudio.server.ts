import "server-only";

import type { DecodedIdToken } from "firebase-admin/auth";
import type { DocumentSnapshot, Transaction } from "firebase-admin/firestore";
import { getAdmin } from "@/lib/firebaseAdmin";
import { assertActiveProfile } from "@/lib/security/accountAccess.server";
import { getSpaceAccess } from "@/lib/security/spaceAccess.server";
import { isSpaceOpenForSharing, isParentSpaceKind } from "@/lib/spaceSharing";
import { validSpaceFileId } from "@/lib/spaceFiles";
import { isPreparedSpaceAudioPart, preparedQuestionPart, preparedSpaceAudioText } from "./preparedSpaceAudio";
import { readyLibraryAudioPilot } from "./libraryAudioPilot.server";
import { libraryPernillePlaybackEnabled } from "./libraryPernilleProduction.server";
import { libraryPernilleSpokenOriginal } from "./libraryPernilleQueue.server";
import { isPrivatePreparedAudio, preparedAudioDigest, readPrivatePreparedAudio, type PrivatePreparedAudio } from "./privatePreparedAudio.server";

export class PreparedSpaceAudioError extends Error {
  constructor(readonly status: number) { super("Prepared audio unavailable"); }
}

type Scope = { spaceId: string; assignmentId: string };

export function preparedSpaceAudioObject(scope: Scope, part: string) {
  return `private-spaces-prepared-audio/${scope.spaceId}/${scope.assignmentId}/${part}`;
}

function timestampId(time: NonNullable<DocumentSnapshot["createTime"]>) {
  return time.seconds + ":" + time.nanoseconds;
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

async function currentAssignment(tx: Transaction, scope: Scope, actor: DecodedIdToken, libraryOnly: boolean) {
  const { db } = getAdmin();
  const access = await getSpaceAccess(db, scope.spaceId, actor.uid, tx, actor);
  const space = access.space;
  assertActiveProfile(access.profile, actor);
  const pupil = access.active && access.canRead && access.profile?.role === "student" && access.member?.role === "student"
    && access.member.uid === actor.uid && access.member.spaceId === scope.spaceId;
  const teacherPreview = libraryOnly && access.profile?.role === "teacher" && access.canTeach;
  if (!space || !(pupil || teacherPreview) || !isSpaceOpenForSharing(space) || isParentSpaceKind(space.kind)) {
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
type ReadyPart = PrivatePreparedAudio & { textDigest: string };

function readyPart(attachment: DocumentSnapshot, state: Assignment): ReadyPart | null {
  const data = attachment.data();
  if (!data || data.status !== "ready" || data.schoolId !== state.schoolId
    || data.roomVersion !== state.roomVersion || data.assignmentVersion !== state.assignmentVersion
    || typeof state.lesson.language !== "string" || data.language !== state.lesson.language
    || !isPreparedSpaceAudioPart(attachment.id)) return null;
  const text = partText(state.lesson, attachment.id);
  if (!text || data.textDigest !== preparedAudioDigest(text) || !isPrivatePreparedAudio(data)) return null;
  return {
    generation: data.generation, contentType: data.contentType, size: data.size,
    digest: data.digest, textDigest: data.textDigest,
  };
}

async function libraryOriginal(tx: Transaction, lesson: Assignment["lesson"]) {
  const text = process.env.LOCAL_LIBRARY_PERNILLE_QUEUE === "true" || libraryPernillePlaybackEnabled()
    ? libraryPernilleSpokenOriginal(lesson) : partText(lesson, "original");
  return text && lesson.sourceType === "library" && validSpaceFileId(lesson.sourceId)
    ? readyLibraryAudioPilot(tx, lesson.sourceId, preparedAudioDigest(text))
    : null;
}

export async function listPreparedSpaceAudio(scope: Scope, actor: DecodedIdToken, libraryOnly = false) {
  return getAdmin().db.runTransaction(async tx => {
    const state = await currentAssignment(tx, scope, actor, libraryOnly);
    if (libraryOnly) return await libraryOriginal(tx, state.lesson) ? ["original"] : [];
    const { docs } = await tx.get(state.assignment.ref.collection("preparedAudio").limit(64));
    const parts = docs.filter(doc => readyPart(doc, state)).map(doc => doc.id);
    if (!parts.includes("original") && await libraryOriginal(tx, state.lesson)) parts.unshift("original");
    return parts;
  }, { readOnly: true });
}

function readingState(scope: Scope, actor: DecodedIdToken, part: string, libraryOnly: boolean) {
  return getAdmin().db.runTransaction(async tx => {
    const state = await currentAssignment(tx, scope, actor, libraryOnly);
    const library = part === "original" ? await libraryOriginal(tx, state.lesson) : null;
    if (library) {
      return { ...library, roomVersion: state.roomVersion, assignmentVersion: state.assignmentVersion, schoolId: state.schoolId };
    }
    if (libraryOnly) throw new PreparedSpaceAudioError(404);
    const attachment = await tx.get(state.assignment.ref.collection("preparedAudio").doc(part));
    const file = readyPart(attachment, state);
    if (!file || !attachment.updateTime) throw new PreparedSpaceAudioError(404);
    return {
      ...file, path: preparedSpaceAudioObject(scope, part), roomVersion: state.roomVersion, assignmentVersion: state.assignmentVersion,
      schoolId: state.schoolId, attachmentVersion: timestampId(attachment.updateTime),
    };
  }, { readOnly: true });
}

export async function readPreparedSpaceAudio(
  scope: Scope, actor: DecodedIdToken, part: string, expectedText: string, checkSession: () => Promise<DecodedIdToken>,
  libraryOnly = false,
) {
  const first = await readingState(scope, actor, part, libraryOnly);
  if (first.textDigest !== expectedText) throw new PreparedSpaceAudioError(409);

  const bytes = await readPrivatePreparedAudio(first.path, first).catch(() => { throw new PreparedSpaceAudioError(503); });

  const refreshed = await checkSession();
  if (refreshed.uid !== actor.uid) throw new PreparedSpaceAudioError(403);
  const latest = await readingState(scope, refreshed, part, libraryOnly);
  if (latest.roomVersion !== first.roomVersion || latest.assignmentVersion !== first.assignmentVersion
    || latest.schoolId !== first.schoolId || latest.attachmentVersion !== first.attachmentVersion
    || latest.path !== first.path || latest.generation !== first.generation
    || latest.textDigest !== first.textDigest) throw new PreparedSpaceAudioError(409);
  return { bytes, contentType: first.contentType };
}
