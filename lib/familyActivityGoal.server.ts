import "server-only";

import type { DecodedIdToken } from "firebase-admin/auth";
import { Timestamp, type Firestore, type Transaction } from "firebase-admin/firestore";
import type { NextRequest } from "next/server";
import { FamilyAccessError, requireFamilyDevice, requireFamilyOwner } from "@/lib/familyDevice.server";
import { FAMILY_GOAL_TARGET_LIMIT, FAMILY_GOAL_TITLE_LIMIT, type FamilyActivityGoal } from "@/lib/familyActivityGoal";
import { assertActiveProfile } from "@/lib/security/accountAccess.server";
import { isSpaceRoomArchived, isSpaceRoomClosed } from "@/lib/spaceRoomClosure";

type GoalDocumentName = "personalGoal" | "jointGoal";

export function isFamilyGoalRevision(value: unknown): value is string {
    return typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
}

export function familyGoalDetails(data: Record<string, unknown>) {
    const title = typeof data.title === "string" ? data.title.trim().replace(/\s+/g, " ") : "";
    const { target } = data;
    if (!title || title.length > FAMILY_GOAL_TITLE_LIMIT || typeof target !== "number"
        || !Number.isInteger(target) || target < 1 || target > FAMILY_GOAL_TARGET_LIMIT) return null;
    return { title, target };
}

export function readFamilyActivityGoal(data: Record<string, unknown>): FamilyActivityGoal {
    const details = familyGoalDetails(data);
    const { done, revision, status } = data;
    if (!details || typeof done !== "number" || !Number.isInteger(done) || done < 0 || done > details.target
        || !isFamilyGoalRevision(revision) || (status !== "active" && status !== "completed" && status !== "ended")
        || (status === "completed" && done !== details.target)) {
        throw new FamilyAccessError(503, "goal_unavailable");
    }
    return { ...details, done, revision, status };
}

export function supportsFamilyActivityGoals(room: Record<string, unknown>) {
    // Family rooms are private by default (isOpen is false).
    return room.kind === "family" && room.schoolId == null && !isSpaceRoomClosed(room) && !isSpaceRoomArchived(room);
}

function assertGoalRoom(room: Record<string, unknown>, parent: boolean) {
    if (!supportsFamilyActivityGoals(room)) {
        throw parent ? new FamilyAccessError(403, "parent_required") : new FamilyAccessError(401, "device_required");
    }
}

export function activityGoalRoomCreatedAt(createdAt: unknown) {
    // Application data survives export/import, which can assign a new system createTime.
    return createdAt instanceof Timestamp ? createdAt : null;
}

export function boundActivityGoalData(data: Record<string, unknown> | undefined, ownerUid: string, roomCreatedAt: Timestamp | null) {
    if (!data || data.ownerUid !== ownerUid) return undefined;
    const sameRoom = roomCreatedAt
        ? data.roomCreatedAt instanceof Timestamp && roomCreatedAt.isEqual(data.roomCreatedAt)
        : data.roomCreatedAt === null;
    return sameRoom ? data : undefined;
}

async function readBoundGoalDocument(tx: Transaction, db: Firestore, spaceId: string, ownerUid: string, name: GoalDocumentName) {
    const roomRef = db.doc(`spaces/${spaceId}`);
    // Keep activity goals in the private childAccess collection, apart from assignment goals and device grants.
    const ref = roomRef.collection("childAccess").doc(name);
    const [room, snapshot] = await tx.getAll(roomRef, ref);
    if (!room.exists) throw new FamilyAccessError(404, "room_unavailable");
    const roomCreatedAt = activityGoalRoomCreatedAt(room.get("createdAt"));
    const data = boundActivityGoalData(snapshot.data(), ownerUid, roomCreatedAt);
    return { data, ref, roomCreatedAt, ownerUid };
}

export async function readParentActivityGoalDocument(tx: Transaction, db: Firestore, spaceId: string, decoded: DecodedIdToken, name: GoalDocumentName) {
    const owner = await requireFamilyOwner(db, spaceId, decoded.uid, tx);
    if (!owner) throw new FamilyAccessError(403, "parent_required");
    assertActiveProfile(owner.profile, decoded);
    assertGoalRoom(owner.room, true);
    return readBoundGoalDocument(tx, db, spaceId, decoded.uid, name);
}

export async function readChildActivityGoalDocument(tx: Transaction, db: Firestore, spaceId: string, req: NextRequest, name: GoalDocumentName) {
    const access = await requireFamilyDevice(req, db, spaceId, tx);
    assertGoalRoom(access.room, false);
    const state = await readBoundGoalDocument(tx, db, spaceId, access.ownerUid, name);
    if (access.device.expiresAt <= Date.now()) throw new FamilyAccessError(401, "device_required");
    return state;
}
