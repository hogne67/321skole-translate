import { exploreReadOnly, exploreRoomRole } from "@/lib/explore/access.server";
import type { ExploreDestination } from "@/lib/explore/room";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { listOwnedSpaces } from "@/lib/security/ownedSpaces.server";
import { isSpaceTeachingMember } from "@/lib/security/spaceAccess";
import { getSpaceAccess } from "@/lib/security/spaceAccess.server";
import { isParentSpaceKind } from "@/lib/spaceSharing";

export const runtime = "nodejs";

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private,no-store" } });
}

export async function GET(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return reply({ error: "unauthenticated" }, 401);
  if (new URL(req.url).search) return reply({ error: "invalid_input" }, 400);
  try {
    const { auth, db } = getAdmin();
    const actor = await auth.verifyIdToken(token, true);
    const uid = actor.uid;
    const profile = await db.doc(`users/${uid}`).get();
    if (actor.firebase.sign_in_provider === "anonymous" || profile.get("role") !== "teacher") {
      return reply({ error: "forbidden" }, 403);
    }
    const [owned, memberships] = await Promise.all([
      listOwnedSpaces(db, uid),
      db.collection("spaceMembers").where("uid", "==", uid)
        .select("spaceId", "role", "staffRole", "status", "active", "archived").get(),
    ]);
    const ownedIds = new Set(owned.map(row => row.id));
    const sharedIds = memberships.docs.flatMap(member => {
      const data = member.data();
      const id = data.spaceId;
      return typeof id === "string" && /^[a-zA-Z0-9_-]{1,160}$/.test(id)
        && member.id === `${id}_${uid}` && !ownedIds.has(id) && isSpaceTeachingMember(data) ? [id] : [];
    });
    const shared = await Promise.all(sharedIds.map(async id => {
      const access = await getSpaceAccess(db, id, uid, undefined, actor);
      return access.space && exploreRoomRole(access) === "teacher" ? [{ id, data: access.space }] : [];
    }));
    const spaces: ExploreDestination[] = [...owned, ...shared.flat()].flatMap(({ id, data }) => {
      if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id) || data.deletedAt || isParentSpaceKind(data.kind) || exploreReadOnly(data)) return [];
      const title = data.name ?? data.title;
      return [{ id, title: typeof title === "string" && title.trim() ? title : id }];
    });
    return reply({ spaces });
  } catch (error) {
    return reply({ error: "unavailable" }, accountErrorStatus(error) ?? 503);
  }
}
