import "server-only";

import type { DocumentSnapshot, Transaction } from "firebase-admin/firestore";
import { getAdmin, getAdminApp } from "@/lib/firebaseAdmin";
import { validSpaceFileId } from "@/lib/spaceFiles";
import { libraryAudioPilotProfile, libraryAudioPilotProject } from "./libraryAudioPilot";
import { readyLocalLibraryPernille, stageLocalLibraryPernilleQueue } from "./libraryPernilleQueue.server";
import { libraryPernillePlaybackEnabled, readyProductionLibraryPernille } from "./libraryPernilleProduction.server";
import { maxPreparedSpaceAudioBytes, preparedSpaceAudioText } from "./preparedSpaceAudio";
import { isPrivatePreparedAudio, preparedAudioDigest, privatePreparedAudioBucket } from "./privatePreparedAudio.server";

export const libraryAudioPilotJobs = "libraryAudioPilotJobs";
const editorialCollection = "libraryAudioPilotEditorial";
const policy = "321school-own-library-bokmal-v1";
const profile = libraryAudioPilotProfile;
const maxPilotTranscriptChars = 2000;

export function libraryAudioPilotEnabled() {
  return process.env.LOCAL_LIBRARY_AUDIO_PILOT === "true"
    && process.env.GOOGLE_CLOUD_PROJECT === libraryAudioPilotProject
    && process.env.FIREBASE_AUTH_EMULATOR_HOST === "127.0.0.1:9538"
    && process.env.FIRESTORE_EMULATOR_HOST === "127.0.0.1:8538"
    && process.env.FIREBASE_STORAGE_EMULATOR_HOST === "127.0.0.1:9638"
    && getAdminApp().options.projectId === libraryAudioPilotProject;
}

function transcript(record: Record<string, unknown>) {
  const input = record.sourceText ?? record.text;
  if (record.language !== "nb" || record.lessonType || record.taskType || record.contentType
    || typeof input !== "string" || input.length > maxPilotTranscriptChars) return null;
  return preparedSpaceAudioText(input) || null;
}

function activePublication(record: Record<string, unknown>) {
  return record.status === "published" && record.isActive === true && record.visibility === "public"
    && record.showInLibrary === true && !record.deletedAt && record.archived !== true;
}

function renditionKey(id: string, textDigest: string) {
  return preparedAudioDigest(JSON.stringify([id, textDigest, policy, profile]));
}

function editorialAllowed(data: Record<string, unknown> | undefined, ownerId: string, textDigest: string) {
  return data?.ownerId === ownerId && data.policy === policy && data.rightsCleared === true
    && data.personFree === true && data.editoriallyPublished === true
    && Array.isArray(data.practiceManuscripts) && data.practiceManuscripts.includes(textDigest);
}

export async function stageLibraryAudioPilot(tx: Transaction, publicationId: string, publication: Record<string, unknown>) {
  if (!libraryAudioPilotEnabled() || !activePublication(publication)) return;
  if (process.env.LOCAL_LIBRARY_PERNILLE_QUEUE === "true") {
    await stageLocalLibraryPernilleQueue(tx, publicationId, publication);
    return;
  }
  const { lessonId, ownerId } = publication;
  const text = transcript(publication);
  if (!text || !validSpaceFileId(publicationId) || !validSpaceFileId(lessonId) || !validSpaceFileId(ownerId)) return;
  const { db } = getAdmin();
  const textDigest = preparedAudioDigest(text);
  const key = renditionKey(publicationId, textDigest);
  const ref = db.collection(libraryAudioPilotJobs).doc(key);
  const [editorial, existing] = await tx.getAll(db.collection(editorialCollection).doc(lessonId), ref);
  if (!existing.exists && editorialAllowed(editorial.data(), ownerId, textDigest)) {
    tx.create(ref, { publicationId, lessonId, ownerId, textDigest, policy, ...profile, state: "queued" });
  }
}

async function currentJob(tx: Transaction, snapshot: DocumentSnapshot) {
  const job = snapshot.data();
  if (!job || !validSpaceFileId(job.publicationId) || !validSpaceFileId(job.lessonId) || !validSpaceFileId(job.ownerId)
    || job.policy !== policy || Object.entries(profile).some(([key, value]) => job[key] !== value)) return null;
  const { db } = getAdmin();
  const [published, editorial] = await tx.getAll(
    db.doc(`published_lessons/${job.publicationId}`), db.collection(editorialCollection).doc(job.lessonId),
  );
  const publication = published.data();
  if (!publication || !activePublication(publication)
    || publication.lessonId !== job.lessonId || publication.ownerId !== job.ownerId) return null;
  const text = transcript(publication);
  const textDigest = text && preparedAudioDigest(text);
  if (!text || !textDigest || textDigest !== job.textDigest || renditionKey(job.publicationId, textDigest) !== snapshot.id
    || !editorialAllowed(editorial.data(), job.ownerId, textDigest)) return null;
  return { text, textDigest, publicationId: job.publicationId };
}

type PilotRecording =
  | { bytes: Buffer; contentType: "audio/wav"; recordingSource: "local-simulator" }
  | { bytes: Buffer; contentType: "audio/mpeg"; recordingSource: "azure-speech-s0-norwayeast"; recordingVoice: "nb-NO-PernilleNeural" };

function objectName(key: string, contentType: PilotRecording["contentType"]) {
  const extension = contentType === "audio/mpeg" ? "mp3" : "wav";
  return `private-library-audio-pilot/${key}.${extension}`;
}

export async function readyLibraryAudioPilot(tx: Transaction, publicationId: string, textDigest: string) {
  if (libraryPernillePlaybackEnabled()) {
    return readyProductionLibraryPernille(tx, publicationId, textDigest);
  }
  if (!libraryAudioPilotEnabled() || !validSpaceFileId(publicationId) || !/^[a-f0-9]{64}$/.test(textDigest)) return null;
  if (process.env.LOCAL_LIBRARY_PERNILLE_QUEUE === "true") {
    return readyLocalLibraryPernille(tx, publicationId, textDigest);
  }
  const snapshot = await tx.get(getAdmin().db.collection(libraryAudioPilotJobs).doc(renditionKey(publicationId, textDigest)));
  const record = snapshot.data();
  if (!record || record.state !== "ready" || !isPrivatePreparedAudio(record) || !snapshot.updateTime
    || record.publicationId !== publicationId || !(await currentJob(tx, snapshot))) return null;
  if (record.contentType === "audio/mpeg" && (record.recordingSource !== "azure-speech-s0-norwayeast"
    || record.recordingVoice !== "nb-NO-PernilleNeural")) return null;
  return {
    generation: record.generation, contentType: record.contentType, size: record.size, digest: record.digest,
    textDigest, path: objectName(snapshot.id, record.contentType),
    attachmentVersion: snapshot.updateTime.toMillis() + ":" + snapshot.updateTime.nanoseconds,
  };
}

// The pilot runner is local and receives a fixture generator. There is no provider adapter or credential.
export async function runLibraryAudioPilotJob(key: string, fixture: (text: string) => Promise<Buffer>) {
  return storeLibraryAudioPilotJob(key, async text => {
    const bytes = await fixture(text);
    if (bytes.length < 44 || bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.toString("ascii", 8, 12) !== "WAVE") {
      throw new Error("Invalid pilot WAV");
    }
    return { bytes, contentType: "audio/wav", recordingSource: "local-simulator" };
  });
}

export async function importLibraryPilotPernille(
  key: string, recording: { bytes: Buffer; manuscriptSha256: string; sha256: string },
) {
  return storeLibraryAudioPilotJob(key, async text => {
    const { bytes, manuscriptSha256, sha256 } = recording;
    if (bytes.length < 6000 || manuscriptSha256 !== preparedAudioDigest(text) || sha256 !== preparedAudioDigest(bytes)) {
      throw new Error("Recording does not match the approved manuscript");
    }
    return {
      bytes, contentType: "audio/mpeg", recordingSource: "azure-speech-s0-norwayeast", recordingVoice: "nb-NO-PernilleNeural",
    };
  });
}

async function storeLibraryAudioPilotJob(key: string, getRecording: (text: string) => Promise<PilotRecording>) {
  if (!libraryAudioPilotEnabled() || !/^[a-f0-9]{64}$/.test(key)) return false;
  const { db } = getAdmin();
  const ref = db.collection(libraryAudioPilotJobs).doc(key);
  const claimed = await db.runTransaction(async tx => {
    const job = await tx.get(ref);
    if (job.get("state") !== "queued") return null;
    const current = await currentJob(tx, job);
    tx.update(ref, { state: current ? "running" : "cancelled" });
    return current;
  });
  if (!claimed) return false;

  try {
    const { bytes, ...recording } = await getRecording(claimed.text);
    if (bytes.length > maxPreparedSpaceAudioBytes) throw new Error("Pilot audio too large");
    const object = privatePreparedAudioBucket().file(objectName(key, recording.contentType));
    await object.save(bytes, {
      resumable: false, preconditionOpts: { ifGenerationMatch: 0 },
      metadata: { contentType: recording.contentType, cacheControl: "private,no-store" },
    });
    const [metadata] = await object.getMetadata();
    const ready = await db.runTransaction(async tx => {
      const job = await tx.get(ref);
      if (job.get("state") !== "running") return false;
      const current = await currentJob(tx, job);
      if (!current) {
        tx.update(ref, { state: "cancelled" });
        return false;
      }
      if (!metadata.generation) throw new Error("Missing pilot audio version");
      tx.update(ref, {
        ...recording, state: "ready", generation: String(metadata.generation),
        size: bytes.length, digest: preparedAudioDigest(bytes), finishedAt: Date.now(),
      });
      return true;
    });
    if (!ready && metadata.generation) {
      await object.delete({ ifGenerationMatch: metadata.generation, ignoreNotFound: true });
    }
    return ready;
  } catch {
    await db.runTransaction(async tx => {
      if ((await tx.get(ref)).get("state") === "running") tx.update(ref, { state: "failed" });
    });
    return false;
  }
}
