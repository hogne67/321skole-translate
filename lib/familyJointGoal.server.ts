import "server-only";

import { randomUUID } from "node:crypto";
import { FieldValue, type Transaction } from "firebase-admin/firestore";
import type { NextRequest } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { FamilyAccessError, assertFamilyId, familyRequestBody, verifyFamilyParentSignIn } from "@/lib/familyDevice.server";
import {
    boundActivityGoalData, familyGoalDetails, isFamilyGoalRevision,
    readChildActivityGoalDocument, readFamilyActivityGoal, readParentActivityGoalDocument,
} from "@/lib/familyActivityGoal.server";
import { JOINT_ASSIGNMENT_GOAL_DOC, readJointAssignmentGoal } from "@/lib/familyJointAssignmentGoal.server";
import type {
    AssignmentFamilyJointGoal, ChildJointGoalChange, FamilyJointGoal, ManualFamilyJointGoal, ParentJointGoalChange,
} from "@/lib/familyJointGoal";

function parentChange(body: Record<string, unknown>): ParentJointGoalChange {
    const { action, revision, registrationId, mode } = body;
    const keys = Object.keys(body).length;
    const validRevision = isFamilyGoalRevision(revision);
    const validMode = (mode === undefined && keys === 4) || ((mode === "manual" || mode === "assignments") && keys === 5);
    if (action === "create" && validMode && (revision === null || validRevision)) {
        const details = familyGoalDetails(body);
        if (details) return { action, revision, ...details, mode };
    }
    if (validRevision) {
        if (action === "end" && keys === 2) return { action, revision };
        if ((action === "confirm" || action === "reject") && keys === 3 && isFamilyGoalRevision(registrationId)) {
            return { action, revision, registrationId };
        }
    }
    throw new FamilyAccessError(400, "invalid_request");
}

function childChange(body: Record<string, unknown>): ChildJointGoalChange {
    const { action, revision } = body;
    if (action === "record" && isFamilyGoalRevision(revision) && Object.keys(body).length === 2) {
        return { action, revision };
    }
    throw new FamilyAccessError(400, "invalid_request");
}

function readManualJointGoal(data: Record<string, unknown>): ManualFamilyJointGoal {
    const goal = readFamilyActivityGoal(data);
    const { registration } = data;
    if (registration === null && goal.done === 0) return { ...goal, registration };
    if (registration && typeof registration === "object" && "id" in registration && "status" in registration
        && isFamilyGoalRevision(registration.id)) {
        const { id, status } = registration;
        if ((status === "pending" && goal.status === "active" && goal.done < goal.target)
            || (status === "confirmed" && goal.done > 0)
            || (status === "rejected" && goal.status !== "completed")) {
            return { ...goal, registration: { id, status } };
        }
    }
    throw new FamilyAccessError(503, "goal_unavailable");
}

type GoalDocument = Awaited<ReturnType<typeof readChildActivityGoalDocument>>;

async function currentJointGoal(tx: Transaction, { ref, data, ownerUid, roomCreatedAt }: GoalDocument) {
    if (data) return readManualJointGoal(data);
    const snapshot = await tx.get(ref.parent.doc(JOINT_ASSIGNMENT_GOAL_DOC));
    const stored = boundActivityGoalData(snapshot.data(), ownerUid, roomCreatedAt);
    return stored ? readJointAssignmentGoal(stored).goal : null;
}

function changeJointGoal(tx: Transaction, { ref, ownerUid, roomCreatedAt }: GoalDocument, goal: FamilyJointGoal | null,
    change: ParentJointGoalChange | ChildJointGoalChange) {
    if (change.revision !== (goal?.revision ?? null)
        || ("registrationId" in change && goal?.registration?.id !== change.registrationId)) {
        return { goal, error: "goal_conflict" as const };
    }

    const revision = randomUUID();
    const automaticRef = ref.parent.doc(JOINT_ASSIGNMENT_GOAL_DOC);
    const binding = { ownerUid, roomCreatedAt };
    if (change.action === "create" && goal?.status !== "active" && change.mode === "assignments") {
        const { title, target } = change;
        const next: AssignmentFamilyJointGoal = { title, target, revision, status: "active", done: 0, mode: "assignments", registration: null };
        tx.set(automaticRef, { title, target, revision, status: "active", done: 0,
            startedAt: FieldValue.serverTimestamp(), countedAssignmentIds: [], ...binding });
        if (goal && goal.mode !== "assignments") tx.delete(ref);
        return { goal: next };
    }
    if (goal?.mode === "assignments" && change.action !== "create") {
        if (goal.status !== "active" || change.action !== "end") throw new FamilyAccessError(409, "invalid_goal_change");
        tx.update(automaticRef, { status: "ended", revision });
        return { goal: { ...goal, status: "ended" as const, revision } };
    }

    let next: ManualFamilyJointGoal | undefined;
    if (change.action === "create" && goal?.status !== "active") {
        next = { title: change.title, target: change.target, revision, status: "active", done: 0, registration: null };
        if (goal?.mode === "assignments") tx.delete(automaticRef);
    } else if (goal?.status === "active" && goal.mode !== "assignments") {
        const { registration } = goal;
        const current = { ...goal, revision };
        if (registration?.status === "pending") {
            if (change.action === "reject") next = { ...current, registration: { ...registration, status: "rejected" } };
            if (change.action === "confirm") {
                const done = goal.done + 1;
                next = {
                    ...current, done, status: done === goal.target ? "completed" : "active",
                    registration: { ...registration, status: "confirmed" },
                };
            }
        } else {
            if (change.action === "end") next = { ...current, status: "ended" };
            if (change.action === "record" && goal.done < goal.target) {
                next = { ...current, registration: { id: revision, status: "pending" } };
            }
        }
    }
    if (!next) throw new FamilyAccessError(409, "invalid_goal_change");

    // The decision and counter share a transaction, with both the goal revision and the exact registration checked above.
    tx.set(ref, { ...next, ...binding });
    return { goal: next };
}

export async function parentJointGoal(req: NextRequest, spaceId: string) {
    assertFamilyId(spaceId);
    const { db, decoded } = await verifyFamilyParentSignIn(req);
    const change = req.method === "POST" ? parentChange(await familyRequestBody(req, 1024)) : null;
    return db.runTransaction(async (tx) => {
        const state = await readParentActivityGoalDocument(tx, db, spaceId, decoded, "jointGoal");
        const goal = await currentJointGoal(tx, state);
        return change ? changeJointGoal(tx, state, goal, change) : { goal };
    });
}

export async function childJointGoal(req: NextRequest, spaceId: string) {
    const { db } = getAdmin();
    const change = req.method === "POST" ? childChange(await familyRequestBody(req, 1024)) : null;
    return db.runTransaction(async (tx) => {
        const state = await readChildActivityGoalDocument(tx, db, spaceId, req, "jointGoal");
        const goal = await currentJointGoal(tx, state);
        return change ? changeJointGoal(tx, state, goal, change) : { goal };
    });
}
