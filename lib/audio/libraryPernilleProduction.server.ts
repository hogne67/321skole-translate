import "server-only";

import type { Transaction } from "firebase-admin/firestore";
import { getAdmin, getAdminApp } from "@/lib/firebaseAdmin";
import { validSpaceFileId } from "@/lib/spaceFiles";
import { libraryPernilleSpokenOriginal } from "./libraryPernilleQueue.server";
import { isPrivatePreparedAudio, preparedAudioDigest } from "./privatePreparedAudio.server";

export function libraryPernillePlaybackEnabled() {
  return process.env.LIBRARY_PERNILLE_PLAYBACK === "true" && getAdminApp().options.projectId === "skole-c09b8"
    && !process.env.FIRESTORE_EMULATOR_HOST && !process.env.FIREBASE_STORAGE_EMULATOR_HOST;
}

export function productionLibraryPernilleObject(id: string) {
  return `private-library-pernille/${id}.mp3`;
}

export async function readyProductionLibraryPernille(tx: Transaction, id: string, spokenDigest: string) {
  if (!libraryPernillePlaybackEnabled() || !validSpaceFileId(id) || !/^[a-f0-9]{64}$/.test(spokenDigest)) return null;
  const db = getAdmin().db;
  const [published, attachment] = await tx.getAll(
    db.doc(`published_lessons/${id}`), db.doc(`libraryPernilleRecordings/${id}`),
  );
  const record = published.data();
  const audio = attachment.data();
  if (!record || record.isActive !== true || record.visibility !== "public" || record.showInLibrary === false
    || record.archived === true || record.deletedAt || ["archived", "deleted"].some(status => status === record.status)
    || !validSpaceFileId(record.ownerId) || !audio || !attachment.updateTime
    || audio.state !== "ready" || audio.ownerId !== record.ownerId || audio.textDigest !== spokenDigest
    || audio.provider !== "azure-speech" || audio.region !== "norwayeast" || audio.voice !== "nb-NO-PernilleNeural"
    || audio.contentType !== "audio/mpeg" || !isPrivatePreparedAudio(audio)) return null;

  const currentText = libraryPernilleSpokenOriginal(record);
  if (!currentText || preparedAudioDigest(currentText) !== spokenDigest) return null;
  return {
    generation: audio.generation, contentType: audio.contentType, size: audio.size, digest: audio.digest,
    textDigest: spokenDigest, path: productionLibraryPernilleObject(audio.digest),
    attachmentVersion: attachment.updateTime.seconds + ":" + attachment.updateTime.nanoseconds,
  };
}
