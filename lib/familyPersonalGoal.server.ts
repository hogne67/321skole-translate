import "server-only";

import { randomUUID } from "node:crypto";
import { Timestamp, type Firestore, type Transaction } from "firebase-admin/firestore";
import type { NextRequest } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import {
    FamilyAccessError, assertFamilyId, familyRequestBody, requireFamilyDevice, requireFamilyOwner, verifyFamilyParentSignIn,
} from "@/lib/familyDevice.server";
import {
    PERSONAL_GOAL_TARGET_LIMIT, PERSONAL_GOAL_TITLE_LIMIT, type FamilyPersonalGoal, type PersonalGoalChange,
} from "@/lib/familyPersonalGoal";
import { assertActiveProfile } from "@/lib/security/accountAccess.server";
import { isSpaceRoomArchived, isSpaceRoomClosed } from "@/lib/spaceRoomClosure";

const revisionPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

function goalDetails(data: Record<string, unknown>) {
    const title = typeof data.title === "string" ? data.title.trim().replace(/\s+/g, " ") : "";
    const { target } = data;
    if (!title || title.length > PERSONAL_GOAL_TITLE_LIMIT || typeof target !== "number"
        || !Number.isInteger(target) || target < 1 || target > PERSONAL_GOAL_TARGET_LIMIT) return null;
    return { title, target };
}

function parseChange(body: Record<string, unknown>): PersonalGoalChange {
    const { action, revision } = body;
    const validRevision = typeof revision === "string" && revisionPattern.test(revision);
    if (action === "create" || action === "edit") {
        const values = goalDetails(body);
        if (values && Object.keys(body).length === 4) {
            if (action === "create" && (revision === null || validRevision)) return { action, revision, ...values };
            if (action === "edit" && validRevision) return { action, revision, ...values };
        }
    } else if (validRevision && (action === "record" || action === "complete" || action === "end")
        && Object.keys(body).length === 2) {
        return { action, revision };
    }
    throw new FamilyAccessError(400, "invalid_request");
}

function assertGoalRoom(room: Record<string, unknown>, parent: boolean) {
    // Family rooms are private by default (isOpen is false).
    if (room.schoolId != null || isSpaceRoomClosed(room) || isSpaceRoomArchived(room)) {
        throw parent ? new FamilyAccessError(403, "parent_required") : new FamilyAccessError(401, "device_required");
    }
}

async function readGoal(tx: Transaction, db: Firestore, spaceId: string, ownerUid: string) {
    const roomRef = db.doc(`spaces/${spaceId}`);
    // Use the private childAccess collection, apart from client-writable assignment goals and the replaceable grants document.
    const ref = roomRef.collection("childAccess").doc("personalGoal");
    const [room, snapshot] = await tx.getAll(roomRef, ref);
    if (!room.exists) throw new FamilyAccessError(404, "room_unavailable");
    // Application data survives export/import, which can assign a new system createTime.
    const createdAt = room.get("createdAt");
    const roomCreatedAt = createdAt instanceof Timestamp ? createdAt : null;
    const data = snapshot.data();
    const sameRoom = roomCreatedAt
        ? data?.roomCreatedAt instanceof Timestamp && roomCreatedAt.isEqual(data.roomCreatedAt)
        : data?.roomCreatedAt === null;
    if (!data || data.ownerUid !== ownerUid || !sameRoom) {
        return { goal: null, ref, roomCreatedAt };
    }

    const details = goalDetails(data);
    const { done, revision, status } = data;
    if (!details || typeof done !== "number" || !Number.isInteger(done) || done < 0 || done > details.target
        || typeof revision !== "string" || !revisionPattern.test(revision)
        || (status !== "active" && status !== "completed" && status !== "ended")
        || (status === "completed" && done !== details.target)) {
        throw new FamilyAccessError(503, "goal_unavailable");
    }
    const goal: FamilyPersonalGoal = { ...details, done, revision, status };
    return { goal, ref, roomCreatedAt };
}

async function readChildGoalState(req: NextRequest, db: Firestore, spaceId: string, tx: Transaction) {
    const access = await requireFamilyDevice(req, db, spaceId, tx);
    assertGoalRoom(access.room, false);
    const state = await readGoal(tx, db, spaceId, access.ownerUid);
    if (access.device.expiresAt <= Date.now()) throw new FamilyAccessError(401, "device_required");
    return { ...state, ownerUid: access.ownerUid };
}

function applyChange(goal: FamilyPersonalGoal | null, change: PersonalGoalChange, revision: string): FamilyPersonalGoal {
    if (change.action === "create" && goal?.status !== "active") {
        return { title: change.title, target: change.target, revision, done: 0, status: "active" };
    }
    if (goal?.status === "active") {
        const next = { ...goal, revision };
        if (change.action === "edit" && change.target >= goal.done) {
            return { ...next, title: change.title, target: change.target };
        }
        if (change.action === "record" && goal.done < goal.target) return { ...next, done: goal.done + 1 };
        if (change.action === "complete" && goal.done === goal.target) return { ...next, status: "completed" };
        if (change.action === "end") return { ...next, status: "ended" };
    }
    throw new FamilyAccessError(409, "invalid_goal_change");
}

export async function readParentPersonalGoal(req: NextRequest, spaceId: string) {
    assertFamilyId(spaceId);
    const { db, decoded } = await verifyFamilyParentSignIn(req);
    return db.runTransaction(async (tx) => {
        const owner = await requireFamilyOwner(db, spaceId, decoded.uid, tx);
        if (!owner) throw new FamilyAccessError(403, "parent_required");
        assertActiveProfile(owner.profile, decoded);
        assertGoalRoom(owner.room, true);
        const { goal } = await readGoal(tx, db, spaceId, decoded.uid);
        return { goal };
    });
}

export async function readChildPersonalGoal(req: NextRequest, spaceId: string) {
    const { db } = getAdmin();
    return db.runTransaction(async (tx) => {
        const { goal } = await readChildGoalState(req, db, spaceId, tx);
        return { goal };
    });
}

export async function changeChildPersonalGoal(req: NextRequest, spaceId: string) {
    const change = parseChange(await familyRequestBody(req, 1024));
    const { db } = getAdmin();
    const revision = randomUUID();
    return db.runTransaction(async (tx) => {
        const { goal, ref, roomCreatedAt, ownerUid } = await readChildGoalState(req, db, spaceId, tx);
        // The same revision can succeed at most once, even if two devices are writing or a response was lost.
        if (change.revision !== (goal?.revision ?? null)) return { goal, error: "goal_conflict" as const };
        const next = applyChange(goal, change, revision);
        tx.set(ref, { ...next, ownerUid, roomCreatedAt });
        return { goal: next };
    });
}
