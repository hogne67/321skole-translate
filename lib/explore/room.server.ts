import "server-only";

import { FieldValue, type Firestore, type Transaction } from "firebase-admin/firestore";
import type { DecodedIdToken } from "firebase-admin/auth";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { getSpaceAccess } from "@/lib/security/spaceAccess.server";
import { SPACE_FILE_UPLOAD_LIFETIME_MS, type SpaceFileRecord } from "@/lib/spaceFiles";
import { deleteSpaceFile, removeDetachedExploreExample } from "@/lib/spaceFiles.server";
import { exploreReadOnly, exploreRoomRole, exploreSubmissionId } from "./access.server";
import { guideMedia, type ExploreMediaOptions } from "./media";
import type { Guide } from "./guide";
import { readRoomGuide, reviewStatus, type ExploreMode, type ExploreRoom, type ExploreSubmission, type ExploreSummary, type ExploreTask } from "./room";

class ExploreRoomError extends Error {
  constructor(readonly status: number, code: string) { super(code); }
}

function fail(status: number, code: string): never {
  throw new ExploreRoomError(status, code);
}

const validId = (value: unknown): value is string => typeof value === "string" && /^[a-zA-Z0-9_-]{1,160}$/.test(value);
const validRevision = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

function dataRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(400, "invalid_input");
  return value as Record<string, unknown>;
}

async function readBody(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) fail(400, "invalid_input");
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 400_000) fail(413, "invalid_input");
      chunks.push(Buffer.from(value));
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  try { return dataRecord(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
  catch { return fail(400, "invalid_input"); }
}

function text(value: unknown, limit: number, optional = false) {
  if (optional && value === undefined) return "";
  if (typeof value !== "string" || value.length > limit || (!optional && !value.trim())) fail(400, "invalid_input");
  return value.trim();
}

// Older tasks can have a teacher example AND student work. Never infer the mode from the example.
function activityMode(value: unknown): ExploreMode {
  if (value === undefined || value === "build") return "build";
  if (value === "walk") return "walk";
  return fail(400, "invalid_input");
}

function guideFrom(value: unknown, complete: boolean, mode: ExploreMode = "build") {
  try { return readRoomGuide(value, complete, "private", mode); }
  catch (error) {
    const code = error instanceof Error && ["guide_media", "guide_incomplete"].includes(error.message) ? error.message : "invalid_input";
    return fail(400, code);
  }
}

async function requireRoom(db: Firestore, spaceId: string, actor: DecodedIdToken, tx?: Transaction): Promise<Omit<ExploreRoom, "activities"> & { displayName: string }> {
  const access = await getSpaceAccess(db, spaceId, actor.uid, tx, actor);
  const space = access.space;
  const role = exploreRoomRole(access);
  if (!space || !role) {
    fail(403, "forbidden");
  }
  const roomTitle = space.name ?? space.title;
  return {
    role,
    title: typeof roomTitle === "string" ? roomTitle : "Space",
    readOnly: exploreReadOnly(space),
    displayName: typeof access.member?.displayName === "string" ? access.member.displayName.trim().slice(0, 120) : "",
  };
}

function reply(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "private,no-store" } });
}

function activityMedia(activity: FirebaseFirestore.DocumentSnapshot): ExploreMediaOptions {
  return { image: activity.get("allowImage") === true, audio: activity.get("allowAudio") === true };
}

async function validateMedia(
  tx: Transaction, db: Firestore, guide: Guide,
  target: { spaceId: string; activityId: string; uid: string; submission?: FirebaseFirestore.DocumentSnapshot;
    example?: { revision: number; activity: FirebaseFirestore.DocumentSnapshot } },
  allowed: ExploreMediaOptions,
) {
  const { spaceId, activityId, uid, submission, example } = target;
  const desired = guideMedia(guide);
  const oldGuide = submission ? submission.get("guide") : example?.activity.get("example");
  const oldFiles = new Map(guideMedia(oldGuide).map(file => [file.id, file]));
  if ((submission && (guide.coverImage || guide.stops.some(stop => stop.gallery?.length)))
    || desired.some(file => !allowed[file.kind]) || new Set(desired.map(file => file.id)).size !== desired.length) {
    fail(400, "guide_media");
  }
  if (desired.length) {
    const records = await tx.getAll(...desired.map(file => db.doc(`privateSpaceFiles/${file.id}`)));
    const created = (submission ?? example?.activity)?.createTime;
    const stamp = created ? `${created.seconds}:${created.nanoseconds}` : undefined;
    for (const [index, file] of desired.entries()) {
      const record = records[index].data() as SpaceFileRecord | undefined;
      const previous = oldFiles.get(file.id);
      const retainedExample = Boolean(example && previous?.kind === file.kind && previous.segmentId === file.segmentId);
      if (!record || record.status !== "ready" || !record.generation
        || record.spaceId !== spaceId || record.activityId !== activityId || record.submissionId !== submission?.id
        || record.segmentId !== file.segmentId || record.purpose !== (submission ? `explore_${file.kind}` : `explore_example_${file.kind}`)
        || (!retainedExample && (record.ownerUid !== uid || record.exampleRevision !== example?.revision))
        || (((example && !retainedExample) || record.submissionCreatedAt !== undefined) && record.submissionCreatedAt !== stamp)
        || (!previous && Date.now() - record.createdAt > SPACE_FILE_UPLOAD_LIFETIME_MS)) fail(400, "guide_media");
    }
  }
  for (const file of desired) oldFiles.delete(file.id);
  return [...oldFiles.keys()];
}

export async function exploreRoomRequest(req: Request, spaceId: string): Promise<Response> {
  try {
    if (!validId(spaceId)) fail(400, "invalid_input");
    const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) fail(401, "unauthenticated");
    const { auth, db } = getAdmin();
    const actor = await auth.verifyIdToken(token);
    const activities = db.collection(`spaces/${spaceId}/exploreActivities`);

    if (req.method === "GET") {
      const url = new URL(req.url);
      const activityId = url.searchParams.get("activity");
      const subId = url.searchParams.get("submission");
      if ((activityId !== null && !validId(activityId)) || (subId !== null && (!activityId || !validId(subId)))) fail(400, "invalid_input");
      const { role, title, readOnly } = await requireRoom(db, spaceId, actor);
      const room = { role, title, readOnly };
      if (!activityId) {
        const fields = ["title", "mode", "createdAt", "instructions"];
        if (role === "teacher") fields.push("example.title", "exampleRevision");
        const items = await activities.orderBy("createdAt", "desc").select(...fields).get();
        return reply({ ...room, activities: items.docs.map(doc => {
          const mode = activityMode(doc.get("mode"));
          const created = doc.get("createdAt");
          return {
            id: doc.id, title: doc.get("title"), mode,
            createdAtMs: typeof created === "number" ? created : created?.toMillis() ?? 0,
            ...(mode === "walk" && doc.get("instructions") ? { instructions: doc.get("instructions") } : {}),
            ...(role === "teacher" && mode === "build" ? { example: {
              title: doc.get("example.title") ?? null, revision: doc.get("exampleRevision") ?? 0,
            } } : {}),
          };
        }) } satisfies ExploreRoom);
      }
      const activityRef = activities.doc(activityId);
      const activity = await activityRef.get();
      if (!activity.exists) fail(404, "not_found");
      const mode = activityMode(activity.get("mode"));
      const exampleWriteId = role === "teacher" ? activity.get("exampleWriteId") : undefined;
      const detail = { ...room, ...(role === "teacher" ? { exampleRevision: activity.get("exampleRevision") ?? 0 } : {}),
        ...(exampleWriteId ? { exampleWriteId } : {}), activity: {
          id: activity.id, title: activity.get("title"), instructions: activity.get("instructions"), mode,
          example: activity.get("example") ?? null, media: activityMedia(activity),
        },
      };
      if (mode === "walk") {
        if (subId || !detail.activity.example) fail(404, "not_found");
        return reply({ ...detail, own: null, ownId: null, visible: [], review: null } satisfies ExploreTask);
      }
      const subs = activityRef.collection("submissions");
      const ownId = exploreSubmissionId(spaceId, activityId, actor.uid);
      const [own, visible, review, drafts] = await Promise.all([
        room.role === "student" ? subs.doc(ownId).get() : null,
        subId ? null : subs.where("status", "in", room.role === "teacher" ? ["submitted", "shared"] : ["shared"])
          .select("guide.title", "status", ...(room.role === "teacher" ? ["displayName"] : [])).get(),
        subId ? subs.doc(subId).get() : null,
        !subId && role === "teacher" ? subs.where("status", "==", "draft").select("displayName").get() : null,
      ]);
      if (review && (!review.exists || !["submitted", "shared"].includes(review.get("status"))
        || (room.role === "student" && review.get("status") !== "shared"))) fail(404, "not_found");
      if (own?.exists && own.get("ownerUid") !== actor.uid) fail(403, "forbidden");
      function submission(data: FirebaseFirestore.DocumentSnapshot | null): ExploreSubmission | null {
        return data?.exists ? { guide: data.get("guide"), status: data.get("status"), revision: data.get("revision") } : null;
      }
      const summaries: ExploreSummary[] = visible?.docs.map(doc => ({
        id: doc.id, title: doc.get("guide.title"), status: doc.get("status"),
        ...(room.role === "teacher" && doc.get("displayName") ? { displayName: doc.get("displayName") } : {}),
      })) ?? [];
      const visibleIds = new Set(summaries.map(item => item.id));
      for (const doc of drafts?.docs ?? []) {
        if (visibleIds.has(doc.id)) continue;
        summaries.push({ id: doc.id, status: "draft", displayName: doc.get("displayName") });
      }
      return reply({ ...detail, own: subId ? null : submission(own), ownId: !subId && role === "student" ? ownId : null, visible: summaries,
        review: review?.exists ? (room.role === "teacher" ? submission(review) : { guide: review.get("guide"), status: "shared", revision: 0 }) : null,
      } satisfies ExploreTask);
    }

    const input = await readBody(req);
    const { action, activityId, subId, revision } = input;
    if (action === "create") {
      const mode = activityMode(input.mode);
      const title = text(input.title, 120);
      const instructions = text(input.instructions, 2400, mode === "walk");
      const example = input.example == null ? null : guideFrom(input.example, true, mode);
      if (mode === "walk" && !example) fail(400, "guide_incomplete");
      if (activityId !== undefined && !validId(activityId)) fail(400, "invalid_input");
      const ref = activityId ? activities.doc(activityId) : activities.doc();
      await db.runTransaction(async tx => {
        const room = await requireRoom(db, spaceId, actor, tx);
        if (room.role !== "teacher") fail(403, "forbidden");
        if (room.readOnly) fail(409, "room_closed");
        if ((await tx.get(ref)).exists) fail(409, "revision_conflict");
        if (example) {
          await validateMedia(tx, db, example, { spaceId, activityId: ref.id, uid: actor.uid }, { image: true, audio: true });
        }
        tx.create(ref, { title, mode, instructions, example,
          allowImage: mode === "build" && input.allowImage === true,
          allowAudio: mode === "build" && input.allowAudio === true,
          createdAt: FieldValue.serverTimestamp(),
        });
      });
      return reply({ id: ref.id }, 201);
    }

    if (action === "set_example" || action === "remove_example") {
      const { writeId, replace } = input;
      if (!validId(activityId) || !validRevision(revision) || !validId(writeId)) fail(400, "invalid_input");
      const ref = activities.doc(activityId);
      const result = await db.runTransaction(async tx => {
        const room = await requireRoom(db, spaceId, actor, tx);
        if (room.role !== "teacher") fail(403, "forbidden");
        if (room.readOnly) fail(409, "room_closed");
        const activity = await tx.get(ref);
        if (!activity.exists) fail(404, "not_found");
        const mode = activityMode(activity.get("mode"));
        if (mode === "walk" && action === "remove_example") fail(409, "guide_required");
        const guide = action === "set_example" ? guideFrom(input.example, true, mode) : null;
        const current = activity.get("example") as Guide | null | undefined;
        if ((activity.get("exampleRevision") ?? 0) !== revision || (guide && current && replace !== true)) {
          fail(409, "revision_conflict");
        }
        if (!guide && !current) return { removed: [], revision };
        const removed = guide
          ? await validateMedia(tx, db, guide,
            { spaceId, activityId, uid: actor.uid, example: { revision, activity } }, { image: true, audio: true })
          : guideMedia(current ?? undefined).map(file => file.id);
        const nextRevision = revision + 1;
        tx.update(ref, { example: guide, exampleRevision: nextRevision, exampleWriteId: writeId });
        return { removed, revision: nextRevision };
      });
      const cleanup = await Promise.allSettled(result.removed.map(id => removeDetachedExploreExample(actor, id, spaceId, activityId)));
      if (cleanup.some(item => item.status === "rejected")) console.warn("Detached Explore example media requires cleanup");
      return reply({ id: activityId, revision: result.revision });
    }

    if (!validId(activityId) || !validRevision(revision)) fail(400, "invalid_input");
    const activityRef = activities.doc(activityId);
    const submissions = activityRef.collection("submissions");

    if (action === "save" || action === "submit") {
      const guide = guideFrom(input.guide, action === "submit");
      if (guide.rebus) fail(400, "invalid_input");
      const own = submissions.doc(exploreSubmissionId(spaceId, activityId, actor.uid));
      const status = action === "submit" ? "submitted" : "draft";
      const result = await db.runTransaction(async tx => {
        const room = await requireRoom(db, spaceId, actor, tx);
        if (room.role !== "student") fail(403, "forbidden");
        if (room.readOnly) fail(409, "room_closed");
        const [activity, prior] = await Promise.all([tx.get(activityRef), tx.get(own)]);
        if (!activity.exists) fail(404, "not_found");
        if (activityMode(activity.get("mode")) !== "build") fail(403, "forbidden");
        if (prior.exists && prior.get("ownerUid") !== actor.uid) fail(403, "forbidden");
        if ((prior.get("revision") ?? 0) !== revision || (prior.exists && prior.get("status") !== "draft")) fail(409, "revision_conflict");
        const removed = await validateMedia(tx, db, guide, { spaceId, activityId, uid: actor.uid, submission: prior }, activityMedia(activity));
        const next = { guide, status, revision: revision + 1 } satisfies ExploreSubmission;
        tx.set(own, { ...next, ownerUid: actor.uid, displayName: room.displayName, updatedAt: FieldValue.serverTimestamp() });
        return { next, removed };
      });
      const cleanup = await Promise.allSettled(result.removed.map(id => deleteSpaceFile(actor.uid, id, actor)));
      if (cleanup.some(item => item.status === "rejected")) console.warn("Detached Explore media requires cleanup");
      return reply(result.next);
    }

    if ((action !== "return" && action !== "share" && action !== "unshare") || !validId(subId)) fail(400, "invalid_input");
    const ref = submissions.doc(subId);
    const result = await db.runTransaction(async tx => {
      const room = await requireRoom(db, spaceId, actor, tx);
      if (room.role !== "teacher") fail(403, "forbidden");
      if (room.readOnly) fail(409, "room_closed");
      const [activity, prior] = await Promise.all([tx.get(activityRef), tx.get(ref)]);
      if (!activity.exists || !prior.exists || activityMode(activity.get("mode")) !== "build") fail(404, "not_found");
      const status = reviewStatus(prior.get("status"), action);
      if (!status || prior.get("revision") !== revision) fail(409, "revision_conflict");
      tx.update(ref, { status, revision: revision + 1, updatedAt: FieldValue.serverTimestamp() });
      return { status, revision: revision + 1 };
    });
    return reply(result);
  } catch (error) {
    if (error instanceof ExploreRoomError) return reply({ error: error.message }, error.status);
    const status = accountErrorStatus(error);
    return reply({ error: status ? "forbidden" : "unavailable" }, status ?? 500);
  }
}
