import { randomUUID } from "node:crypto";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { readTour, validTourId } from "@/lib/explore/cloudTours";
import { publicationDocument } from "@/lib/explore/libraryTours";
import { tourStoragePaths } from "@/lib/explore/tourStorage";
import { discardShareFile, shareFile, shareRef, type ShareRecord } from "@/lib/explore/tourSharing.server";
import type { TourShare } from "@/lib/explore/tourSharing";

export const runtime = "nodejs";

const headers = { "Cache-Control": "private, no-store" };
const reply = (value: unknown, status = 200) => Response.json(value, { status, headers });
const invalid = () => reply({ error: "invalid_input" }, 400);
const changed = () => reply({ error: "changed" }, 409);

function ownerResponse(record?: ShareRecord) {
  if (!record) return reply({ share: null });
  const { token, revision, sourceRevision, updatedAt } = record;
  return reply({ share: { token, revision, sourceRevision, updatedAt } satisfies TourShare });
}

async function handle(req: Request) {
  const bearer = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!bearer) return reply({ error: "unauthenticated" }, 401);
  try {
    const { auth, db, storage } = getAdmin();
    const actor = await auth.verifyIdToken(bearer, true);
    const user = db.collection("users").doc(actor.uid);
    if (actor.firebase.sign_in_provider === "anonymous" || (await user.get()).get("role") !== "teacher") {
      return reply({ error: "forbidden" }, 403);
    }
    const params = new URL(req.url).searchParams;
    const source = params.get("source") ?? "";
    if (!validTourId(source)) return invalid();
    const original = user.collection("outdoorTours").doc(source);
    const ref = shareRef(db, actor.uid, source);
    const [saved, current] = await db.getAll(original, ref);
    if (!saved.exists) return reply({ error: "not_found" }, 404);
    const previous = current.data() as ShareRecord | undefined;
    if (req.method === "GET") return params.size === 1 ? ownerResponse(previous) : invalid();
    if (params.get("previous") !== (previous?.revision ?? "new")) return changed();

    if (req.method === "DELETE") {
      if (params.size !== 2 || !previous) return invalid();
      // Revoke access before attempting file cleanup.
      await ref.delete({ lastUpdateTime: current.updateTime });
      await discardShareFile(previous.revision);
      return ownerResponse();
    }

    const revision = params.get("revision") ?? "";
    if (req.method !== "POST" || params.size !== 3 || !validTourId(revision)) return invalid();
    if (saved.get("revision") !== revision) return changed();
    if (previous?.sourceRevision === revision) return ownerResponse(previous);
    const bucket = storage.bucket(process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET);
    const [bytes] = await bucket.file(tourStoragePaths(actor.uid, source).saved(revision)).download();
    let content: Buffer;
    try {
      // Only the validated Guide with embedded media goes out. No editor envelope or Spaces files.
      content = Buffer.from(JSON.stringify(publicationDocument(readTour(bytes)).guide));
    } catch {
      return reply({ error: "incomplete" }, 422);
    }
    const next: ShareRecord = {
      owner: actor.uid, source, sourceRevision: revision, bytes: content.length,
      token: previous?.token ?? randomUUID(), revision: randomUUID(), updatedAt: Date.now(),
    };
    await shareFile(next.revision).save(content, {
      resumable: false, contentType: "application/json", metadata: { cacheControl: "private, no-store" },
    });
    const published = await db.runTransaction(async tx => {
      const [tour, share] = await tx.getAll(original, ref);
      if (tour.get("revision") !== revision || share.get("revision") !== previous?.revision) return false;
      tx.set(ref, next);
      return true;
    });
    if (!published) {
      await discardShareFile(next.revision);
      return changed();
    }
    if (previous) await discardShareFile(previous.revision);
    return ownerResponse(next);
  } catch (error) {
    if (error instanceof Error && "code" in error && [5, 9].includes(Number(error.code))) return changed();
    const status = accountErrorStatus(error);
    return reply({ error: status ? "forbidden" : "unavailable" }, status ?? 503);
  }
}

export { handle as GET, handle as POST, handle as DELETE };
