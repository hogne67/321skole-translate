import { isParentSpaceKind } from "./spaceSharing";

type RoomClosureState = {
  archived?: unknown;
  deletedAt?: unknown;
  isOpen?: unknown;
  kind?: unknown;
  roomClosed?: unknown;
  status?: unknown;
};

export function isSpaceRoomClosed(space: unknown): boolean {
  return typeof space === "object" && space !== null && "roomClosed" in space && space.roomClosed === true;
}

export function canChangeSpaceRoomClosure(space: RoomClosureState | undefined): boolean {
  return !!space && !space.deletedAt && space.archived !== true && space.status !== "archived"
    && !isParentSpaceKind(space.kind) && (space.isOpen === true || isSpaceRoomClosed(space));
}
