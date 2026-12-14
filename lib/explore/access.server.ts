import "server-only";
import { createHash } from "node:crypto";
import { isSpaceRoomArchived, isSpaceRoomClosed } from "@/lib/spaceRoomClosure";
import { isParentSpaceKind } from "@/lib/spaceSharing";
import type { getSpaceAccess } from "@/lib/security/spaceAccess.server";

export function exploreSubmissionId(spaceId: string, activityId: string, uid: string) {
  return createHash("sha256").update(JSON.stringify([spaceId, activityId, uid])).digest("hex");
}

export function exploreRoomRole(access: Awaited<ReturnType<typeof getSpaceAccess>>) {
  const { space } = access;
  if (!space || space.deletedAt || isParentSpaceKind(space.kind)) return null;
  if (access.canTeach) return "teacher";
  if (access.active && access.member?.role === "student") return "student";
  return null;
}

export function exploreReadOnly(space: Record<string, unknown>) {
  return isSpaceRoomClosed(space) || isSpaceRoomArchived(space) || space.archived === true || space.status === "archived";
}
