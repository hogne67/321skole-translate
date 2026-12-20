import "server-only";
import { createHash } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import { getAdmin } from "@/lib/firebaseAdmin";
import type { TourShare } from "./tourSharing";

export type ShareRecord = TourShare & { owner: string; source: string; bytes: number };

export const shareCollection = "outdoorTourShares";
export function shareRef(db: Firestore, uid: string, source: string) {
  const key = createHash("sha256").update(JSON.stringify([uid, source])).digest("hex");
  return db.collection(shareCollection).doc(key);
}

// Immutable, server-only snapshots. No link, teacher id or source id in the file name.
export function shareFile(revision: string) {
  const bucket = getAdmin().storage.bucket(process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET);
  return bucket.file(`outdoor-tour-shares/${revision}.json`);
}

export async function discardShareFile(revision: string) {
  try {
    await shareFile(revision).delete({ ignoreNotFound: true });
  } catch {
    // An unreferenced snapshot cannot be fetched through the public endpoint.
    console.warn("Detached shared tour requires cleanup");
  }
}
