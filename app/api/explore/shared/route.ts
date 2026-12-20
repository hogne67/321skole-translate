import { getAdmin } from "@/lib/firebaseAdmin";
import { isGloballyEnabled } from "@/lib/security/accountAccess.server";
import { PART_BYTES, partCount, validTourId } from "@/lib/explore/cloudTours";
import { MAX_GUIDE_FILE } from "@/lib/explore/guide";
import { validShareToken, type SharedTourManifest } from "@/lib/explore/tourSharing";
import { shareCollection, shareFile, type ShareRecord } from "@/lib/explore/tourSharing.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "Vary": "X-Tour-Link",
};
const reply = (value: unknown, status = 200) => Response.json(value, { status, headers });
const missing = () => reply({ error: "not_found" }, 404);
const invalid = () => reply({ error: "invalid_input" }, 400);
const changed = () => reply({ error: "changed" }, 409);

// The same opaque link opens the most recently published version. The client
// pins that version while loading parts, so an update can never mix two guides.
export async function GET(req: Request) {
  const token = req.headers.get("x-tour-link") ?? "";
  if (!validShareToken(token)) return missing();
  const params = new URL(req.url).searchParams;
  const revision = params.get("revision") ?? "";
  const index = params.get("part") ?? "";
  if (params.size && (params.size !== 2 || !validTourId(revision) || !/^\d$/.test(index))) return invalid();
  try {
    const { db } = getAdmin();
    const matches = await db.collection(shareCollection).where("token", "==", token).limit(1).get();
    const share = matches.docs[0]?.data() as ShareRecord | undefined;
    if (!share) return missing();
    const owner = db.collection("users").doc(share.owner);
    const [profile, tour] = await db.getAll(owner, owner.collection("outdoorTours").doc(share.source));
    if (!tour.exists || profile.get("role") !== "teacher" || !isGloballyEnabled(profile.data())) return missing();
    const { bytes } = share;
    if (!Number.isSafeInteger(bytes) || bytes < 1 || bytes > MAX_GUIDE_FILE) return missing();
    const parts = partCount(bytes);
    if (!params.size) return reply({ revision: share.revision, bytes, parts } satisfies SharedTourManifest);
    if (revision !== share.revision) return changed();
    const part = Number(index);
    if (part >= parts) return invalid();
    const start = part * PART_BYTES;
    const end = Math.min(start + PART_BYTES, bytes) - 1;
    const [data] = await shareFile(share.revision).download({ start, end });
    if (data.length !== end - start + 1) throw new Error("incomplete");
    return new Response(new Uint8Array(data), { headers: { ...headers, "Content-Type": "application/octet-stream" } });
  } catch (error) {
    if (error instanceof Error && "code" in error && Number(error.code) === 404) return changed();
    return reply({ error: "unavailable" }, 503);
  }
}
