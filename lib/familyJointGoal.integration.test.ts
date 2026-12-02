import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { after, before, mock, test } from "node:test";
import { assertFails, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore, Timestamp, Transaction } from "firebase-admin/firestore";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { NextRequest } from "next/server";
import * as child from "../app/api/child/rooms/[spaceId]/joint-goal/route";
import * as assignment from "../app/api/child/rooms/[spaceId]/assignments/[assignmentId]/route";
import * as parent from "../app/api/parent/spaces/[spaceId]/joint-goal/route";
import * as deviceAccess from "../app/api/parent/spaces/[spaceId]/child-access/route";
import { POST as connect } from "../app/api/child/rooms/[spaceId]/connect/route";
import type { FamilyJointGoal } from "./familyJointGoal";
import { changeSpaceDeletion } from "./spaceDeletion.server";

const projectId = "demo-joint-goal-" + randomUUID().slice(0, 10);
const app = initializeApp({ projectId });
const db = getFirestore(app);
const context = (spaceId: string) => ({ params: Promise.resolve({ spaceId }) });

before(async () => {
    assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:18198", "Isolated local emulator required");
    mock.method(getAuth(app), "verifyIdToken", async (uid: string) => ({
        uid, auth_time: 500, firebase: { sign_in_provider: "password" },
    }));
    await Promise.all([
        db.doc("users/parent-a").set({ role: "parent" }),
        db.doc("users/parent-b").set({ role: "parent" }),
        db.doc("users/school-teacher").set({ role: "teacher", schoolId: "school-a" }),
        db.doc("users/school-pupil").set({ role: "student", schoolId: "school-b" }),
    ]);
});

after(async () => {
    mock.restoreAll();
    await db.terminate();
    await deleteApp(app);
});

function request({ uid, cookie, body, origin }: { uid?: string; cookie?: string; body?: object; origin?: string } = {}) {
    return new NextRequest("http://localhost:3321/api/synthetic-joint-goal", {
        method: body ? "POST" : "GET",
        headers: {
            ...(uid ? { Authorization: "Bearer " + uid } : {}),
            ...(cookie ? { Cookie: cookie } : {}),
            ...(body ? { "Content-Type": "application/json" } : {}),
            ...(origin ? { Origin: origin } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    });
}

async function provision(spaceId: string, fields: Record<string, unknown> = {}) {
    const room = db.doc(`spaces/${spaceId}`);
    await room.set({ ownerId: "parent-a", kind: "family", isOpen: false, title: "Our family room", ...fields });
    return room;
}

async function openDevice(spaceId: string, uid = "parent-a") {
    const invite = await deviceAccess.POST(request({ uid, body: { action: "invite" } }), context(spaceId));
    assert.equal(invite.status, 200);
    const { secret } = await invite.json();
    const opened = await connect(request({ body: { secret } }), context(spaceId));
    assert.equal(opened.status, 200);
    const cookie = opened.headers.get("set-cookie")?.split(";")[0];
    assert.ok(cookie);
    return cookie;
}

function parentIn(spaceId: string, uid = "parent-a") {
    return {
        view: () => parent.GET(request({ uid }), context(spaceId)),
        change: (body: object) => parent.POST(request({ uid, body }), context(spaceId)),
    };
}

function childIn(spaceId: string, cookie: string) {
    return {
        view: () => child.GET(request({ cookie }), context(spaceId)),
        change: (body: object) => child.POST(request({ cookie, body }), context(spaceId)),
    };
}

async function goalIn(response: Response): Promise<FamilyJointGoal> {
    assert.equal(response.status, 200, await response.clone().text());
    assert.match(response.headers.get("cache-control") ?? "", /private, no-store/);
    const { goal } = await response.json();
    assert.ok(goal);
    return goal;
}

function decide(goal: FamilyJointGoal, action: "confirm" | "reject") {
    assert.equal(goal.registration?.status, "pending");
    return { action, revision: goal.revision, registrationId: goal.registration.id };
}

const newGoal = { action: "create", revision: null, title: "Read together", target: 3 };
const newAssignmentGoal = { ...newGoal, title: "Hand in our family assignments", mode: "assignments" };

async function addAssignment(spaceId: string, assignmentId: string) {
    await db.doc(`spaces/${spaceId}/lessons/${assignmentId}`).set({
        title: "Family reading", tasks: [{ id: "open", type: "open", prompt: "What happened?" }],
    });
}

function assignmentContext(spaceId: string, assignmentId: string) {
    return { params: Promise.resolve({ spaceId, assignmentId }) };
}

async function saveWork(spaceId: string, assignmentId: string, cookie: string, status = "submitted") {
    const details = assignmentContext(spaceId, assignmentId);
    const opened = await assignment.GET(request({ cookie }), details);
    assert.equal(opened.status, 200, await opened.clone().text());
    const { revision } = await opened.json();
    return assignment.POST(request({ cookie, body: { status, revision, answers: { open: "Our answer" }, childSelfReport: {} } }), details);
}

function workCopies(spaceId: string, assignmentId: string, uid = "parent-a") {
    const id = `${spaceId}_${assignmentId}_${uid}`;
    return [db.doc(`spaces/${spaceId}/lessons/${assignmentId}/submissions/${id}`), db.doc(`spaceSubmissions/${id}`)];
}

test("the child reports activities and both roles count only parent-confirmed activities", async () => {
    const spaceId = "joint-flow";
    const room = await provision(spaceId);
    const owner = parentIn(spaceId);
    const device = childIn(spaceId, await openDevice(spaceId));
    const otherDevice = childIn(spaceId, await openDevice(spaceId));
    assert.deepEqual(await (await device.view()).json(), { goal: null });
    assert.deepEqual(await (await owner.view()).json(), { goal: null });

    let goal = await goalIn(await owner.change({ ...newGoal, title: "  Read   together " }));
    assert.deepEqual(goal, { revision: goal.revision, title: "Read together", target: 3, done: 0, status: "active", registration: null });
    assert.deepEqual(await goalIn(await device.view()), goal);

    for (let done = 0; done < 3; done++) {
        const pending = await goalIn(await device.change({ action: "record", revision: goal.revision }));
        assert.equal(pending.done, done);
        assert.equal(pending.registration?.status, "pending");
        assert.deepEqual(await goalIn(await owner.view()), pending);
        assert.deepEqual(await goalIn(await otherDevice.view()), pending);
        goal = await goalIn(await owner.change(decide(pending, "confirm")));
        assert.equal(goal.done, done + 1);
        assert.equal(goal.registration?.status, "confirmed");
        assert.deepEqual(await goalIn(await otherDevice.view()), goal);
    }

    assert.equal(goal.status, "completed");
    assert.deepEqual(await goalIn(await device.view()), goal);
    assert.equal((await device.change({ action: "record", revision: goal.revision })).status, 409);
    assert.deepEqual((await room.collection("childAccess").doc("jointGoal").get()).data(), {
        ...goal, ownerUid: "parent-a", roomCreatedAt: null,
    });
    assert.equal((await room.collection("goals").get()).size, 0);
    assert.equal((await room.collection("childAccess").doc("personalGoal").get()).exists, false);
});

test("simultaneous reports and repeated confirmations can succeed at most once", async () => {
    const spaceId = "joint-concurrent";
    await provision(spaceId);
    const owner = parentIn(spaceId);
    const firstDevice = childIn(spaceId, await openDevice(spaceId));
    const secondDevice = childIn(spaceId, await openDevice(spaceId));
    const goal = await goalIn(await owner.change(newGoal));
    const record = { action: "record", revision: goal.revision };
    const reports = await Promise.all([firstDevice.change(record), secondDevice.change(record)]);
    assert.deepEqual(reports.map((response) => response.status).sort(), [200, 409]);
    const pending = await goalIn(reports.find((response) => response.ok)!);
    assert.equal(pending.done, 0);
    assert.deepEqual(await reports.find((response) => response.status === 409)!.json(), { goal: pending, error: "goal_conflict" });
    assert.equal((await secondDevice.change({ ...record, revision: pending.revision })).status, 409);

    const approval = decide(pending, "confirm");
    const responses = await Promise.all([owner.change(approval), owner.change(approval)]);
    assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409]);
    const confirmed = await goalIn(responses.find((response) => response.ok)!);
    assert.equal(confirmed.done, 1);
    assert.equal((await owner.change(approval)).status, 409);
    assert.equal((await owner.change({ ...approval, revision: confirmed.revision })).status, 409);
    assert.deepEqual(await goalIn(await firstDevice.view()), confirmed);
    assert.deepEqual(await goalIn(await secondDevice.view()), confirmed);
});

test("declining leaves progress alone and a stale action cannot decide a newer registration or goal", async () => {
    const spaceId = "joint-stale";
    await provision(spaceId);
    const owner = parentIn(spaceId);
    const device = childIn(spaceId, await openDevice(spaceId));
    const goal = await goalIn(await owner.change(newGoal));
    assert.equal((await owner.change({ ...newGoal, revision: goal.revision })).status, 409);

    const first = await goalIn(await device.change({ action: "record", revision: goal.revision }));
    assert.equal((await owner.change({ action: "end", revision: first.revision })).status, 409);
    const oldApproval = decide(first, "confirm");
    const declined = await goalIn(await owner.change(decide(first, "reject")));
    assert.equal(declined.registration?.status, "rejected");
    assert.equal(declined.done, 0);
    assert.deepEqual(await goalIn(await device.view()), declined);
    const newer = await goalIn(await device.change({ action: "record", revision: declined.revision }));
    assert.notEqual(newer.registration?.id, oldApproval.registrationId);
    for (const stale of [oldApproval, { ...oldApproval, revision: newer.revision }]) {
        const response = await owner.change(stale);
        assert.equal(response.status, 409);
        assert.deepEqual(await response.json(), { goal: newer, error: "goal_conflict" });
    }

    const approved = await goalIn(await owner.change(decide(newer, "confirm")));
    assert.equal(approved.done, 1);
    const ended = await goalIn(await owner.change({ action: "end", revision: approved.revision }));
    assert.equal(ended.status, "ended");
    assert.equal(ended.done, 1);
    assert.equal((await owner.change(newGoal)).status, 409);
    const replacement = await goalIn(await owner.change({ ...newGoal, revision: ended.revision, title: "Draw together" }));
    assert.equal(replacement.registration, null);
    assert.equal(replacement.done, 0);
    const previousGoalDecision = await owner.change(decide(newer, "reject"));
    assert.equal(previousGoalDecision.status, 409);
    assert.deepEqual(await previousGoalDecision.json(), { goal: replacement, error: "goal_conflict" });
    assert.deepEqual(await goalIn(await device.view()), replacement);
});

test("only a validated child report and an owner decision can change the joint goal", async () => {
    const spaceId = "joint-validation";
    await provision(spaceId);
    const owner = parentIn(spaceId);
    const cookie = await openDevice(spaceId);
    const device = childIn(spaceId, cookie);
    for (const invalid of [{ title: "  " }, { title: "x".repeat(101) }, { target: 0 }, { target: 101 },
        { target: 1.5 }, { target: "3" }, { registration: {} }, { done: 2 }, { revision: "bad" }]) {
        assert.equal((await owner.change({ ...newGoal, ...invalid })).status, 400);
    }
    assert.equal((await owner.change({ ...newGoal, title: "x".repeat(1200) })).status, 413);
    assert.equal((await device.change(newGoal)).status, 400);
    const goal = await goalIn(await owner.change(newGoal));
    assert.equal((await owner.change({ action: "record", revision: goal.revision })).status, 400);
    assert.equal((await device.change({ action: "record", revision: goal.revision, done: 3 })).status, 400);
    const pending = await goalIn(await device.change({ action: "record", revision: goal.revision }));
    const approval = decide(pending, "confirm");
    assert.equal((await device.change(approval)).status, 400);
    assert.equal((await device.change(decide(pending, "reject"))).status, 400);
    assert.equal((await device.change({ action: "end", revision: pending.revision })).status, 400);
    assert.equal((await parent.POST(request({ cookie, body: approval }), context(spaceId))).status, 401);
    assert.equal((await parent.POST(request({ uid: "parent-a", body: approval, origin: "https://example.invalid" }), context(spaceId))).status, 403);
    assert.deepEqual(await goalIn(await owner.view()), pending);
});

test("wrong families, school accounts and direct Firestore clients cannot access a joint goal", async (t) => {
    const spaceId = "joint-private";
    const otherId = "joint-other";
    await Promise.all([
        provision(spaceId),
        provision(otherId, { ownerId: "parent-b" }),
        provision("joint-school", { ownerId: "school-teacher", kind: "class", schoolId: "school-a" }),
        provision("joint-group", { kind: "parent_group", isOpen: true }),
    ]);
    const ownCookie = await openDevice(spaceId);
    const otherCookie = await openDevice(otherId, "parent-b");
    const owner = parentIn(spaceId);
    const created = await goalIn(await owner.change(newGoal));
    const pending = await goalIn(await childIn(spaceId, ownCookie).change({ action: "record", revision: created.revision }));
    const approval = decide(pending, "confirm");
    for (const uid of ["parent-b", "school-teacher", "school-pupil"]) {
        const wrongAccount = parentIn(spaceId, uid);
        assert.equal((await wrongAccount.view()).status, 403);
        assert.equal((await wrongAccount.change(approval)).status, 403);
    }
    assert.equal((await parentIn("joint-school", "school-teacher").view()).status, 403);
    assert.equal((await parentIn("joint-group").change(newGoal)).status, 403);
    assert.equal((await childIn(spaceId, otherCookie).view()).status, 401);
    assert.equal((await childIn(otherId, ownCookie).change({ action: "record", revision: pending.revision })).status, 401);
    assert.deepEqual(await (await childIn(otherId, otherCookie).view()).json(), { goal: null });
    assert.deepEqual(await goalIn(await owner.view()), pending);

    const environment = await initializeTestEnvironment({
        projectId,
        firestore: { host: "127.0.0.1", port: 18198, rules: await readFile("firestore.rules", "utf8") },
    });
    t.after(() => environment.cleanup());
    const firestore = environment.authenticatedContext("parent-a").firestore();
    const ref = doc(firestore, "spaces", spaceId, "childAccess", "jointGoal");
    await assertFails(getDoc(ref));
    await assertFails(setDoc(ref, { ...pending, done: 3 }));
});

test("expired or revoked devices cannot read or report for a joint goal", async () => {
    const spaceId = "joint-expiry";
    const room = await provision(spaceId);
    const expired = await openDevice(spaceId);
    const revoked = await openDevice(spaceId);
    const goal = await goalIn(await parentIn(spaceId).change(newGoal));
    const config = room.collection("childAccess").doc("config");
    const devices = (await config.get()).get("devices");
    assert.equal((await deviceAccess.POST(request({
        uid: "parent-a", body: { action: "revoke", deviceId: devices[1].id },
    }), context(spaceId))).status, 200);
    await config.update({ devices: [{ ...devices[0], expiresAt: 1 }] });
    for (const cookie of [expired, revoked]) {
        const device = childIn(spaceId, cookie);
        assert.equal((await device.view()).status, 401);
        assert.equal((await device.change({ action: "record", revision: goal.revision })).status, 401);
    }
    const renewed = childIn(spaceId, await openDevice(spaceId));
    assert.deepEqual(await goalIn(await renewed.view()), goal);
});

test("a joint goal follows its family room through soft deletion and is removed by recursive deletion", async () => {
    const spaceId = "joint-lifecycle";
    const room = await provision(spaceId, { createdAt: new Date(10_000) });
    const owner = parentIn(spaceId);
    const device = childIn(spaceId, await openDevice(spaceId));
    const goal = await goalIn(await owner.change(newGoal));
    const pending = await goalIn(await device.change({ action: "record", revision: goal.revision }));
    await room.update({ schoolId: "school-a" });
    assert.equal((await owner.change(decide(pending, "confirm"))).status, 403);
    assert.equal((await device.view()).status, 401);
    await room.update({ schoolId: null, roomClosed: true });
    assert.equal((await owner.view()).status, 403);
    assert.equal((await device.view()).status, 401);
    await room.update({ roomClosed: false });

    await changeSpaceDeletion(db, spaceId, "parent-a", "delete");
    assert.equal((await owner.view()).status, 403);
    assert.equal((await device.view()).status, 401);
    await changeSpaceDeletion(db, spaceId, "parent-a", "restore");
    assert.deepEqual(await goalIn(await device.view()), pending);
    const document = room.collection("childAccess").doc("jointGoal");
    assert.ok((await document.get()).exists);
    await db.recursiveDelete(room);
    assert.equal((await document.get()).exists, false);
});

test("an automatic goal counts only first verified deliveries within its own family and goal period", async () => {
    const spaceId = "assignment-goal-scope";
    const otherId = "assignment-goal-foreign";
    const room = await provision(spaceId);
    await provision(otherId, { ownerId: "parent-b" });
    await Promise.all([addAssignment(spaceId, "earlier"), addAssignment(spaceId, "same-id"), addAssignment(otherId, "same-id")]);
    const cookie = await openDevice(spaceId);
    const otherCookie = await openDevice(otherId, "parent-b");
    const owner = parentIn(spaceId);
    assert.equal((await saveWork(spaceId, "earlier", cookie)).status, 200);

    assert.equal((await owner.change({ ...newAssignmentGoal, mode: "unexpected" })).status, 400);
    const goal = await goalIn(await owner.change(newAssignmentGoal));
    assert.deepEqual(goal, { revision: goal.revision, title: newAssignmentGoal.title, target: 3, done: 0,
        status: "active", mode: "assignments", registration: null });
    const childView = childIn(spaceId, cookie);
    assert.deepEqual(await goalIn(await childView.view()), goal);
    assert.equal((await childView.change({ action: "record", revision: goal.revision })).status, 409);
    assert.equal((await owner.change({ action: "confirm", revision: goal.revision, registrationId: randomUUID() })).status, 409);
    assert.equal((await room.collection("childAccess").doc("jointGoal").get()).exists, false);

    assert.equal((await saveWork(spaceId, "same-id", cookie, "draft")).status, 200);
    assert.equal((await saveWork(otherId, "same-id", otherCookie)).status, 200);
    assert.deepEqual(await goalIn(await owner.view()), goal);

    const copies = workCopies(spaceId, "earlier");
    for (let repetition = 0; repetition < 2; repetition++) {
        await Promise.all(copies.map((ref) => ref.update({ status: "draft" })));
        assert.equal((await saveWork(spaceId, "earlier", cookie)).status, 200);
        assert.equal((await goalIn(await owner.view())).done, 0);
    }

    assert.equal((await saveWork(spaceId, "same-id", cookie)).status, 200);
    const counted = await goalIn(await owner.view());
    assert.equal(counted.done, 1);
    assert.equal(counted.registration, null);
    assert.deepEqual(await goalIn(await childView.view()), counted);
    assert.deepEqual(await Promise.all(workCopies(spaceId, "same-id").map(async (ref) => (await ref.get()).get("status"))),
        ["submitted", "submitted"]);
    const stored = (await room.collection("childAccess").doc("jointAssignmentGoal").get()).data();
    assert.ok(stored?.startedAt instanceof Timestamp);
    assert.deepEqual(stored?.countedAssignmentIds, ["same-id"]);
    assert.equal(stored?.registration, undefined);
    assert.equal((await parentIn(spaceId, "parent-b").view()).status, 403);
    assert.equal((await childIn(spaceId, otherCookie).view()).status, 401);
});

test("an automatic goal deduplicates simultaneous deliveries and retains progress on reopening and archiving", async () => {
    const spaceId = "assignment-goal-concurrency";
    const room = await provision(spaceId);
    await Promise.all(["first", "second", "third"].map((id) => addAssignment(spaceId, id)));
    const owner = parentIn(spaceId);
    const first = await openDevice(spaceId);
    const second = await openDevice(spaceId);
    await goalIn(await owner.change(newAssignmentGoal));
    const body = { status: "submitted", revision: null, answers: { open: "Our answer" }, childSelfReport: {} };
    const details = assignmentContext(spaceId, "first");
    const sameDelivery = (cookie: string) => assignment.POST(request({ cookie, body }), details);
    const same = await Promise.all([sameDelivery(first), sameDelivery(second)]);
    assert.deepEqual(same.map((response) => response.status).sort(), [200, 409]);
    assert.equal((await sameDelivery(second)).status, 409);
    assert.equal((await goalIn(await owner.view())).done, 1);

    // Preserve the recorded count even if the assignment is reopened and both stored timestamps are cleared.
    await Promise.all(workCopies(spaceId, "first").map((ref) =>
        ref.update({ status: "draft", submittedAt: FieldValue.delete() })));
    assert.equal((await saveWork(spaceId, "first", second)).status, 200);
    await room.collection("lessons").doc("first").update({ archived: true, archivedAt: FieldValue.serverTimestamp() });
    assert.equal((await goalIn(await childIn(spaceId, second).view())).done, 1);

    const distinct = await Promise.all([saveWork(spaceId, "second", first), saveWork(spaceId, "third", second)]);
    assert.deepEqual(distinct.map((response) => response.status), [200, 200]);
    const completed = await goalIn(await owner.view());
    assert.equal(completed.done, 3);
    assert.equal(completed.status, "completed");
    assert.deepEqual(await goalIn(await childIn(spaceId, second).view()), completed);
    const stored = await room.collection("childAccess").doc("jointAssignmentGoal").get();
    assert.deepEqual([...stored.get("countedAssignmentIds")].sort(), ["first", "second", "third"]);
});

test("ending an automatic goal freezes progress and replaces only the selected goal type", async () => {
    const spaceId = "assignment-goal-end";
    const room = await provision(spaceId);
    await Promise.all(["first", "second", "third"].map((id) => addAssignment(spaceId, id)));
    const cookie = await openDevice(spaceId);
    const owner = parentIn(spaceId);
    const manual = await goalIn(await owner.change(newGoal));
    const manualEnded = await goalIn(await owner.change({ action: "end", revision: manual.revision }));
    await goalIn(await owner.change({ ...newAssignmentGoal, revision: manualEnded.revision }));
    assert.equal((await room.collection("childAccess").doc("jointGoal").get()).exists, false);
    assert.equal((await saveWork(spaceId, "first", cookie)).status, 200);
    const after = await goalIn(await owner.view());
    const ended = await goalIn(await owner.change({ action: "end", revision: after.revision }));
    assert.equal(ended.done, 1);
    assert.equal(ended.status, "ended");
    assert.equal((await saveWork(spaceId, "second", cookie)).status, 200);
    assert.deepEqual(await goalIn(await owner.view()), ended);
    const next = await goalIn(await owner.change({ ...newGoal, revision: ended.revision, mode: "manual" }));
    assert.equal(next.mode, undefined);
    assert.equal((await room.collection("childAccess").doc("jointAssignmentGoal").get()).exists, false);
    assert.equal((await saveWork(spaceId, "third", cookie)).status, 200);
    assert.deepEqual(await goalIn(await owner.view()), next);
    const pending = await goalIn(await childIn(spaceId, cookie).change({ action: "record", revision: next.revision }));
    assert.equal((await goalIn(await owner.change(decide(pending, "confirm")))).done, 1);
});

test("an invalid or unavailable optional goal cannot block saving family work", async (t) => {
    const spaceId = "assignment-goal-optional";
    const room = await provision(spaceId);
    await Promise.all(["invalid", "unavailable"].map((id) => addAssignment(spaceId, id)));
    const cookie = await openDevice(spaceId);
    const owner = parentIn(spaceId);
    await goalIn(await owner.change(newAssignmentGoal));
    const ref = room.collection("childAccess").doc("jointAssignmentGoal");
    await ref.update({ countedAssignmentIds: ["inconsistent"] });
    assert.equal((await saveWork(spaceId, "invalid", cookie)).status, 200);
    assert.equal((await owner.view()).status, 503);
    assert.equal((await workCopies(spaceId, "invalid")[0].get()).get("status"), "submitted");

    await ref.update({ countedAssignmentIds: [] });
    const get = Transaction.prototype.get;
    let unavailableReads = 0;
    const temporarilyUnavailable = t.mock.method(Transaction.prototype, "get", function (this: Transaction, target: { path?: string }) {
        if (target.path === ref.path) {
            unavailableReads++;
            throw new Error("Synthetic optional goal read failure");
        }
        return Reflect.apply(get, this, [target]);
    });
    assert.equal((await saveWork(spaceId, "unavailable", cookie)).status, 200);
    temporarilyUnavailable.mock.restore();
    assert.ok(unavailableReads > 0);
    assert.equal((await workCopies(spaceId, "unavailable")[1].get()).get("status"), "submitted");
    assert.equal((await goalIn(await owner.view())).done, 0);
});

test("a manual goal from the previous build takes precedence over dormant automatic progress", async () => {
    const spaceId = "assignment-goal-rollback";
    const room = await provision(spaceId);
    await addAssignment(spaceId, "while-manual");
    const cookie = await openDevice(spaceId);
    const owner = parentIn(spaceId);
    await goalIn(await owner.change(newAssignmentGoal));

    const manual = {
        title: "Read together", target: 2, done: 0, revision: randomUUID(), status: "active", registration: null,
    };
    await room.collection("childAccess").doc("jointGoal").set({ ...manual, ownerUid: "parent-a", roomCreatedAt: null });
    assert.deepEqual(await goalIn(await owner.view()), manual);
    assert.equal((await saveWork(spaceId, "while-manual", cookie)).status, 200);
    const automatic = room.collection("childAccess").doc("jointAssignmentGoal");
    assert.equal((await automatic.get()).get("done"), 0);
    assert.deepEqual(await goalIn(await childIn(spaceId, cookie).view()), manual);
    await db.recursiveDelete(room);
    assert.equal((await automatic.get()).exists, false);
});
