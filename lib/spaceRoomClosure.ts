import { isParentSpaceKind } from "./spaceSharing";

type RoomClosureState = {
  archived?: unknown;
  deletedAt?: unknown;
  isOpen?: unknown;
  kind?: unknown;
  roomArchived?: unknown;
  roomClosed?: unknown;
  status?: unknown;
};

export function isSpaceRoomClosed(space: unknown): boolean {
  return typeof space === "object" && space !== null && "roomClosed" in space && space.roomClosed === true;
}

export function isSpaceRoomArchived(space: unknown): boolean {
  return typeof space === "object" && space !== null && "roomArchived" in space && space.roomArchived === true;
}

function supportsRoomLifecycle(space: RoomClosureState | undefined): space is RoomClosureState {
  return !!space && !space.deletedAt && space.archived !== true && space.status !== "archived"
    && !isParentSpaceKind(space.kind);
}

export function canChangeSpaceRoomClosure(space: RoomClosureState | undefined): boolean {
  return supportsRoomLifecycle(space) && !isSpaceRoomArchived(space)
    && (space.isOpen === true || isSpaceRoomClosed(space));
}

export function canChangeSpaceRoomArchive(space: RoomClosureState | undefined): boolean {
  return supportsRoomLifecycle(space) && isSpaceRoomClosed(space);
}
