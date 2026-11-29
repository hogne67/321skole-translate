import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { getSpaceAccess } from "@/lib/security/spaceAccess.server";
import { canChangeSpaceRoomArchive, canChangeSpaceRoomClosure, isSpaceRoomArchived, isSpaceRoomClosed } from "@/lib/spaceRoomClosure";

export const runtime = "nodejs";

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ spaceId: string }> }) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) return json({ error: "unauthorized" }, 401);
  const { spaceId } = await params;
  if (!spaceId || spaceId.includes("/") || spaceId.length > 150) return json({ error: "invalid_request" }, 400);
  const body = await request.json().catch(() => null);
  const action = body?.action;
  if (action !== "close" && action !== "reopen" && action !== "archive" && action !== "unarchive") {
    return json({ error: "invalid_request" }, 400);
  }

  try {
    const { auth, db } = getAdmin();
    const actor = await auth.verifyIdToken(token, true);
    if (actor.firebase?.sign_in_provider === "anonymous") return json({ error: "owner_only" }, 403);
    const result = await db.runTransaction(async tx => {
      const { space, owner } = await getSpaceAccess(db, spaceId, actor.uid, tx, actor);
      if (!space) return { error: "room_unavailable", status: 404 } as const;
      if (!owner) return { error: "owner_only", status: 403 } as const;
      const spaceRef = db.doc(`spaces/${spaceId}`);
      if (action === "archive" || action === "unarchive") {
        if (!canChangeSpaceRoomArchive(space)) return { error: "room_must_be_closed", status: 409 } as const;
        const roomArchived = action === "archive";
        if (roomArchived !== isSpaceRoomArchived(space)) {
          tx.update(spaceRef, {
            roomArchived: roomArchived ? true : FieldValue.delete(),
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
        return { ok: true, roomClosed: true, roomArchived } as const;
      }
      if (isSpaceRoomArchived(space)) return { error: "room_archived", status: 409 } as const;
      if (!canChangeSpaceRoomClosure(space)) return { error: "room_unavailable", status: 409 } as const;
      const roomClosed = action === "close";
      if (isSpaceRoomClosed(space) !== roomClosed) {
        tx.update(spaceRef, {
          roomClosed: roomClosed ? true : FieldValue.delete(),
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      return { ok: true, roomClosed } as const;
    });
    return "error" in result ? json({ error: result.error }, result.status) : json(result);
  } catch (error) {
    const status = accountErrorStatus(error) ?? 503;
    return json({ error: status === 401 ? "unauthorized" : status === 403 ? "owner_only" : "unavailable" }, status);
  }
}
