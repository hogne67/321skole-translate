import "server-only";

import { randomUUID } from "node:crypto";
import { Timestamp, type Firestore, type Transaction } from "firebase-admin/firestore";
import {
    activityGoalRoomCreatedAt, boundActivityGoalData, readFamilyActivityGoal, supportsFamilyActivityGoals,
} from "@/lib/familyActivityGoal.server";
import { FamilyAccessError } from "@/lib/familyDevice.server";
import type { AssignmentFamilyJointGoal } from "@/lib/familyJointGoal";

export const JOINT_ASSIGNMENT_GOAL_DOC = "jointAssignmentGoal";

export function readJointAssignmentGoal(data: Record<string, unknown>) {
    const progress = readFamilyActivityGoal(data);
    const { startedAt, countedAssignmentIds } = data;
    if (!(startedAt instanceof Timestamp) || !Array.isArray(countedAssignmentIds)
        || countedAssignmentIds.length !== progress.done || new Set(countedAssignmentIds).size !== progress.done
        || !countedAssignmentIds.every((id): id is string => typeof id === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(id))
        || (progress.status === "completed") !== (progress.done === progress.target)) {
        throw new FamilyAccessError(503, "goal_unavailable");
    }
    const goal: AssignmentFamilyJointGoal = { ...progress, mode: "assignments", registration: null };
    return { goal, startedAt, countedAssignmentIds };
}

type FamilyDelivery = {
    spaceId: string;
    assignmentId: string;
    ownerUid: string;
    room: Record<string, unknown>;
    previouslySubmitted: boolean;
};

// Called only from the verified child-device submission transaction, after the assignment is checked.
export async function countJointAssignmentDelivery(tx: Transaction, db: Firestore, delivery: FamilyDelivery) {
    const { room, spaceId, ownerUid, assignmentId, previouslySubmitted } = delivery;
    if (previouslySubmitted || !supportsFamilyActivityGoals(room)) return false;

    const roomCreatedAt = activityGoalRoomCreatedAt(room.createdAt);
    const collection = db.collection(`spaces/${spaceId}/childAccess`);
    const ref = collection.doc(JOINT_ASSIGNMENT_GOAL_DOC);
    const snapshot = await tx.get(ref);
    const data = boundActivityGoalData(snapshot.data(), ownerUid, roomCreatedAt);
    if (!data) return false;
    // A manual goal may have been created on the previous app version while the automatic goal was hidden.
    if (boundActivityGoalData((await tx.get(collection.doc("jointGoal"))).data(), ownerUid, roomCreatedAt)) return false;

    const { goal, startedAt, countedAssignmentIds } = readJointAssignmentGoal(data);
    // An active goal read in this transaction predates the delivery commit.
    if (goal.status !== "active" || countedAssignmentIds.includes(assignmentId)
        || startedAt.toMillis() > snapshot.readTime.toMillis()) return false;

    const done = goal.done + 1;
    tx.update(ref, {
        done,
        status: done === goal.target ? "completed" : "active",
        revision: randomUUID(),
        countedAssignmentIds: [...countedAssignmentIds, assignmentId],
    });
    return true;
}
