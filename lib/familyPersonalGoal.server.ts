import "server-only";

import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { FamilyAccessError, assertFamilyId, familyRequestBody, verifyFamilyParentSignIn } from "@/lib/familyDevice.server";
import {
    familyGoalDetails, isFamilyGoalRevision, readChildActivityGoalDocument, readFamilyActivityGoal, readParentActivityGoalDocument,
} from "@/lib/familyActivityGoal.server";
import type { FamilyPersonalGoal, PersonalGoalChange } from "@/lib/familyPersonalGoal";

function parseChange(body: Record<string, unknown>): PersonalGoalChange {
    const { action, revision, reading } = body;
    const validRevision = isFamilyGoalRevision(revision);
    if (action === "create" || action === "edit") {
        const values = familyGoalDetails(body);
        if (values && (reading === undefined || typeof reading === "boolean")
            && Object.keys(body).length === (reading === undefined ? 4 : 5)) {
            const settings = { ...values, ...(reading === undefined ? {} : { reading }) };
            if (action === "create" && (revision === null || validRevision)) return { action, revision, ...settings };
            if (action === "edit" && validRevision) return { action, revision, ...settings };
        }
    } else if (validRevision && (action === "record" || action === "complete" || action === "end")
        && Object.keys(body).length === 2) {
        return { action, revision };
    }
    throw new FamilyAccessError(400, "invalid_request");
}

function readPersonalGoal(data: Record<string, unknown> | undefined): FamilyPersonalGoal | null {
    if (!data) return null;
    const goal = readFamilyActivityGoal(data);
    return data.reading === true ? { ...goal, reading: true } : goal;
}

function applyChange(goal: FamilyPersonalGoal | null, change: PersonalGoalChange, revision: string): FamilyPersonalGoal {
    if (change.action === "create" && goal?.status !== "active") {
        const next: FamilyPersonalGoal = { title: change.title, target: change.target, revision, done: 0, status: "active" };
        if (change.reading) next.reading = true;
        return next;
    }
    if (goal?.status === "active") {
        const next = { ...goal, revision };
        if (change.action === "edit" && change.target >= goal.done) {
            if (change.reading === true) next.reading = true;
            if (change.reading === false) delete next.reading;
            return { ...next, title: change.title, target: change.target };
        }
        if (change.action === "record" && goal.done < goal.target) {
            const done = goal.done + 1;
            return { ...next, done, status: goal.reading && done === goal.target ? "completed" : "active" };
        }
        if (change.action === "complete" && goal.done === goal.target) return { ...next, status: "completed" };
        if (change.action === "end") return { ...next, status: "ended" };
    }
    throw new FamilyAccessError(409, "invalid_goal_change");
}

export async function readParentPersonalGoal(req: NextRequest, spaceId: string) {
    assertFamilyId(spaceId);
    const { db, decoded } = await verifyFamilyParentSignIn(req);
    return db.runTransaction(async (tx) => {
        const { data } = await readParentActivityGoalDocument(tx, db, spaceId, decoded, "personalGoal");
        return { goal: readPersonalGoal(data) };
    });
}

export async function readChildPersonalGoal(req: NextRequest, spaceId: string) {
    const { db } = getAdmin();
    return db.runTransaction(async (tx) => {
        const { data } = await readChildActivityGoalDocument(tx, db, spaceId, req, "personalGoal");
        return { goal: readPersonalGoal(data) };
    });
}

export async function changeChildPersonalGoal(req: NextRequest, spaceId: string) {
    const change = parseChange(await familyRequestBody(req, 1024));
    const { db } = getAdmin();
    const revision = randomUUID();
    return db.runTransaction(async (tx) => {
        const { data, ref, roomCreatedAt, ownerUid } = await readChildActivityGoalDocument(tx, db, spaceId, req, "personalGoal");
        const goal = readPersonalGoal(data);
        // The same revision can succeed at most once, even if two devices are writing or a response was lost.
        if (change.revision !== (goal?.revision ?? null)) return { goal, error: "goal_conflict" as const };
        const next = applyChange(goal, change, revision);
        tx.set(ref, { ...next, ownerUid, roomCreatedAt });
        return { goal: next };
    });
}
