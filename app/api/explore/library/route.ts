import { createHash, randomUUID } from "node:crypto";
import { FieldPath } from "firebase-admin/firestore";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { readTour, validTourId, type TourDocument, type TourSummary } from "@/lib/explore/cloudTours";
import { placeLibraryCopy, publicationDocument, type LibraryTour } from "@/lib/explore/libraryTours";
import { tourStoragePaths } from "@/lib/explore/tourStorage";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };
const reply = (value: unknown, status = 200) => Response.json(value, { headers, status });
class LibraryError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

type Publication = Omit<LibraryTour, "mine"> & { owner: string; sourceRevision: string };
const libraryId = (uid: string, id: string) => createHash("sha256").update(JSON.stringify([uid, id])).digest("hex");
const validLibraryId = (id: string) => /^[a-f0-9]{64}$/.test(id);
const publicRow = (row: Publication, uid: string): LibraryTour => ({
  ...(row.coverImage ? { coverImage: row.coverImage } : {}),
  id: row.id, title: row.title, description: row.description, level: row.level, language: row.language,
  stops: row.stops, revision: row.revision, updatedAt: row.updatedAt, mine: row.owner === uid,
});

async function handle(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return reply({ error: "unauthenticated" }, 401);
  try {
    const { auth, db, storage } = getAdmin();
    const actor = await auth.verifyIdToken(token, true);
    const user = db.collection("users").doc(actor.uid);
    if (actor.firebase.sign_in_provider === "anonymous" || (await user.get()).get("role") !== "teacher") {
      return reply({ error: "forbidden" }, 403);
    }
    const tours = user.collection("outdoorTours");
    const library = db.collection("outdoorTourLibrary");
    const params = new URL(req.url).searchParams;
    const source = params.get("source") ?? "";
    const id = params.get("id") ?? "";
    const revision = params.get("revision") ?? "";
    const invalid = () => reply({ error: "invalid_input" }, 400);
    const missing = () => reply({ error: "not_found" }, 404);
    const changed = () => new LibraryError(409, "changed");

    if (req.method === "GET" && !source) {
      let query = library.orderBy("updatedAt", "desc").orderBy(FieldPath.documentId(), "desc");
      if (params.size) {
        const cursor = params.get("after")?.match(/^(\d{1,15})\.([a-f0-9]{64})$/);
        if (params.size !== 1 || !cursor) return invalid();
        query = query.startAfter(Number(cursor[1]), cursor[2]);
      }
      const page = await query.limit(25).get();
      const items = page.docs.slice(0, 24).map(doc => publicRow(doc.data() as Publication, actor.uid));
      const last = items.at(-1);
      return reply({ items, next: page.size > 24 && last ? last.updatedAt + "." + last.id : null });
    }
    const bucket = storage.bucket(process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET);
    const snapshotFile = (key: string, version: string) => bucket.file("outdoor-tour-library/" + key + "/" + version + ".json");
    const options = { resumable: false, contentType: "application/json", metadata: { cacheControl: "private, no-store" } };

    if (source) {
      if (!validTourId(source)) return invalid();
      const key = libraryId(actor.uid, source);
      const ref = library.doc(key);
      const previous = (await ref.get()).data() as Publication | undefined;
      if (req.method === "GET" && params.size === 1) {
        return reply({ publication: previous ? publicRow(previous, actor.uid) : null, current: previous?.sourceRevision ?? null });
      }
      if (req.method !== "POST" || params.size !== 2 || !validTourId(revision)) return invalid();
      const original = tours.doc(source);
      const summary = (await original.get()).data() as TourSummary | undefined;
      if (!summary) return missing();
      if (summary.revision !== revision) throw changed();
      if (previous?.sourceRevision === revision) return reply(publicRow(previous, actor.uid));
      const [bytes] = await bucket.file(tourStoragePaths(actor.uid, source).saved(revision)).download();
      let snapshot: TourDocument;
      try { snapshot = publicationDocument(readTour(bytes)); }
      catch { return reply({ error: "incomplete" }, 422); }
      const next: Publication = {
        id: key, owner: actor.uid, sourceRevision: revision, revision: randomUUID(), updatedAt: Date.now(),
        ...(snapshot.guide.coverImage ? { coverImage: snapshot.guide.coverImage } : {}),
        title: snapshot.guide.title, description: snapshot.guide.description.slice(0, 420),
        language: summary.language, level: summary.level, stops: summary.stops,
      };
      const file = snapshotFile(key, next.revision);
      await file.save(Buffer.from(JSON.stringify(snapshot)), options);
      try {
        await db.runTransaction(async tx => {
          const [saved, published] = await tx.getAll(original, ref);
          if (saved.get("revision") !== revision || published.get("revision") !== previous?.revision) throw changed();
          tx.set(ref, next);
        });
      } catch (error) {
        if (error instanceof LibraryError) await file.delete({ ignoreNotFound: true });
        throw error;
      }
      if (previous) await snapshotFile(key, previous.revision).delete({ ignoreNotFound: true });
      return reply(publicRow(next, actor.uid));
    }

    if (!validLibraryId(id) || !validTourId(revision)) return invalid();
    const ref = library.doc(id);
    const published = await ref.get();
    if (!published.exists) return missing();
    const row = published.data() as Publication;
    if (req.method === "DELETE" && row.owner !== actor.uid) return reply({ error: "forbidden" }, 403);
    if (row.revision !== revision) throw changed();
    if (req.method === "DELETE" && params.size === 2) {
      await ref.delete({ lastUpdateTime: published.updateTime });
      await snapshotFile(id, revision).delete({ ignoreNotFound: true });
      return reply({ withdrawn: true });
    }

    const placement = params.get("placement");
    const copyId = params.get("copy") ?? "";
    if (req.method !== "POST" || params.size !== 4 || !validTourId(copyId) || (placement !== "keep" && placement !== "local")) return invalid();
    const destination = tours.doc(copyId);
    const operation = [id, revision, placement].join(".");
    const existing = await destination.get();
    if (existing.exists) {
      if (existing.get("libraryCopy") !== operation) throw changed();
      return reply({ id: copyId });
    }
    const [bytes] = await snapshotFile(id, revision).download();
    const document = placeLibraryCopy(readTour(bytes), placement);
    const content = Buffer.from(JSON.stringify(document));
    const copyRevision = randomUUID();
    const file = bucket.file(tourStoragePaths(actor.uid, copyId).saved(copyRevision));
    await file.save(content, options);
    const summary: TourSummary = { id: copyId, revision: copyRevision, updatedAt: Date.now(), bytes: content.length,
      title: row.title, language: row.language, level: row.level, stops: row.stops };
    try {
      const created = await db.runTransaction(async tx => {
        const [live, target] = await tx.getAll(ref, destination);
        if (live.get("revision") !== revision) throw changed();
        if (target.exists) {
          if (target.get("libraryCopy") !== operation) throw changed();
          return false;
        }
        tx.create(destination, { ...summary, libraryCopy: operation });
        return true;
      });
      if (!created) await file.delete({ ignoreNotFound: true });
    } catch (error) {
      if (error instanceof LibraryError) await file.delete({ ignoreNotFound: true });
      throw error;
    }
    return reply({ id: copyId });
  } catch (error) {
    if (error instanceof LibraryError) return reply({ error: error.message }, error.status);
    const code = (error as { code?: number })?.code;
    if (code === 404 || code === 5 || code === 9) return reply({ error: "changed" }, 409);
    return reply({ error: "unavailable" }, accountErrorStatus(error) ?? 503);
  }
}

export { handle as GET, handle as POST, handle as DELETE };
