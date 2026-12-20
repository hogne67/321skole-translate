import { randomUUID } from "node:crypto";
import { tourStoragePaths } from "@/lib/explore/tourStorage";
import { discardShareFile, shareRef } from "@/lib/explore/tourSharing.server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { MAX_TOUR_BYTES, PART_BYTES, partCount, readTour, validTourId, type TourSummary } from "@/lib/explore/cloudTours";

export const runtime = "nodejs";

const headers = { "Cache-Control": "private, no-store" };
const reply = (body: unknown, status = 200) => Response.json(body, { headers, status });
const invalid = () => reply({ error: "invalid_input" }, 400);
const conflict = () => reply({ error: "revision_conflict" }, 409);

async function readPart(req: Request) {
  if (req.headers.get("content-type") !== "application/octet-stream") return null;
  const reader = req.body?.getReader();
  if (!reader) return null;
  const chunks = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > PART_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return size ? Buffer.concat(chunks) : null;
}

async function handle(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return reply({ error: "unauthenticated" }, 401);
  try {
    const { auth, db, storage } = getAdmin();
    const actor = await auth.verifyIdToken(token, true);
    const owner = db.collection("users").doc(actor.uid);
    if (actor.firebase.sign_in_provider === "anonymous" || (await owner.get()).get("role") !== "teacher") {
      return reply({ error: "forbidden" }, 403);
    }
    const tours = owner.collection("outdoorTours");
    const query = new URL(req.url).searchParams;
    if (req.method === "GET" && !query.size) {
      const rows = await tours.orderBy("updatedAt", "desc").get();
      return reply(rows.docs.map(row => row.data()));
    }
    const id = query.get("id") ?? "";
    if (!validTourId(id)) return invalid();
    const ref = tours.doc(id);
    const snapshot = await ref.get();
    const prior = snapshot.data() as TourSummary | undefined;
    if (!prior && req.method !== "PUT") return reply({ error: "not_found" }, 404);
    if (req.method === "GET" && query.size === 1) return reply(prior);

    // No storage paths, owner IDs or signed URLs are accepted from the client.
    const bucket = storage.bucket(process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET);
    const paths = tourStoragePaths(actor.uid, id);
    const file = (version: string) => bucket.file(paths.saved(version));
    const remove = async (version: string) => file(version).delete({ ignoreNotFound: true });
    const index = query.get("part") ?? "";
    const part = Number(index);

    if (req.method !== "PUT" && prior) {
      if (query.get("revision") !== prior.revision) return conflict();
      if (req.method === "DELETE") {
        if (query.size !== 2) return invalid();
        // Retire the link atomically with the original. Copies in Spaces and
        // the teacher library have independent lifetimes and are left alone.
        const link = shareRef(db, actor.uid, id);
        const sharedRevision = await db.runTransaction(async tx => {
          const share = await tx.get(link);
          tx.delete(ref, { lastUpdateTime: snapshot.updateTime });
          if (share.exists) tx.delete(link);
          return share.get("revision") as string | undefined;
        });
        if (sharedRevision) await discardShareFile(sharedRevision);
        await remove(prior.revision);
        return reply({ deleted: true });
      }
      if (query.size !== 3 || !/^\d$/.test(index) || part >= partCount(prior.bytes)) return invalid();
      const start = part * PART_BYTES;
      const end = Math.min(start + PART_BYTES, prior.bytes) - 1;
      const [data] = await file(prior.revision).download({ start, end });
      if (data.length !== end - start + 1) throw new Error("incomplete");
      return new Response(new Uint8Array(data), { headers: { ...headers, "Content-Type": "application/octet-stream" } });
    }

    const upload = query.get("upload") ?? "";
    const parts = Number(query.get("parts"));
    const base = query.get("base");
    if (query.size !== 5 || !validTourId(upload) || !/^\d$/.test(index) || !Number.isInteger(parts)
      || parts < 1 || parts > partCount(MAX_TOUR_BYTES) || part >= parts) return invalid();
    const chunk = (i: number) => bucket.file(paths.pending(upload, i));
    const previous = Array.from({ length: part }, (_, i) => chunk(i));
    const options = { resumable: false, metadata: { cacheControl: "private, no-store" } };
    let bytes: Buffer;
    let continuing = false;
    try {
      if (base !== (prior?.revision ?? "new")) return conflict();
      const body = await readPart(req);
      if (!body || (part < parts - 1 && body.length !== PART_BYTES)) return invalid();
      if (part * PART_BYTES + body.length > MAX_TOUR_BYTES) return reply({ error: "too_large" }, 413);
      if (part < parts - 1) {
        await chunk(part).save(body, { ...options, contentType: "application/octet-stream" });
        continuing = true;
        return reply({ received: part });
      }
      const buffers = await Promise.all(previous.map(async item => (await item.download())[0]));
      bytes = buffers.length ? Buffer.concat([...buffers, body]) : body;
    } finally {
      // Clean up this upload on completion or rejection. Storage lifecycle covers
      // interrupted transfers, terminated requests and failed part deletions.
      if (!continuing) await Promise.allSettled(previous.map(item => item.delete({ ignoreNotFound: true })));
    }
    let doc;
    try {
      doc = readTour(bytes);
    } catch (error) {
      if (error instanceof Error && error.message === "too_large") return reply({ error: "too_large" }, 413);
      return invalid();
    }
    const content = Buffer.from(JSON.stringify(doc));
    if (content.length > MAX_TOUR_BYTES) return reply({ error: "too_large" }, 413);
    const revision = randomUUID();
    const summary: TourSummary = {
      id, revision, title: doc.guide.title.trim(), updatedAt: Date.now(), stops: doc.guide.stops.length,
      language: doc.guide.language, level: doc.guide.level, bytes: content.length,
    };
    await file(revision).save(content, { ...options, contentType: "application/json" });
    // Publish only validated, complete documents. A concurrent writer wins at most once.
    try {
      if (prior) await ref.update(summary, { lastUpdateTime: snapshot.updateTime });
      else await ref.create(summary);
    } catch (error) {
      if (isConflict(error)) {
        await remove(revision);
        return conflict();
      }
      throw error;
    }
    if (prior) await remove(prior.revision);
    return reply(summary);
  } catch (error) {
    if (isConflict(error)) return conflict();
    return reply({ error: "unavailable" }, accountErrorStatus(error) ?? 503);
  }
}

function isConflict(error: unknown) {
  // Firestore NOT_FOUND, ALREADY_EXISTS and FAILED_PRECONDITION.
  return error instanceof Error && "code" in error && [5, 6, 9].includes(Number(error.code));
}

export { handle as GET, handle as PUT, handle as DELETE };
