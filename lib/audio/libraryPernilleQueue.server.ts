import "server-only";

import { FieldValue, type DocumentSnapshot, type Transaction } from "firebase-admin/firestore";
import { showsReadingPracticeWordDivisions } from "@/lib/a1start/readingPractice";
import { getReadingPracticeStage, readingPracticeSpokenText } from "@/lib/a1start/readingPracticeText";
import { getAdmin } from "@/lib/firebaseAdmin";
import { validSpaceFileId } from "@/lib/spaceFiles";
import { preparedSpaceAudioText } from "./preparedSpaceAudio";
import { isPrivatePreparedAudio, preparedAudioDigest } from "./privatePreparedAudio.server";

export const libraryPernillePolicy = "321school-editorial-originals-v1";
export const libraryPernilleRendition = {
  provider: "azure-speech",
  region: "norwayeast",
  voice: "nb-NO-PernilleNeural",
  output: "audio-24khz-96kbitrate-mono-mp3",
  manuscriptVersion: 1,
} as const;
const contactPattern = /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|\b\d{6}[ -]?\d{5}\b|\b(?:\+47\s*)?(?:\d{3}\s?\d{2}\s?\d{3}|\d{8})\b/i;

function queuePriority(level: unknown) {
  const normalized = typeof level === "string" ? level.trim().toUpperCase().replace(/[ _-]+/g, "") : "";
  const priority = ["A1START", "A1", "A2"].indexOf(normalized);
  return priority < 0 ? 3 : priority;
}

export function libraryPernilleSpokenOriginal(lesson: Record<string, unknown>) {
  const input = lesson.sourceText ?? lesson.text;
  if (typeof input !== "string") return null;
  const stage = getReadingPracticeStage(lesson.textType, lesson.language);
  const spoken = showsReadingPracticeWordDivisions(stage) ? readingPracticeSpokenText(input) : input;
  return preparedSpaceAudioText(spoken);
}

function editorialOriginal(publicationId: string, publication: Record<string, unknown>) {
  const { ownerId, lessonId, signedBy } = publication;
  if (publication.isActive !== true || publication.status !== "published" || publication.visibility !== "public"
    || publication.showInLibrary !== true || publication.archived === true || publication.deletedAt
    || !validSpaceFileId(publicationId) || !validSpaceFileId(lessonId) || !validSpaceFileId(ownerId)
    || !signedBy || typeof signedBy !== "object" || !("uid" in signedBy) || signedBy.uid !== ownerId
    || !["nb", "no", "nb-NO"].some(language => language === publication.language)
    || publication.lessonType || publication.taskType || publication.contentType || publication.isTranslation === true
    || publication.translationOf || publication.sourceLibraryId || publication.sourcePublishedId
    || publication.sourceLibraryLessonId) return;

  const text = libraryPernilleSpokenOriginal(publication);
  if (!text) return;
  const characterCount = Array.from(text).length;
  if (!characterCount || characterCount > 8000 || contactPattern.test(text)) return;

  const manuscriptDigest = preparedAudioDigest(text);
  const renditionId = preparedAudioDigest(JSON.stringify([libraryPernillePolicy, manuscriptDigest, libraryPernilleRendition]));
  return { ownerId, text, manuscriptDigest, renditionId, characterCount };
}

function licensedPublisher(snapshot: DocumentSnapshot) {
  return snapshot.get("policy") === libraryPernillePolicy && snapshot.get("state") === "approved";
}

export function localLibraryPernilleObject(id: string) {
  return `private-library-pernille-pilot/${id}.mp3`;
}

export async function resolveLocalLibraryPernilleSource(tx: Transaction, link: DocumentSnapshot) {
  const { db } = getAdmin();
  const { publicationId, ownerId, renditionId, manuscriptDigest } = link.data() ?? {};
  if (!validSpaceFileId(publicationId) || publicationId !== link.id || !validSpaceFileId(ownerId)
    || link.get("policy") !== libraryPernillePolicy) return null;
  const [published, publisher] = await tx.getAll(
    db.doc(`published_lessons/${publicationId}`), db.doc(`libraryPernillePilotPublishers/${ownerId}`),
  );
  const document = published.data();
  if (!document || !licensedPublisher(publisher)) return null;
  const source = editorialOriginal(publicationId, document);
  if (!source || source.ownerId !== ownerId || source.renditionId !== renditionId || source.manuscriptDigest !== manuscriptDigest) return null;
  return source;
}

export async function readyLocalLibraryPernille(tx: Transaction, publicationId: string, textDigest: string) {
  const { db } = getAdmin();
  const link = await tx.get(db.doc(`libraryPernillePilotPublications/${publicationId}`));
  const source = await resolveLocalLibraryPernilleSource(tx, link);
  if (!source || source.manuscriptDigest !== textDigest) return null;
  const snapshot = await tx.get(db.doc(`libraryPernillePilotJobs/${source.renditionId}`));
  const audio = snapshot.data();
  if (!audio || audio.state !== "ready" || audio.manuscriptDigest !== textDigest || audio.contentType !== "audio/mpeg"
    || !isPrivatePreparedAudio(audio) || !snapshot.updateTime) return null;
  return {
    generation: audio.generation, contentType: audio.contentType, size: audio.size, digest: audio.digest,
    textDigest, path: localLibraryPernilleObject(snapshot.id),
    attachmentVersion: snapshot.updateTime.seconds + ":" + snapshot.updateTime.nanoseconds,
  };
}

// Called only by the isolated local publication pilot, before its transaction writes.
export async function stageLocalLibraryPernilleQueue(
  tx: Transaction, publicationId: string, publication: Record<string, unknown>,
) {
  const source = editorialOriginal(publicationId, publication);
  if (!source) return;
  const { ownerId, manuscriptDigest, renditionId, characterCount } = source;
  const db = getAdmin().db;
  const jobRef = db.collection("libraryPernillePilotJobs").doc(renditionId);
  const linkRef = db.collection("libraryPernillePilotPublications").doc(publicationId);
  const publisherRef = db.collection("libraryPernillePilotPublishers").doc(ownerId);
  const [publisher, job, link] = await tx.getAll(publisherRef, jobRef, linkRef);
  if (!licensedPublisher(publisher)) return;

  const priority = queuePriority(publication.level);
  if (!job.exists) {
    tx.create(jobRef, {
      policy: libraryPernillePolicy, ...libraryPernilleRendition, manuscriptDigest, characterCount, priority,
      state: "queued", createdAt: FieldValue.serverTimestamp(),
    });
  } else if (job.get("state") === "queued" && Number(job.get("priority")) > priority) {
    tx.update(jobRef, { priority });
  }
  if (link.get("renditionId") !== renditionId) {
    tx.set(linkRef, { policy: libraryPernillePolicy, publicationId, ownerId, renditionId, manuscriptDigest, linkedAt: FieldValue.serverTimestamp() });
  }
}
