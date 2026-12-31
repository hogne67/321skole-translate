import "server-only";

import { FieldValue, type Transaction } from "firebase-admin/firestore";
import { showsReadingPracticeWordDivisions } from "@/lib/a1start/readingPractice";
import { getReadingPracticeStage, readingPracticeSpokenText } from "@/lib/a1start/readingPracticeText";
import { getAdmin } from "@/lib/firebaseAdmin";
import { validSpaceFileId } from "@/lib/spaceFiles";
import { preparedSpaceAudioText } from "./preparedSpaceAudio";
import { preparedAudioDigest } from "./privatePreparedAudio.server";

const policy = "321school-editorial-originals-v1";
const rendition = {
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

// Called only by the isolated local publication pilot, before its transaction writes.
export async function stageLocalLibraryPernilleQueue(
  tx: Transaction, publicationId: string, publication: Record<string, unknown>,
) {
  const { ownerId, lessonId, signedBy } = publication;
  if (!validSpaceFileId(publicationId) || !validSpaceFileId(lessonId) || !validSpaceFileId(ownerId)
    || !signedBy || typeof signedBy !== "object" || !("uid" in signedBy) || signedBy.uid !== ownerId
    || !["nb", "no", "nb-NO"].some(language => language === publication.language)
    || publication.lessonType || publication.taskType || publication.contentType || publication.isTranslation === true
    || publication.translationOf || publication.sourceLibraryId || publication.sourcePublishedId
    || publication.sourceLibraryLessonId) return;

  const input = publication.sourceText ?? publication.text;
  if (typeof input !== "string") return;
  const stage = getReadingPracticeStage(publication.textType, publication.language);
  const spoken = showsReadingPracticeWordDivisions(stage) ? readingPracticeSpokenText(input) : input;
  const text = preparedSpaceAudioText(spoken);
  const characterCount = Array.from(text).length;
  if (!characterCount || contactPattern.test(text)) return;

  const db = getAdmin().db;
  const manuscriptDigest = preparedAudioDigest(text);
  const renditionId = preparedAudioDigest(JSON.stringify([policy, manuscriptDigest, rendition]));
  const jobRef = db.collection("libraryPernillePilotJobs").doc(renditionId);
  const linkRef = db.collection("libraryPernillePilotPublications").doc(publicationId);
  const publisherRef = db.collection("libraryPernillePilotPublishers").doc(ownerId);
  const [publisher, job, link] = await tx.getAll(publisherRef, jobRef, linkRef);
  if (publisher.get("policy") !== policy || publisher.get("state") !== "approved") return;

  const priority = queuePriority(publication.level);
  if (!job.exists) {
    tx.create(jobRef, {
      policy, ...rendition, manuscriptDigest, characterCount, priority,
      state: "queued", createdAt: FieldValue.serverTimestamp(),
    });
  } else if (job.get("state") === "queued" && Number(job.get("priority")) > priority) {
    tx.update(jobRef, { priority });
  }
  if (link.get("renditionId") !== renditionId) {
    tx.set(linkRef, { policy, publicationId, ownerId, renditionId, manuscriptDigest, linkedAt: FieldValue.serverTimestamp() });
  }
}
