import "server-only";

import { createHash } from "node:crypto";
import { getAdmin, getAdminApp } from "@/lib/firebaseAdmin";
import { maxPreparedSpaceAudioBytes, preparedSpaceAudioTypes } from "./preparedSpaceAudio";

export type PrivatePreparedAudio = {
  generation: string; contentType: typeof preparedSpaceAudioTypes[number]; size: number; digest: string;
};

export function privatePreparedAudioBucket() {
  const project = getAdminApp().options.projectId;
  const name = process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (!project || !name || ![`${project}.appspot.com`, `${project}.firebasestorage.app`].includes(name)) {
    throw new Error("Prepared audio storage unavailable");
  }
  return getAdmin().storage.bucket(name);
}

export function isPrivatePreparedAudio(record: Record<string, unknown>): record is Record<string, unknown> & PrivatePreparedAudio {
  return typeof record.generation === "string" && /^[1-9]\d{0,19}$/.test(record.generation)
    && preparedSpaceAudioTypes.some(type => type === record.contentType)
    && typeof record.size === "number" && Number.isSafeInteger(record.size)
    && record.size > 0 && record.size <= maxPreparedSpaceAudioBytes
    && typeof record.digest === "string" && /^[a-f0-9]{64}$/.test(record.digest);
}

export function preparedAudioDigest(input: string | Buffer) {
  return createHash("sha256").update(input).digest("hex");
}

export async function readPrivatePreparedAudio(name: string, record: PrivatePreparedAudio) {
  const bucket = privatePreparedAudioBucket();
  const object = bucket.file(name, { generation: record.generation });
  const [metadata] = await object.getMetadata();
  if (metadata.name !== name || metadata.bucket !== bucket.name || metadata.generation !== record.generation
    || Number(metadata.size) !== record.size || metadata.contentType !== record.contentType
    || metadata.cacheControl !== "private,no-store" || metadata.contentEncoding
    || metadata.metadata?.firebaseStorageDownloadTokens
    || metadata.acl?.some(entry => ["allUsers", "allAuthenticatedUsers"].includes(entry.entity ?? ""))) {
    throw new Error("Prepared audio storage mismatch");
  }
  const [bytes] = await object.download();
  if (bytes.length !== record.size || preparedAudioDigest(bytes) !== record.digest) {
    throw new Error("Prepared audio integrity mismatch");
  }
  return bytes;
}
