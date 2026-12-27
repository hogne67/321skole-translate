import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { after, before, mock, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { deleteField, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { NextRequest } from "next/server";
import * as access from "../app/api/parent/spaces/[spaceId]/child-access/route";
import * as goals from "../app/api/parent/spaces/[spaceId]/goals/route";
import * as parentPersonalGoal from "../app/api/parent/spaces/[spaceId]/personal-goal/route";
import * as greetingStatus from "../app/api/parent/spaces/[spaceId]/assignments/[assignmentId]/greeting-status/route";
import * as connect from "../app/api/child/rooms/[spaceId]/connect/route";
import * as room from "../app/api/child/rooms/[spaceId]/route";
import * as childPersonalGoal from "../app/api/child/rooms/[spaceId]/personal-goal/route";
import * as assignment from "../app/api/child/rooms/[spaceId]/assignments/[assignmentId]/route";
import * as greeting from "../app/api/child/rooms/[spaceId]/assignments/[assignmentId]/greeting/route";
import * as feedbackRead from "../app/api/child/rooms/[spaceId]/assignments/[assignmentId]/feedback-read/route";
import * as feedbackReply from "../app/api/child/rooms/[spaceId]/assignments/[assignmentId]/feedback-reply/route";
import * as speech from "../app/api/child/rooms/[spaceId]/assignments/[assignmentId]/speech/route";
import * as followUp from "../app/api/parent/follow-up/route";
import { FAMILY_DEVICE_NAME_MAX_LENGTH, type FamilyDeviceStatus, type FamilyRoomData } from "./familyDevice";
import type { FamilyPersonalGoal } from "./familyPersonalGoal";
import type { ParentFollowUpData } from "./parentFeedback";
import { changeSpaceDeletion } from "./spaceDeletion.server";

const app = initializeApp({ projectId: "demo-family-" + randomUUID().slice(0, 12) });
const db = getFirestore(app);
const context = (spaceId: string, assignmentId = "reading") => ({ params: Promise.resolve({ spaceId, assignmentId }) });

before(async () => {
    assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:18198", "Isolated local emulator required");
    mock.method(getAuth(app), "verifyIdToken", async (uid: string) => ({
        uid,
        auth_time: 500,
        firebase: { sign_in_provider: "password" },
    }));
    await Promise.all([
        db.doc("users/owner").set({ role: "parent" }),
        db.doc("users/other").set({ role: "parent" }),
        db.doc("users/teacher").set({ role: "teacher" }),
    ]);
});

after(async () => {
    mock.restoreAll();
    await db.terminate();
    await deleteApp(app);
});

function request({ body, bearer, cookie, origin, host, method }: { body?: object; bearer?: string; cookie?: string; origin?: string; host?: string; method?: string } = {}) {
    return new NextRequest("http://localhost:3321/api/family-device-test", {
        method: method ?? (body ? "POST" : "GET"),
        headers: {
            ...(body ? { "Content-Type": "application/json" } : {}),
            ...(bearer ? { Authorization: "Bearer " + bearer } : {}),
            ...(cookie ? { Cookie: cookie } : {}),
            ...(origin ? { Origin: origin } : {}),
            ...(host ? { Host: host } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    });
}

async function provision(spaceId: string) {
    await db.doc(`spaces/${spaceId}`).set({ ownerId: "owner", kind: "family", isOpen: false, title: "Reading room" });
}

async function invite(spaceId: string, bearer = "owner") {
    const response = await access.POST(request({ bearer, body: { action: "invite" } }), context(spaceId));
    assert.equal(response.status, 200);
    const issued = await response.json();
    assert.ok(issued.inviteExpiresAt > Date.now());
    assert.match(issued.secret, /^[\w-]{43}$/);
    return issued.secret as string;
}

async function redeem(spaceId: string, secret: string) {
    return connect.POST(request({ body: { secret } }), context(spaceId));
}

async function deviceStatus(spaceId: string) {
    const response = await access.GET(request({ bearer: "owner" }), context(spaceId));
    assert.equal(response.status, 200);
    return await response.json() as FamilyDeviceStatus;
}

async function deviceRoom(spaceId: string, cookie: string) {
    const response = await room.GET(request({ cookie }), context(spaceId));
    assert.equal(response.status, 200);
    return await response.json() as FamilyRoomData;
}

function sessionCookie(response: Response, spaceId: string) {
    const cookie = response.headers.get("set-cookie") ?? "";
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Strict/i);
    assert.ok(cookie.includes(`Path=/api/child/rooms/${spaceId};`));
    return cookie.split(";")[0];
}

async function personalGoalResponse(response: Response): Promise<FamilyPersonalGoal> {
    assert.equal(response.status, 200, await response.clone().text());
    assert.match(response.headers.get("cache-control") ?? "", /private, no-store/);
    const { goal } = await response.json();
    assert.ok(goal);
    return goal;
}

test("a one-time link grants an independent device session scoped to its room and removes no existing work", async () => {
    const spaceId = "reading-room";
    await Promise.all([provision(spaceId), provision("another-room")]);
    const lesson = db.doc(`spaces/${spaceId}/lessons/reading`);
    const work = lesson.collection("submissions").doc(`${spaceId}_reading_owner`);
    const index = db.doc(`spaceSubmissions/${work.id}`);
    await Promise.all([
        lesson.set({
            title: "Read and answer",
            tasks: [{ id: "open", type: "open", prompt: "What happened?" }, {
                id: "choice", type: "mcq", options: ["Rain", "Sun"], correctAnswer: "Rain",
            }],
            ownerId: "author-internal",
            sourceId: "unpublished-source",
        }),
        db.doc(`spaces/${spaceId}/lessons/hidden`).set({ title: "Hidden", archived: true }),
        db.doc(`spaces/${spaceId}/goals/goal`).set({ title: "Complete a task", description: "This week", status: "active", targetCount: 1 }),
        work.set({ uid: "owner", answers: { open: "Already saved" }, status: "draft", internalNote: "Private field", createdAt: new Date(1) }),
        lesson.collection("parentReviews").doc("owner").set({ uid: "owner", comment: "From home", stars: 4, internal: "private" }),
    ]);
    assert.equal((await room.GET(request(), context(spaceId))).status, 401);
    assert.equal((await access.POST(request({ bearer: "other", body: { action: "invite" } }), context(spaceId))).status, 403);
    const secret = await invite(spaceId);
    const attempts = await Promise.all([redeem(spaceId, secret), redeem(spaceId, secret)]);
    assert.deepEqual(attempts.map((response) => response.status).sort(), [200, 401]);
    const cookie = sessionCookie(attempts.find((response) => response.ok)!, spaceId);
    const config = db.doc(`spaces/${spaceId}/childAccess/config`);
    assert.ok(!JSON.stringify((await config.get()).data()).includes(cookie.split("=")[1]));
    assert.equal((await room.GET(request({ cookie }), context("another-room"))).status, 401);
    assert.equal((await access.GET(request({ cookie }), context(spaceId))).status, 401);
    assert.equal((await assignment.GET(request({ cookie }), context(spaceId, "hidden"))).status, 404);

    const home = await (await room.GET(request({ cookie }), context(spaceId))).json();
    assert.equal(home.room.title, "Reading room");
    assert.deepEqual(home.device, { number: 1, expiresAt: (await deviceStatus(spaceId)).devices[0].expiresAt });
    assert.equal(home.goals[0].data.title, "Complete a task");
    assert.equal(home.goals[0].done, 0);
    assert.deepEqual(home.assignments.map(({ id }: { id: string }) => id), ["reading"]);
    assert.equal(home.assignments[0].hasParentFeedback, true);
    assert.equal(home.assignments[0].progress.status, "draft");
    const opened = await (await assignment.GET(request({ cookie }), context(spaceId))).json();
    assert.equal(opened.submission.answers.open, "Already saved");
    assert.deepEqual(opened.parentReview, { comment: "From home", stars: 4 });
    for (const hidden of ["correctAnswer", "author-internal", "unpublished-source", "internalNote", "Private field"]) {
        assert.ok(!JSON.stringify(opened).includes(hidden));
    }

    const secondCookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const body = { revision: opened.revision, status: "draft", answers: { open: "Saved on another device" }, childSelfReport: {} };
    const draft = await assignment.POST(request({ cookie, body }), context(spaceId));
    assert.equal(draft.status, 200, await draft.clone().text());
    const edited = await draft.json();
    assert.equal(edited.submission.answers.open, body.answers.open);
    const conflicting = await assignment.POST(request({ cookie: secondCookie, body }), context(spaceId));
    assert.equal(conflicting.status, 409);
    assert.equal((await conflicting.json()).error, "work_conflict");
    const delivered = await assignment.POST(request({
        cookie: secondCookie,
        body: {
            revision: edited.revision, status: "submitted",
            answers: { open: "My answer", choice: "Rain", another: "discard me" },
            childSelfReport: { readAloud: true, comment: "I read it", private: "discard me" },
            uid: "other", auto: { score: 999 },
        },
    }), context(spaceId));
    assert.equal(delivered.status, 200, await delivered.clone().text());
    const result = await delivered.json();
    assert.equal(result.submission.status, "submitted");
    assert.equal(result.submission.auto.score, 1);
    assert.deepEqual(result.submission.answers, { open: "My answer", choice: "Rain" });
    assert.equal(result.submission.childSelfReport.readAloud, true);
    assert.equal((await work.get()).get("uid"), "owner");
    assert.equal((await index.get()).get("status"), "submitted");
    assert.equal((await index.get()).get("createdAt").toMillis(), 1);
    const refreshed = await (await room.GET(request({ cookie }), context(spaceId))).json();
    assert.equal(refreshed.goals[0].done, 1);
    assert.equal((await assignment.POST(request({ cookie, body }), context(spaceId))).status, 409);
    assert.equal((await speech.POST(request({ cookie, body: { mode: "task", taskIndex: 999, text: "arbitrary text" } }), context(spaceId))).status, 400);

    const status = await (await access.GET(request({ bearer: "owner" }), context(spaceId))).json();
    assert.equal(status.devices.length, 2);
    assert.equal(status.inviteExpiresAt, null);
    assert.ok(status.devices.every((device: object) => !Object.hasOwn(device, "digest")));
    const revoked = await access.POST(request({ bearer: "owner", body: { action: "revoke", deviceId: status.devices[0].id } }), context(spaceId));
    assert.equal(revoked.status, 200);
    assert.equal((await room.GET(request({ cookie }), context(spaceId))).status, 401);
    assert.equal((await assignment.GET(request({ cookie: secondCookie }), context(spaceId))).status, 200);
    assert.deepEqual((await deviceRoom(spaceId, secondCookie)).device, { number: 1, expiresAt: (await deviceStatus(spaceId)).devices[0].expiresAt });
});

test("legacy family speech checks access and returns 410 without provider calls or quota", async (t) => {
    const spaceId = "legacy-speech";
    await Promise.all([provision(spaceId), provision("other-speech-room")]);
    const lesson = db.doc(`spaces/${spaceId}/lessons/reading`);
    await lesson.set({
        title: "Reading", sourceText: "En kort tekst.", language: "nb",
        tasks: [{ id: "choice", type: "mcq", prompt: "Hvilken farge?", options: ["Blå", "Grønn"] }],
    });
    await lesson.collection("submissions").doc(`${spaceId}_reading_owner`).set({
        uid: "owner", status: "submitted", aiFeedback: "Godt jobbet.", answers: { choice: "Blå" },
    });
    const cookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const expiring = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const quota = db.collection("ttsUsage");
    assert.equal((await quota.get()).empty, true);
    const provider = t.mock.method(globalThis, "fetch", async () => {
        throw new Error("Unexpected provider call");
    });
    const text = { mode: "text" };
    for (const body of [text, { mode: "task", taskIndex: 0 }, { mode: "option", taskIndex: 0, optionIndex: 1 }, { mode: "feedback" }]) {
        const response = await speech.POST(request({ cookie, body }), context(spaceId));
        assert.equal(response.status, 410);
        assert.equal(response.headers.get("cache-control"), "private, no-store");
        assert.deepEqual(await response.json(), { error: "CLIENT_UPDATE_REQUIRED" });
    }
    assert.equal((await speech.POST(request({ body: text }), context(spaceId))).status, 401);
    assert.equal((await speech.POST(request({ cookie, body: text, origin: "https://other.invalid" }), context(spaceId))).status, 403);
    assert.equal((await speech.POST(request({ cookie, body: text }), context("other-speech-room"))).status, 401);
    assert.equal((await speech.POST(request({ cookie, body: text }), context(spaceId, "missing"))).status, 404);
    await lesson.update({ archived: true });
    assert.equal((await speech.POST(request({ cookie, body: text }), context(spaceId))).status, 404);
    await lesson.update({ archived: false });
    const { devices } = await deviceStatus(spaceId);
    const revoke = await access.POST(request({
        bearer: "owner", body: { action: "revoke", deviceId: devices[0].id },
    }), context(spaceId));
    assert.equal(revoke.status, 200);
    assert.equal((await speech.POST(request({ cookie, body: text }), context(spaceId))).status, 401);
    const config = db.doc(`spaces/${spaceId}/childAccess/config`);
    const [remaining] = (await config.get()).get("devices");
    await config.update({ devices: [{ ...remaining, expiresAt: 1 }] });
    assert.equal((await speech.POST(request({ cookie: expiring, body: text }), context(spaceId))).status, 401);
    assert.equal(provider.mock.callCount(), 0);
    assert.equal((await quota.get()).empty, true);
});

test("an invitation transfers the parent's optional name to the device when redeemed", async () => {
    const spaceId = "name-before-connection";
    await provision(spaceId);
    const previousSecret = await invite(spaceId);
    const inviteWithName = (name: unknown, bearer = "owner") => access.POST(request({
        bearer, body: { action: "invite", name },
    }), context(spaceId));

    const issued = await inviteWithName("  Nettbrettet   hjemme  ");
    assert.equal(issued.status, 200);
    const { secret, ...pending } = await issued.json();
    assert.match(secret, /^[\w-]{43}$/);
    assert.ok(pending.inviteExpiresAt > Date.now());
    assert.deepEqual(pending, {
        inviteExpiresAt: pending.inviteExpiresAt, inviteName: "Nettbrettet hjemme", devices: [],
    });
    assert.equal((await inviteWithName("Another device", "other")).status, 403);
    assert.equal((await inviteWithName(null)).status, 400);
    assert.equal((await inviteWithName("a".repeat(FAMILY_DEVICE_NAME_MAX_LENGTH + 1))).status, 400);
    assert.deepEqual(await deviceStatus(spaceId), pending);
    assert.equal((await redeem(spaceId, previousSecret)).status, 401);

    const connected = await redeem(spaceId, secret);
    assert.equal(connected.status, 200);
    assert.deepEqual(await connected.json(), { ok: true });
    assert.equal((await redeem(spaceId, secret)).status, 401);
    const status = await deviceStatus(spaceId);
    assert.equal(status.inviteExpiresAt, null);
    assert.equal(status.inviteName, undefined);
    assert.deepEqual(status.devices.map((device) => device.name), ["Nettbrettet hjemme"]);
    const namedRoom = await deviceRoom(spaceId, sessionCookie(connected, spaceId));
    assert.deepEqual(namedRoom.device, { number: 1, name: "Nettbrettet hjemme", expiresAt: status.devices[0].expiresAt });

    const blank = await inviteWithName("  ");
    assert.equal(blank.status, 200);
    const unnamed = await blank.json();
    assert.equal(unnamed.inviteName, undefined);
    const unnamedDevice = await redeem(spaceId, unnamed.secret);
    assert.equal(unnamedDevice.status, 200);
    const unnamedStatus = await deviceStatus(spaceId);
    assert.deepEqual(unnamedStatus.devices.map((device) => device.name), ["Nettbrettet hjemme", undefined]);
    const unnamedRoom = await deviceRoom(spaceId, sessionCookie(unnamedDevice, spaceId));
    assert.deepEqual(unnamedRoom.device, { number: 2, expiresAt: unnamedStatus.devices[1].expiresAt });
    assert.ok(!JSON.stringify(unnamedRoom).includes("Nettbrettet hjemme"));
});

test("a parent can name, rename and clear a linked device without changing its access", async () => {
    const spaceId = "named-device";
    await provision(spaceId);
    const cookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const pendingSecret = await invite(spaceId);
    const status = () => deviceStatus(spaceId);
    const before = await status();
    const device = before.devices[0];
    assert.ok(device);
    assert.equal(device.name, undefined);
    const rename = (name: unknown, bearer?: string) => access.POST(request({
        bearer, cookie, body: { action: "rename", deviceId: device.id, name },
    }), context(spaceId));
    assert.equal((await rename("Private name")).status, 401);
    assert.equal((await rename("Private name", "other")).status, 403);
    assert.equal((await rename(null, "owner")).status, 400);
    assert.equal((await rename("a".repeat(FAMILY_DEVICE_NAME_MAX_LENGTH + 1), "owner")).status, 400);

    const renamed = await rename("  Nettbrettet   hjemme  ", "owner");
    assert.equal(renamed.status, 200);
    const after = await renamed.json();
    assert.deepEqual(after, { ...before, devices: [{ ...device, name: "Nettbrettet hjemme" }] });
    assert.deepEqual(await status(), after);
    assert.deepEqual((await deviceRoom(spaceId, cookie)).device, { number: 1, name: "Nettbrettet hjemme", expiresAt: device.expiresAt });
    assert.equal((await redeem(spaceId, pendingSecret)).status, 200);

    assert.equal((await rename("Nettbrettet på kjøkkenet", "owner")).status, 200);
    const updated = await status();
    assert.equal(updated.devices[0].name, "Nettbrettet på kjøkkenet");
    assert.deepEqual((await deviceRoom(spaceId, cookie)).device, { number: 1, name: "Nettbrettet på kjøkkenet", expiresAt: device.expiresAt });
    assert.ok(updated.devices[1]);
    assert.equal(updated.devices[1].name, undefined);
    assert.equal((await rename("", "owner")).status, 200);
    const { lastUsedAt, ...cleared } = (await status()).devices[0];
    assert.ok(lastUsedAt);
    assert.deepEqual(cleared, device);
    assert.deepEqual((await deviceRoom(spaceId, cookie)).device, { number: 1, expiresAt: device.expiresAt });

    const revoked = await access.POST(request({ bearer: "owner", body: { action: "revoke", deviceId: device.id } }), context(spaceId));
    assert.equal(revoked.status, 200);
    assert.equal((await rename("Nettbrettet", "owner")).status, 404);
    assert.equal((await room.GET(request({ cookie }), context(spaceId))).status, 401);
});

test("device activity records each device's latest minute of use and preserves access changes", async (t) => {
    const spaceId = "device-last-use";
    await provision(spaceId);
    await db.doc(`spaces/${spaceId}/lessons/reading`).set({ title: "Read and answer" });
    let now = Math.ceil(Date.now() / 60_000) * 60_000 + 1000;
    t.mock.method(Date, "now", () => now);

    const firstCookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const secondCookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const pendingSecret = await invite(spaceId);
    const initial = await deviceStatus(spaceId);
    const [first, second] = initial.devices;
    assert.equal(first.lastUsedAt, undefined);
    assert.equal(second.lastUsedAt, undefined);
    assert.equal((await room.GET(request(), context(spaceId))).status, 401);
    assert.deepEqual(await deviceStatus(spaceId), initial);

    now += 1000;
    const childRoom = await deviceRoom(spaceId, firstCookie);
    assert.deepEqual(childRoom.device, { number: 1, expiresAt: first.expiresAt });
    assert.ok(!JSON.stringify(childRoom).includes("lastUsedAt"));
    const firstUse = now;
    const afterOpening = await deviceStatus(spaceId);
    assert.deepEqual(afterOpening.devices, [{ ...first, lastUsedAt: firstUse }, second]);

    now += 1000;
    await deviceRoom(spaceId, firstCookie);
    assert.deepEqual(await deviceStatus(spaceId), afterOpening);

    now += 60_000;
    const [renamed, used] = await Promise.all([
        access.POST(request({ bearer: "owner", body: { action: "rename", deviceId: first.id, name: "Tablet at home" } }), context(spaceId)),
        assignment.GET(request({ cookie: firstCookie }), context(spaceId)),
    ]);
    assert.equal(renamed.status, 200);
    assert.equal(used.status, 200);
    assert.deepEqual((await deviceStatus(spaceId)).devices, [{ ...first, name: "Tablet at home", lastUsedAt: now }, second]);
    const firstLastUse = now;
    now += 1000;
    const secondAssignment = await assignment.GET(request({ cookie: secondCookie }), context(spaceId));
    assert.equal(secondAssignment.status, 200);
    const latest = await deviceStatus(spaceId);
    assert.equal(latest.inviteExpiresAt, initial.inviteExpiresAt);
    assert.deepEqual(latest.devices, [
        { ...first, name: "Tablet at home", lastUsedAt: firstLastUse },
        { ...second, lastUsedAt: now },
    ]);
    assert.equal((await redeem(spaceId, pendingSecret)).status, 200);
});

test("a reconnect link renews only the selected device when it is used", async (t) => {
    const spaceId = "renew-device";
    await provision(spaceId);
    let now = Math.ceil(Date.now() / 60_000) * 60_000 + 1000;
    t.mock.method(Date, "now", () => now);
    const oldCookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const otherCookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    await deviceRoom(spaceId, oldCookie);
    const [device, otherDevice] = (await deviceStatus(spaceId)).devices;
    const renew = (bearer = "owner", deviceId = device.id) => access.POST(request({
        bearer, body: { action: "invite", deviceId, name: "Nettbrettet hjemme" },
    }), context(spaceId));

    assert.equal((await renew("other")).status, 403);
    assert.equal((await renew("owner", "unknown-device")).status, 400);
    assert.equal((await renew("owner", "f".repeat(24))).status, 404);
    now += 60_000;
    const response = await renew();
    assert.equal(response.status, 200);
    const invitation = await response.json();
    assert.equal(invitation.inviteName, "Nettbrettet hjemme");
    assert.equal(invitation.inviteReplacesDeviceId, device.id);
    assert.deepEqual(invitation.devices, [device, otherDevice]);
    assert.equal((await deviceRoom(spaceId, oldCookie)).device.expiresAt, device.expiresAt);

    const redeemed = await redeem(spaceId, invitation.secret);
    assert.equal(redeemed.status, 200);
    const renewedCookie = sessionCookie(redeemed, spaceId);
    const renewed = await deviceStatus(spaceId);
    assert.equal(renewed.inviteExpiresAt, null);
    assert.equal(renewed.inviteReplacesDeviceId, undefined);
    assert.deepEqual(renewed.devices, [
        { ...device, createdAt: now, expiresAt: device.expiresAt + 60_000, lastUsedAt: now, name: "Nettbrettet hjemme", renewed: true },
        otherDevice,
    ]);
    assert.equal((await room.GET(request({ cookie: oldCookie }), context(spaceId))).status, 401);
    assert.deepEqual((await deviceRoom(spaceId, renewedCookie)).device, { number: 1, name: "Nettbrettet hjemme", expiresAt: renewed.devices[0].expiresAt });
    assert.deepEqual((await deviceRoom(spaceId, otherCookie)).device, { number: 2, expiresAt: otherDevice.expiresAt });

    const pending = await (await renew()).json();
    const revoked = await access.POST(request({ bearer: "owner", body: { action: "revoke", deviceId: device.id } }), context(spaceId));
    assert.equal(revoked.status, 200);
    assert.equal((await redeem(spaceId, pending.secret)).status, 401);
    assert.equal((await room.GET(request({ cookie: renewedCookie }), context(spaceId))).status, 401);
    assert.deepEqual((await deviceRoom(spaceId, otherCookie)).device, { number: 1, expiresAt: otherDevice.expiresAt });
});

test("a new goal shows its reward and counts recent deliveries even after an assignment is archived", async () => {
    const spaceId = "room-with-goal";
    await provision(spaceId);
    const now = Date.now();
    const countFrom = now - 300_000;
    const space = db.doc(`spaces/${spaceId}`);
    const goalId = "reading-goal";
    const submissions = [
        { id: "old", status: "submitted", submittedAt: countFrom - 1 },
        { id: "new", status: "submitted", submittedAt: now },
        { id: "archived", status: "reviewed", submittedAt: now },
        { id: "draft", status: "draft", submittedAt: 0 },
        { id: "extra", status: "submitted", submittedAt: now },
    ];
    await Promise.all([
        space.update({ activeGoalId: goalId }),
        space.collection("goals").doc(goalId).set({
            title: "Finish two assignments",
            kind: "complete_assignments",
            status: "active",
            reward: "Choose a book to read together",
            createdAt: new Date(countFrom),
            countFrom: new Date(countFrom),
            targetCount: 2,
            assignmentIds: ["old", "new", "archived", "draft"],
        }),
        ...submissions.flatMap(({ id, status, submittedAt }) => {
            const lesson = space.collection("lessons").doc(id);
            return [
                lesson.set({ title: id, ...(id === "archived" ? { archived: true, archivedAt: new Date(now) } : {}) }),
                lesson.collection("submissions").doc(`${spaceId}_${id}_owner`).set({
                    uid: "owner", assignmentId: id, spaceId, status, submittedAt, updatedAt: now,
                }),
            ];
        }),
    ]);

    const cookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const response = await room.GET(request({ cookie }), context(spaceId));
    assert.equal(response.status, 200);
    const home = await response.json();
    assert.equal(home.goals[0].data.reward, "Choose a book to read together");
    assert.equal(home.goals[0].done, 2);
    assert.ok(!home.assignments.some(({ id }: { id: string }) => id === "archived"));
});

test("a completed goal keeps its reward when the parent starts another goal", async () => {
    const spaceId = "goal-history";
    await provision(spaceId);
    const space = db.doc(`spaces/${spaceId}`);
    const history = space.collection("goals");
    const lesson = space.collection("lessons").doc("reading");
    const reward = "Choose a book to read together";
    const firstGoal = { title: "Finish the reading assignment", targetCount: 1, reward };
    const createGoal = (body: object, bearer = "owner") => goals.POST(request({ bearer, body }), context(spaceId));
    assert.equal((await goals.POST(request({ body: firstGoal }), context(spaceId))).status, 401);
    assert.equal((await createGoal(firstGoal, "other")).status, 403);
    assert.equal((await createGoal({ ...firstGoal, targetCount: 0 })).status, 400);

    const created = await createGoal(firstGoal);
    assert.equal(created.status, 201);
    const { id: firstId } = await created.json();
    await lesson.set({ title: "Reading", tasks: [{ id: "open", type: "open", prompt: "What happened?" }] });
    const cookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const readGoals = async () => {
        const res = await room.GET(request({ cookie }), context(spaceId));
        assert.equal(res.status, 200);
        return (await res.json()).goals;
    };
    const delivered = await assignment.POST(request({
        cookie, body: { status: "submitted", revision: null, answers: { open: "My answer" }, childSelfReport: {} },
    }), context(spaceId));
    assert.equal(delivered.status, 200);
    assert.equal((await readGoals())[0].data.status, "completed");

    const replacements = await Promise.all([
        createGoal({ title: "Start a second goal", targetCount: 2, reward: "Go to the library" }),
        createGoal({ title: "Start a third goal", targetCount: 2 }),
    ]);
    assert.deepEqual(replacements.map((res) => res.status), [201, 201]);
    const stored = (await history.doc(firstId).get()).data();
    assert.ok(stored);
    assert.equal(stored.status, "completed");
    assert.equal(stored.reward, reward);
    assert.ok(stored.completedAt.toMillis() >= stored.createdAt.toMillis());
    assert.equal((await history.where("status", "==", "active").get()).size, 1);
    const abandoned = await history.where("status", "==", "archived").get();
    assert.equal(abandoned.size, 1);
    assert.equal(abandoned.docs[0].get("completedAt"), null);

    await lesson.delete();
    const visible = await readGoals();
    const completed = visible.find(({ id }: { id: string }) => id === firstId);
    assert.equal(completed.data.status, "completed");
    assert.equal(completed.data.reward, reward);
    assert.equal(visible.find(({ data }: { data: { status: string } }) => data.status === "active").done, 0);
    assert.equal(visible.length, 2);
});

test("the room parent can mark a reached reward as given once, and the child sees it in history", async () => {
    const spaceId = "reward-status";
    await provision(spaceId);
    const space = db.doc(`spaces/${spaceId}`);
    const reward = "Choose a book to read together";
    const created = await goals.POST(request({
        bearer: "owner", body: { title: "Finish a reading assignment", targetCount: 1, reward },
    }), context(spaceId));
    assert.equal(created.status, 201);
    const { id } = await created.json();
    const goalRef = space.collection("goals").doc(id);
    const lesson = space.collection("lessons").doc("reading");
    await lesson.set({ title: "Reading", tasks: [{ id: "open", type: "open", prompt: "What happened?" }] });
    const cookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const mark = (bearer?: string, goalId = id) => goals.PATCH(request({
        bearer, cookie, method: "PATCH", body: { goalId },
    }), context(spaceId));
    assert.equal((await mark()).status, 401);
    assert.equal((await mark("other")).status, 403);
    assert.equal((await goals.GET(request({ bearer: "other" }), context(spaceId))).status, 403);
    assert.equal((await mark("owner")).status, 409);

    await space.collection("goals").doc("no-reward").set({
        title: "Old custom goal", status: "completed", kind: "custom",
    });
    assert.equal((await mark("owner", "no-reward")).status, 409);

    const delivered = await assignment.POST(request({
        cookie, body: { status: "submitted", revision: null, answers: { open: "My answer" }, childSelfReport: {} },
    }), context(spaceId));
    assert.equal(delivered.status, 200);
    const listed = await goals.GET(request({ bearer: "owner" }), context(spaceId));
    assert.equal(listed.status, 200);
    const { goals: available } = await listed.json();
    assert.equal(available.find((goal: { id: string }) => goal.id === id).data.status, "completed");
    assert.equal((await goalRef.get()).get("status"), "active");

    const marks = await Promise.all([mark("owner"), mark("owner")]);
    assert.deepEqual(marks.map((res) => res.status), [200, 200]);
    const [{ rewardGivenAt }, retry] = await Promise.all(marks.map((res) => res.json()));
    assert.equal(typeof rewardGivenAt, "number");
    assert.ok(rewardGivenAt > 0);
    assert.equal(retry.rewardGivenAt, rewardGivenAt);
    const stored = await goalRef.get();
    assert.equal(stored.get("rewardGivenAt").toMillis(), rewardGivenAt);
    assert.equal(stored.get("status"), "completed");

    const next = await goals.POST(request({
        bearer: "owner", body: { title: "Start a new goal", targetCount: 2, reward: "Choose a game" },
    }), context(spaceId));
    assert.equal(next.status, 201);
    await lesson.delete();
    const response = await room.GET(request({ cookie }), context(spaceId));
    assert.equal(response.status, 200);
    const home = await response.json();
    const marked = home.goals.find((goal: { id: string }) => goal.id === id);
    assert.equal(marked.data.reward, reward);
    assert.equal(marked.data.rewardGivenAt, rewardGivenAt);
    assert.equal(home.goals.find((goal: { data: { status: string } }) => goal.data.status === "active").data.rewardGivenAt, undefined);
});

test("a parent can undo the same reward marker twice without clearing a newer one", async () => {
    const spaceId = "reward-undo";
    const goalId = "completed-goal";
    const reward = "Choose a book";
    await provision(spaceId);
    const goal = db.doc(`spaces/${spaceId}/goals/${goalId}`);
    await goal.set({ title: "Read a book", status: "completed", kind: "custom", reward });
    const cookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const change = (body: object, bearer?: string) => goals.PATCH(request({
        bearer, cookie, method: "PATCH", body: { goalId, ...body },
    }), context(spaceId));
    const first = await change({}, "owner");
    assert.equal(first.status, 200);
    const { rewardGivenAt } = await first.json();
    assert.ok(rewardGivenAt > 0);

    // An older client could archive an already completed goal that has no completion date.
    await goal.update({ status: "archived" });
    const undo = { given: false, expectedRewardGivenAt: rewardGivenAt };
    assert.equal((await change(undo)).status, 401);
    assert.equal((await change(undo, "other")).status, 403);
    assert.equal((await change({ given: false }, "owner")).status, 400);
    assert.equal((await goal.get()).get("rewardGivenAt").toMillis(), rewardGivenAt);

    const responses = await Promise.all([change(undo, "owner"), change(undo, "owner")]);
    assert.deepEqual(responses.map((response) => response.status), [200, 200]);
    assert.deepEqual(await Promise.all(responses.map((response) => response.json())), [{ rewardGivenAt: null }, { rewardGivenAt: null }]);
    const stored = await goal.get();
    assert.equal(stored.get("rewardGivenAt"), undefined);
    assert.equal(stored.get("status"), "completed");
    const response = await room.GET(request({ cookie }), context(spaceId));
    assert.equal(response.status, 200);
    const home = await response.json();
    assert.equal(home.goals[0].data.status, "completed");
    assert.equal(home.goals[0].data.reward, reward);
    assert.equal(home.goals[0].data.rewardGivenAt, undefined);

    const givenAgain = await change({ given: true }, "owner");
    assert.equal(givenAgain.status, 200);
    const { rewardGivenAt: later } = await givenAgain.json();
    assert.notEqual(later, rewardGivenAt);
    const staleUndo = await change(undo, "owner");
    assert.equal(staleUndo.status, 409);
    assert.equal((await staleUndo.json()).error, "reward_status_changed");
    assert.equal((await goal.get()).get("rewardGivenAt").toMillis(), later);
});

test("client rules preserve a given reward and reject writing the server's marker", async (t) => {
    const spaceId = "reward-rules";
    await provision(spaceId);
    const projectId = app.options.projectId;
    assert.ok(projectId);
    const env = await initializeTestEnvironment({
        projectId,
        firestore: { host: "127.0.0.1", port: 18198, rules: await readFile("firestore.rules", "utf8") },
    });
    t.after(() => env.cleanup());
    const firestore = env.authenticatedContext("owner").firestore();
    const goal = doc(firestore, "spaces", spaceId, "goals", "sample");
    const now = new Date();
    const data = { title: "Reading", reward: "Choose a book", status: "active", kind: "complete_assignments",
        targetCount: 1, createdByUid: "owner", createdAt: now, updatedAt: now };
    await assertFails(setDoc(goal, { ...data, rewardGivenAt: now }));
    await assertSucceeds(setDoc(goal, data));
    await assertFails(updateDoc(goal, { rewardGivenAt: now }));

    await db.doc(goal.path).update({ rewardGivenAt: now });
    await assertSucceeds(updateDoc(goal, { description: "A short story" }));
    await assertFails(updateDoc(goal, { reward: "A different reward" }));
    await assertFails(updateDoc(goal, { rewardGivenAt: deleteField() }));
    const read = await assertSucceeds(getDoc(goal));
    assert.equal(read.get("rewardGivenAt").toMillis(), now.getTime());
});

test("a legacy goal history counts only work delivered before the goal was replaced", async () => {
    const spaceId = "legacy-goal-history";
    await provision(spaceId);
    const space = db.doc(`spaces/${spaceId}`);
    const endedAt = Date.now() - 60_000;
    const countFrom = endedAt - 180_000;
    const stored = { status: "archived", kind: "complete_assignments", targetCount: 1, updatedAt: new Date(endedAt) };
    const snapshot = (id: string, submittedAt: number) => ({ uid: "owner", spaceId, assignmentId: id, status: "submitted", submittedAt });
    const early = space.collection("lessons").doc("before");
    const late = space.collection("lessons").doc("after");
    await Promise.all([
        space.collection("goals").doc("earlier").set({
            ...stored, countFrom: new Date(countFrom), title: "Finished earlier",
            assignmentIds: ["before"], reward: "Choose a game to play together",
        }),
        space.collection("goals").doc("too-late").set({
            ...stored, title: "Replaced before delivery", assignmentIds: ["after"],
        }),
        space.collection("goals").doc("explicitly-closed").set({
            ...stored, title: "Closed unfinished", assignmentIds: ["before"], completedAt: null,
        }),
        space.collection("goals").doc("recorded").set({
            title: "Completed custom goal", status: "completed", kind: "custom", reward: "Go for a walk",
        }),
        early.set({ archived: true, archivedAt: new Date(endedAt + 1) }),
        late.set({ title: "Later assignment" }),
        early.collection("submissions").doc(`${spaceId}_before_owner`).set(snapshot("before", endedAt - 1)),
        late.collection("submissions").doc(`${spaceId}_after_owner`).set(snapshot("after", endedAt + 1)),
    ]);
    const cookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const response = await room.GET(request({ cookie }), context(spaceId));
    assert.equal(response.status, 200);
    const home = await response.json();
    assert.deepEqual(home.goals.map(({ id }: { id: string }) => id).sort(), ["earlier", "recorded"]);
    assert.equal(home.goals[0].data.status, "completed");
    assert.equal(home.goals[0].data.reward, "Choose a game to play together");
    const marked = await goals.PATCH(request({
        bearer: "owner", method: "PATCH", body: { goalId: "earlier" },
    }), context(spaceId));
    assert.equal(marked.status, 200);
    assert.equal((await space.collection("goals").doc("earlier").get()).get("status"), "completed");
});

test("follow-up spans owned rooms and the child can acknowledge the exact greeting on a linked device", async () => {
    const uid = "follow-up-parent";
    const first = "follow-up-first";
    const second = "follow-up-second";
    const foreign = "follow-up-foreign";
    const archived = "follow-up-archived";
    const revoked = "follow-up-revoked";
    await db.doc(`users/${uid}`).set({ role: "parent" });
    await Promise.all([first, second, foreign, archived, revoked].map((id) => db.doc(`spaces/${id}`).set({
        ownerId: id === foreign ? "other" : uid, kind: "family", isOpen: false, title: id, archived: id === archived,
    })));
    await db.doc(`spaceMembers/${revoked}_${uid}`).set({ uid, spaceId: revoked, active: false, status: "revoked" });

    async function lessonWithWork(spaceId: string, lessonId: string, props: object) {
        const lesson = db.doc(`spaces/${spaceId}/lessons/${lessonId}`);
        await lesson.set({ title: lessonId, archived: lessonId === "hidden" });
        await lesson.collection("submissions").doc(`${spaceId}_${lessonId}_${uid}`).set({
            uid, spaceId, assignmentId: lessonId, status: "submitted", isChildPortal: true, answers: { private: "Not returned" },
            ...props,
        });
        return lesson.collection("parentReviews").doc(uid);
    }

    const [pendingReview, oldReview] = await Promise.all([
        lessonWithWork(first, "pending-first", { submittedAt: new Date(1000) }),
        lessonWithWork(first, "answered-before", { submittedAt: new Date(3000) }),
        lessonWithWork(second, "pending-second", { submittedAt: 2000 }),
        lessonWithWork(second, "draft", { status: "draft" }),
        lessonWithWork(second, "parent-work", { isChildPortal: false }),
        lessonWithWork(second, "hidden", {}),
        lessonWithWork(foreign, "other-familys-work", {}),
        lessonWithWork(archived, "archived-room-work", {}),
        lessonWithWork(revoked, "revoked-room-work", {}),
    ]);
    await oldReview.set({ uid, comment: "Older greeting" });
    async function queue(): Promise<ParentFollowUpData> {
        const response = await followUp.GET(request({ bearer: uid }));
        assert.equal(response.status, 200);
        assert.match(response.headers.get("cache-control") ?? "", /no-store/);
        return response.json();
    }
    assert.equal((await followUp.GET(request())).status, 401);
    assert.equal((await followUp.GET(request({ bearer: "teacher" }))).status, 403);
    const initial = await queue();
    assert.equal(initial.roomCount, 2);
    assert.deepEqual(initial.familyRooms.sort((a, b) => a.spaceId.localeCompare(b.spaceId)), [
        { spaceId: first, title: first },
        { spaceId: second, title: second },
    ]);
    assert.deepEqual(initial.pending.map((item) => item.assignmentId), ["pending-second", "pending-first"]);
    assert.ok(!JSON.stringify(initial).includes("Not returned"));

    const empty = "follow-up-empty";
    await Promise.all([
        db.doc(`spaces/${empty}`).set({ ownerUid: uid, kind: "family", isOpen: false, title: "  ", joinCode: "internal-code" }),
        db.doc("spaces/follow-up-deleted").set({ ownerId: uid, kind: "family", isOpen: false, deletedAt: new Date() }),
        db.doc("spaces/follow-up-closed").set({ ownerId: uid, kind: "family", isOpen: false, roomClosed: true }),
        db.doc("spaces/follow-up-room-archived").set({ ownerId: uid, kind: "family", isOpen: false, roomArchived: true }),
        db.doc("spaces/follow-up-school").set({ ownerId: uid, kind: "family", isOpen: false, schoolId: "other-school" }),
        db.doc("spaces/follow-up-parent-group").set({ ownerId: uid, kind: "parent_group", isOpen: true }),
    ]);
    assert.deepEqual((await queue()).familyRooms.sort((a, b) => a.spaceId.localeCompare(b.spaceId)), [
        { spaceId: empty, title: null },
        { spaceId: first, title: first },
        { spaceId: second, title: second },
    ]);

    const cookie = sessionCookie(await redeem(first, await invite(first, uid)), first);
    const otherDevice = sessionCookie(await redeem(first, await invite(first, uid)), first);
    const details = context(first, "pending-first");
    const roomView = async (session: string) => (await room.GET(request({ cookie: session }), context(first))).json();
    const roomAssignment = async (lessonId: string, session = cookie) => (await roomView(session)).assignments
        .find((item: { id: string }) => item.id === lessonId);
    const openingStatus = () => greetingStatus.GET(request({ bearer: uid }), details);
    assert.equal((await greetingStatus.GET(request({ cookie }), details)).status, 401);
    assert.equal((await greetingStatus.GET(request({ bearer: "other" }), details)).status, 403);
    assert.deepEqual(await (await openingStatus()).json(), { status: null });
    await pendingReview.set({ uid, stars: 4, comment: "New greeting", notifyChild: true, updatedAt: new Date() });
    assert.deepEqual(await (await openingStatus()).json(), { status: "waiting" });
    assert.deepEqual((await queue()).pending.map((item: { assignmentId: string }) => item.assignmentId), ["pending-second"]);
    assert.equal((await roomAssignment("answered-before")).unreadFeedbackAt, null);
    assert.equal((await roomAssignment("answered-before")).hasParentFeedback, true);
    assert.ok((await roomAssignment("pending-first")).unreadFeedbackAt > 0);
    const firstGreeting = await (await assignment.GET(request({ cookie }), details)).json();
    assert.ok(firstGreeting.unreadFeedbackRevision);
    assert.equal((await feedbackRead.POST(request({ bearer: uid, body: { revision: firstGreeting.unreadFeedbackRevision } }), details)).status, 401);
    assert.equal((await feedbackRead.POST(request({ cookie, body: { revision: firstGreeting.unreadFeedbackRevision } }), context(second, "pending-second"))).status, 401);

    await pendingReview.update({ comment: "Edited greeting", updatedAt: new Date() });
    const conflicting = await feedbackRead.POST(request({ cookie, body: { revision: firstGreeting.unreadFeedbackRevision } }), details);
    assert.equal(conflicting.status, 409);
    const updated = await (await assignment.GET(request({ cookie }), details)).json();
    assert.notEqual(updated.unreadFeedbackRevision, firstGreeting.unreadFeedbackRevision);
    const seen = () => feedbackRead.POST(request({ cookie, body: { revision: updated.unreadFeedbackRevision } }), details);
    assert.equal((await seen()).status, 200);
    assert.equal((await seen()).status, 200);
    const openedByChild = await openingStatus();
    assert.match(openedByChild.headers.get("cache-control") ?? "", /no-store/);
    assert.deepEqual(await openedByChild.json(), { status: "opened" });
    assert.equal((await roomAssignment("pending-first", otherDevice)).unreadFeedbackAt, null);
    const acknowledged = await (await assignment.GET(request({ cookie: otherDevice }), details)).json();
    assert.equal(acknowledged.unreadFeedbackRevision, null);
    assert.equal(acknowledged.parentReview.comment, "Edited greeting");

    await pendingReview.update({ comment: "", stars: 5, updatedAt: new Date() });
    assert.ok((await roomAssignment("pending-first", otherDevice)).unreadFeedbackAt > 0);
    assert.deepEqual(await (await openingStatus()).json(), { status: "waiting" });
});

test("greeting history previews and opens only published greetings in the linked family room", async () => {
    const spaceId = "greeting-history";
    const otherRoom = "greeting-history-other";
    await Promise.all([provision(spaceId), provision(otherRoom)]);
    const cookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const longComment = "I liked reading with you.\n" + "Let us read one more page together. ".repeat(5).trimEnd();
    const lesson = (id: string, roomId = spaceId) => db.doc(`spaces/${roomId}/lessons/${id}`);
    const write = async (id: string, review: object, lessonFields: object = {}, roomId = spaceId) => {
        const ref = lesson(id, roomId);
        await ref.set({ title: id, text: "Assignment content does not belong in greeting details.", ...lessonFields });
        await ref.collection("parentReviews").doc("owner").set({ uid: "owner", updatedAt: new Date(), ...review });
    };
    await Promise.all([
        write("sent", { notifyChild: true, comment: longComment, stars: 4 }),
        write("stars", { notifyChild: true, stars: 3 }),
        write("unsent", { notifyChild: false, comment: "Retained by the parent." }),
        write("other", { notifyChild: true, comment: "Another room's greeting." }, {}, otherRoom),
    ]);
    const summary = await deviceRoom(spaceId, cookie);
    const published = summary.assignments.find(({ id }) => id === "sent");
    assert.ok(published?.greetingAt);
    assert.match(published.greetingExcerpt ?? "", /^I liked reading with you\. Let us read .*…$/);
    assert.ok((published.greetingExcerpt ?? "").length <= 97);
    assert.ok(!JSON.stringify(summary).includes("Retained by the parent."));

    const read = (id: string, roomId = spaceId) => greeting.GET(request({ cookie }), context(roomId, id));
    assert.equal((await greeting.GET(request(), context(spaceId, "sent"))).status, 401);
    assert.equal((await greeting.GET(request({ bearer: "owner" }), context(spaceId, "sent"))).status, 401);
    assert.equal((await read("other", otherRoom)).status, 401);
    assert.equal((await read("unsent")).status, 404);

    const opened = await read("sent");
    assert.equal(opened.status, 200);
    assert.match(opened.headers.get("cache-control") ?? "", /no-store/);
    const data = await opened.json();
    assert.deepEqual(Object.keys(data).sort(), ["greeting", "review", "unreadFeedbackRevision"]);
    assert.deepEqual(data.review, { comment: longComment, stars: 4 });
    assert.equal(typeof data.unreadFeedbackRevision, "string");
    assert.deepEqual(data.greeting, { revision: data.unreadFeedbackRevision, reply: null });
    assert.equal((await feedbackRead.POST(request({ cookie, body: { revision: data.unreadFeedbackRevision } }), context(spaceId, "sent"))).status, 200);
    const alreadyRead = await (await read("sent")).json();
    assert.equal(alreadyRead.unreadFeedbackRevision, null);
    const reply = await feedbackReply.POST(request({
        cookie, body: { revision: alreadyRead.greeting.revision, reply: "thanks" },
    }), context(spaceId, "sent"));
    assert.equal(reply.status, 200);
    assert.deepEqual(await reply.json(), { reply: "thanks" });
    assert.equal((await (await read("sent")).json()).greeting.reply, "thanks");
    assert.deepEqual((await (await read("stars")).json()).review, { stars: 3 });

    await lesson("sent").collection("parentReviews").doc("owner").update({ notifyChild: false });
    assert.equal((await read("sent")).status, 404);
    const config = db.doc(`spaces/${spaceId}/childAccess/config`);
    const devices = (await config.get()).get("devices") as Array<Record<string, unknown>>;
    await config.update({ devices: devices.map(device => ({ ...device, expiresAt: 1 })) });
    assert.equal((await read("stars")).status, 401);
});

test("archived family assignments keep only their sent greetings available to linked children", async () => {
    const spaceId = "archived-greeting";
    const otherRoom = "archived-greeting-other";
    await Promise.all([provision(spaceId), provision(otherRoom)]);
    const cookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const otherCookie = sessionCookie(await redeem(otherRoom, await invite(otherRoom)), otherRoom);
    const sentAt = new Date("2026-12-05T10:00:00Z");
    const comment = "I liked reading with you. " + "Let us read another story together. ".repeat(4).trimEnd();
    const lesson = (id: string) => db.doc(`spaces/${spaceId}/lessons/${id}`);
    const review = (id: string) => lesson(id).collection("parentReviews").doc("owner");
    const write = (id: string, fields: object, greeting: object) => Promise.all([
        lesson(id).set({ title: id, text: "Only the greeting belongs in history.", ...fields }),
        review(id).set({ uid: "owner", notifyChild: true, updatedAt: sentAt, ...greeting }),
    ]);
    await Promise.all([
        write("reading", {}, { comment, stars: 4 }),
        write("legacy", { status: "archived" }, { stars: 3 }),
        write("unsent", { archived: true }, { notifyChild: false, comment: "Private parent draft." }),
        write("deleted", { archived: true, deletedAt: sentAt }, { comment: "Removed with its assignment." }),
    ]);
    const details = context(spaceId);
    const read = (id: string, device = cookie) => greeting.GET(request({ cookie: device }), context(spaceId, id));
    const seen = (revision: string) => feedbackRead.POST(request({ cookie, body: { revision } }), details);
    const parentStatus = () => greetingStatus.GET(request({ bearer: "owner" }), details);

    const before = await deviceRoom(spaceId, cookie);
    assert.deepEqual(before.assignments.map(({ id }) => id), ["reading"]);
    const beforeArchive = await (await read("reading")).json();
    assert.equal(typeof beforeArchive.unreadFeedbackRevision, "string");
    await lesson("reading").update({ archived: true, archivedAt: sentAt, updatedAt: sentAt });

    const after = await deviceRoom(spaceId, cookie);
    assert.deepEqual(after.assignments, []);
    assert.deepEqual(after.archivedGreetings?.map(({ id }) => id).sort(), ["legacy", "reading"]);
    const entry = after.archivedGreetings?.find(({ id }) => id === "reading");
    assert.ok(entry);
    assert.deepEqual(Object.keys(entry).sort(), ["excerpt", "id", "sentAt", "title", "unread"]);
    assert.equal(entry.title, "reading");
    assert.equal(entry.sentAt, sentAt.getTime());
    assert.equal(entry.unread, true);
    assert.match(entry.excerpt ?? "", /^I liked reading with you\..*…$/);
    assert.ok((entry.excerpt ?? "").length <= 97);
    assert.ok(!JSON.stringify(after).includes("Only the greeting belongs in history."));
    assert.deepEqual(await (await read("legacy")).json().then((value) => value.review), { stars: 3 });

    assert.equal((await read("reading", otherCookie)).status, 401);
    assert.equal((await greeting.GET(request({ bearer: "owner" }), details)).status, 401);
    assert.equal((await read("deleted")).status, 404);
    assert.equal((await read("unsent")).status, 404);
    assert.equal((await assignment.GET(request({ cookie }), details)).status, 404);
    assert.equal((await assignment.POST(request({
        cookie, body: { status: "draft", revision: null, answers: {}, childSelfReport: {} },
    }), details)).status, 404);

    const opened = await read("reading");
    assert.equal(opened.status, 200);
    assert.match(opened.headers.get("cache-control") ?? "", /no-store/);
    assert.deepEqual(await opened.json(), beforeArchive);
    const revision = beforeArchive.greeting.revision;
    assert.equal((await feedbackReply.POST(request({ cookie, body: { revision, reply: "together" } }), details)).status, 404);
    const sendThanks = (session = cookie, currentRevision = revision) => feedbackReply.POST(request({
        cookie: session, body: { revision: currentRevision, reply: "thanks" },
    }), details);
    assert.equal((await sendThanks(otherCookie)).status, 401);
    assert.equal((await sendThanks(cookie, "1:1")).status, 409);
    assert.equal((await seen("1:1")).status, 409);
    assert.deepEqual(await (await parentStatus()).json(), { status: "waiting" });
    assert.equal((await seen(revision)).status, 200);
    assert.equal((await seen(revision)).status, 200);
    assert.deepEqual(await (await parentStatus()).json(), { status: "opened" });
    assert.equal((await deviceRoom(spaceId, cookie)).archivedGreetings?.find(({ id }) => id === "reading")?.unread, false);
    const alreadyRead = await (await read("reading")).json();
    assert.equal(alreadyRead.unreadFeedbackRevision, null);
    assert.deepEqual(alreadyRead.greeting, { revision, reply: null });
    const [firstReply, repeatedReply, readReceipt] = await Promise.all([sendThanks(), sendThanks(), seen(revision)]);
    assert.equal(readReceipt.status, 200);
    for (const result of [firstReply, repeatedReply]) {
        assert.equal(result.status, 200);
        assert.match(result.headers.get("cache-control") ?? "", /no-store/);
        assert.deepEqual(await result.json(), { reply: "thanks" });
    }
    assert.deepEqual(await (await parentStatus()).json(), { status: "opened", reply: "thanks" });
    assert.equal((await (await read("reading")).json()).greeting.reply, "thanks");
    for (const bearer of ["other", "teacher"]) {
        assert.equal((await greetingStatus.GET(request({ bearer }), details)).status, 403);
    }

    await review("reading").update({ notifyChild: false });
    assert.equal((await read("reading")).status, 404);
    assert.equal((await sendThanks()).status, 409);
    assert.deepEqual(await (await parentStatus()).json(), { status: null });
    await lesson("legacy").delete();
    assert.equal((await read("legacy")).status, 404);
    assert.equal((await review("legacy").get()).exists, true);
    assert.deepEqual((await deviceRoom(spaceId, cookie)).archivedGreetings, []);

    await db.doc(`spaces/${spaceId}`).update({ kind: "school", schoolId: "demo-school" });
    assert.equal((await read("reading")).status, 401);
    assert.equal((await sendThanks()).status, 401);
    assert.equal((await room.GET(request({ cookie }), context(spaceId))).status, 401);
});

test("only linked devices can reply to the current greeting, and its family sees a single reply", async () => {
    const spaceId = "greeting-reply";
    const details = context(spaceId);
    const differentRoom = context("other-greeting-room");
    await Promise.all([provision(spaceId), provision("other-greeting-room")]);
    const lesson = db.doc(`spaces/${spaceId}/lessons/reading`);
    const review = lesson.collection("parentReviews").doc("owner");
    const storedGreeting = { uid: "owner", comment: "We liked your story", notifyChild: true, updatedAt: new Date() };
    await Promise.all([
        lesson.set({ title: "A story" }),
        review.set(storedGreeting),
        db.doc("spaces/other-greeting-room/lessons/reading").set({ title: "Another story" }),
    ]);
    const first = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const second = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const openOn = async (cookie: string) => (await assignment.GET(request({ cookie }), details)).json();
    const parentStatus = async () => (await greetingStatus.GET(request({ bearer: "owner" }), details)).json();
    const initial = (await openOn(first)).greeting;
    assert.ok(initial.revision);
    assert.equal(initial.reply, null);
    const body = { revision: initial.revision, reply: "thanks" };

    assert.equal((await feedbackReply.POST(request({ body, bearer: "owner" }), details)).status, 401);
    assert.equal((await feedbackReply.POST(request({ body, cookie: first }), differentRoom)).status, 401);
    assert.equal((await feedbackReply.POST(request({ body, cookie: first, origin: "https://example.test" }), details)).status, 403);
    assert.equal((await feedbackReply.POST(request({ body: { ...body, reply: "Free text" }, cookie: first }), details)).status, 400);
    assert.equal((await feedbackReply.POST(request({ body: { ...body, comment: "Free text" }, cookie: first }), details)).status, 400);
    for (const bearer of ["other", "teacher"]) {
        assert.equal((await greetingStatus.GET(request({ bearer }), details)).status, 403);
    }

    const [firstResult, secondResult] = await Promise.all([
        feedbackReply.POST(request({ body, cookie: first }), details),
        feedbackReply.POST(request({ body: { ...body, reply: "together" }, cookie: second }), details),
        feedbackRead.POST(request({ body: { revision: body.revision }, cookie: second }), details),
    ]);
    for (const res of [firstResult, secondResult]) {
        assert.equal(res.status, 200);
        assert.match(res.headers.get("cache-control") ?? "", /private, no-store/);
    }
    const { reply } = await firstResult.json();
    assert.ok(reply === "thanks" || reply === "together");
    assert.deepEqual(await secondResult.json(), { reply });
    assert.deepEqual(await parentStatus(), { status: "opened", reply });
    assert.equal((await openOn(second)).greeting.reply, reply);
    assert.equal((await deviceRoom(spaceId, second)).assignments[0].unreadFeedbackAt, null);

    // Restoring an identical greeting can change Firestore metadata, but keeps the sent version.
    await review.delete();
    await review.set(storedGreeting);
    const restored = (await openOn(second)).greeting;
    assert.notEqual(restored.revision, body.revision);
    assert.equal(restored.reply, reply);
    assert.deepEqual(await parentStatus(), { status: "opened", reply });

    await review.update({ comment: "Would you like to read together?", updatedAt: new Date() });
    assert.deepEqual(await parentStatus(), { status: "waiting" });
    assert.equal((await feedbackReply.POST(request({ body, cookie: second }), details)).status, 409);
    const revised = (await openOn(second)).greeting;
    assert.equal(revised.reply, null);
    const revisedBody = { revision: revised.revision, reply: "together" };
    await lesson.update({ archived: true });
    assert.equal((await feedbackReply.POST(request({ body: revisedBody, cookie: second }), details)).status, 404);
    await lesson.update({ archived: false });

    const config = db.doc(`spaces/${spaceId}/childAccess/config`);
    const devices = (await config.get()).get("devices");
    assert.equal((await access.POST(request({ bearer: "owner", body: { action: "revoke", deviceId: devices[1].id } }), details)).status, 200);
    await config.update({ devices: [{ ...devices[0], expiresAt: 1 }] });
    for (const cookie of [first, second]) {
        assert.equal((await feedbackReply.POST(request({ body: revisedBody, cookie }), details)).status, 401);
    }
});

test("a child can create, edit, record and finish an offline goal while the parent's assignment goal still works", async () => {
    const spaceId = "personal-goal-work";
    await provision(spaceId);
    const details = context(spaceId);
    const cookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const change = (body: object) => childPersonalGoal.POST(request({ cookie, body }), details);
    const parentView = () => parentPersonalGoal.GET(request({ bearer: "owner" }), details);
    const space = db.doc(`spaces/${spaceId}`);
    const assigned = await goals.POST(request({
        bearer: "owner", body: { title: "Finish the reading assignment", targetCount: 1, reward: "Pick a game" },
    }), details);
    assert.equal(assigned.status, 201);
    const { id: assignedId } = await assigned.json();
    await space.collection("lessons").doc("reading").set({
        title: "Reading", tasks: [{ id: "open", type: "open", prompt: "What happened?" }],
    });
    assert.deepEqual(await (await parentView()).json(), { goal: null });

    const draft = { action: "create", revision: null, title: "  Read a   paper book  ", target: 3 };
    for (const invalid of [{ title: "  " }, { title: "a".repeat(101) }, { target: 0 }, { target: 101 },
        { target: 1.5 }, { target: "2" }, { reward: "private" }, { ownerUid: "other" }, { revision: 0 }]) {
        assert.equal((await change({ ...draft, ...invalid })).status, 400);
    }
    assert.equal((await change({ ...draft, title: "a".repeat(1200) })).status, 413);

    const created = await personalGoalResponse(await change(draft));
    assert.deepEqual(created, { revision: created.revision, title: "Read a paper book", target: 3, done: 0, status: "active" });
    assert.deepEqual(await personalGoalResponse(await parentView()), created);
    assert.equal((await change({ action: "complete", revision: created.revision })).status, 409);
    assert.equal((await change({ ...draft, revision: created.revision })).status, 409);
    const edited = await personalGoalResponse(await change({
        action: "edit", revision: created.revision, title: "Read a book after dinner", target: 2,
    }));
    const first = await personalGoalResponse(await change({ action: "record", revision: edited.revision }));
    assert.equal(first.done, 1);
    const ready = await personalGoalResponse(await change({ action: "record", revision: first.revision }));
    assert.equal(ready.done, 2);
    assert.equal(ready.status, "active");
    assert.equal((await change({ action: "record", revision: ready.revision })).status, 409);
    assert.equal((await change({ action: "edit", revision: ready.revision, title: edited.title, target: 1 })).status, 409);
    const completed = await personalGoalResponse(await change({ action: "complete", revision: ready.revision }));
    assert.equal(completed.status, "completed");
    assert.deepEqual(await personalGoalResponse(await parentView()), completed);
    assert.equal((await change({ action: "end", revision: completed.revision })).status, 409);
    assert.equal((await deviceRoom(spaceId, cookie)).goals[0].done, 0);

    const delivered = await assignment.POST(request({
        cookie, body: { status: "submitted", revision: null, answers: { open: "My answer" }, childSelfReport: {} },
    }), details);
    assert.equal(delivered.status, 200);
    assert.equal((await goals.PATCH(request({
        bearer: "owner", method: "PATCH", body: { goalId: assignedId, given: true },
    }), details)).status, 200);
    const original = (await deviceRoom(spaceId, cookie)).goals[0];
    assert.equal(original.data.status, "completed");
    assert.equal(original.data.reward, "Pick a game");
    assert.ok(original.data.rewardGivenAt);
    assert.deepEqual(await personalGoalResponse(await parentView()), completed);

    const next = await personalGoalResponse(await change({ ...draft, revision: completed.revision }));
    const ended = await personalGoalResponse(await change({ action: "end", revision: next.revision }));
    assert.equal(ended.status, "ended");
    assert.equal(ended.done, 0);
    assert.deepEqual(await personalGoalResponse(await childPersonalGoal.GET(request({ cookie }), details)), ended);
    assert.equal((await space.collection("goals").get()).size, 1);
    assert.equal((await space.get()).get("activeGoalId"), assignedId);
    const stored = (await space.collection("childAccess").doc("personalGoal").get()).data();
    assert.deepEqual(stored, { ...ended, ownerUid: "owner", roomCreatedAt: null });
});

test("a reading goal preserves recorded sessions when edited and completes once on the last session", async () => {
    const spaceId = "personal-reading-goal";
    await provision(spaceId);
    const details = context(spaceId);
    const firstDevice = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const secondDevice = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const change = (body: object, cookie = firstDevice) => childPersonalGoal.POST(request({ cookie, body }), details);
    const draft = { action: "create", revision: null, title: "Read five times", target: 5 };
    assert.equal((await change({ ...draft, reading: "yes" })).status, 400);
    assert.equal((await change({ ...draft, reading: true, extra: true })).status, 400);

    let goal = await personalGoalResponse(await change(draft));
    for (let done = 1; done <= 2; done++) {
        goal = await personalGoalResponse(await change({ action: "record", revision: goal.revision }));
        assert.equal(goal.done, done);
    }
    const edit = { action: "edit", title: draft.title, target: draft.target };
    goal = await personalGoalResponse(await change({ ...edit, revision: goal.revision, reading: true }));
    assert.equal(goal.reading, true);
    assert.equal(goal.done, 2);
    goal = await personalGoalResponse(await change({ ...edit, revision: goal.revision }));
    assert.equal(goal.reading, true);
    goal = await personalGoalResponse(await change({ ...edit, revision: goal.revision, reading: false }));
    assert.equal(goal.reading, undefined);
    assert.equal(goal.done, 2);
    goal = await personalGoalResponse(await change({ ...edit, revision: goal.revision, reading: true }));

    for (let done = 3; done <= 4; done++) {
        goal = await personalGoalResponse(await change({ action: "record", revision: goal.revision }, secondDevice));
        assert.equal(goal.done, done);
        assert.equal(goal.status, "active");
    }
    const lastSession = { action: "record", revision: goal.revision };
    const responses = await Promise.all([change(lastSession), change(lastSession, secondDevice)]);
    assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409]);
    const completed = await personalGoalResponse(responses.find((response) => response.ok)!);
    assert.equal(completed.reading, true);
    assert.equal(completed.done, 5);
    assert.equal(completed.status, "completed");
    assert.deepEqual(await personalGoalResponse(await parentPersonalGoal.GET(request({ bearer: "owner" }), details)), completed);
    assert.equal((await change({ action: "record", revision: completed.revision })).status, 409);
});

test("simultaneous devices and repeated requests cannot apply a personal goal change twice", async () => {
    const spaceId = "personal-goal-concurrency";
    await provision(spaceId);
    const details = context(spaceId);
    const firstDevice = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const secondDevice = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const post = (cookie: string, body: object) => childPersonalGoal.POST(request({ cookie, body }), details);
    const draft = { action: "create", revision: null, title: "Practise a piano piece", target: 4 };
    const creates = await Promise.all([post(firstDevice, draft), post(secondDevice, draft)]);
    assert.deepEqual(creates.map((res) => res.status).sort(), [200, 409]);
    const created = await personalGoalResponse(creates.find((res) => res.ok)!);
    const secondView = await personalGoalResponse(await childPersonalGoal.GET(request({ cookie: secondDevice }), details));
    assert.deepEqual(secondView, created);
    const body = { action: "record", revision: created.revision };
    const records = await Promise.all([post(firstDevice, body), post(secondDevice, body)]);
    assert.deepEqual(records.map((res) => res.status).sort(), [200, 409]);
    const recorded = await personalGoalResponse(records.find((res) => res.ok)!);
    assert.equal(recorded.done, 1);
    assert.deepEqual(await records.find((res) => res.status === 409)!.json(), { error: "goal_conflict", goal: recorded });
    const retry = await post(firstDevice, body);
    assert.equal(retry.status, 409);
    assert.deepEqual(await retry.json(), { error: "goal_conflict", goal: recorded });
    assert.deepEqual(await personalGoalResponse(await childPersonalGoal.GET(request({ cookie: firstDevice }), details)), recorded);
});

test("personal goals stay private to an active family owner and the room's linked devices", async (t) => {
    const spaceId = "personal-goal-private";
    const otherId = "personal-goal-other";
    const details = context(spaceId);
    await Promise.all([
        provision(spaceId),
        db.doc(`spaces/${otherId}`).set({ kind: "family", ownerId: "other", title: "Other family" }),
        db.doc("spaces/personal-goal-school").set({ kind: "class", ownerId: "teacher", schoolId: "school-a" }),
        db.doc("spaces/personal-goal-group").set({ kind: "parent_group", ownerId: "owner", isOpen: true }),
    ]);
    const cookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const otherDevice = sessionCookie(await redeem(otherId, await invite(otherId, "other")), otherId);
    const body = { action: "create", revision: null, title: "Make breakfast", target: 2 };
    const created = await personalGoalResponse(await childPersonalGoal.POST(request({ cookie, body }), details));
    assert.equal((await childPersonalGoal.GET(request({ cookie: otherDevice }), details)).status, 401);
    assert.equal((await childPersonalGoal.POST(request({ cookie, body }), context(otherId))).status, 401);
    for (const bearer of ["other", "teacher"]) {
        assert.equal((await parentPersonalGoal.GET(request({ bearer }), details)).status, 403);
        assert.equal((await childPersonalGoal.POST(request({ bearer, body }), details)).status, 401);
    }
    assert.equal((await parentPersonalGoal.GET(request({ cookie }), details)).status, 401);
    assert.equal((await childPersonalGoal.POST(request({ bearer: "owner", body }), details)).status, 401);
    assert.equal((await parentPersonalGoal.GET(request({ bearer: "teacher" }), context("personal-goal-school"))).status, 403);
    assert.equal((await parentPersonalGoal.GET(request({ bearer: "owner" }), context("personal-goal-group"))).status, 403);
    assert.equal((await childPersonalGoal.POST(request({
        cookie, body: { action: "record", revision: created.revision }, origin: "https://example.invalid",
    }), details)).status, 403);
    assert.deepEqual(await (await childPersonalGoal.GET(request({ cookie: otherDevice }), context(otherId))).json(), { goal: null });

    const projectId = app.options.projectId;
    assert.ok(projectId);
    const env = await initializeTestEnvironment({
        projectId,
        firestore: { host: "127.0.0.1", port: 18198, rules: await readFile("firestore.rules", "utf8") },
    });
    t.after(() => env.cleanup());
    const firestore = env.authenticatedContext("owner").firestore();
    const goal = doc(firestore, "spaces", spaceId, "childAccess", "personalGoal");
    await assertFails(getDoc(goal));
    await assertFails(updateDoc(goal, { done: 2 }));
    assert.equal((await personalGoalResponse(await parentPersonalGoal.GET(request({ bearer: "owner" }), details))).done, 0);

    await db.doc(`spaces/${spaceId}`).update({ schoolId: "school-a" });
    assert.equal((await parentPersonalGoal.GET(request({ bearer: "owner" }), details)).status, 403);
    assert.equal((await childPersonalGoal.GET(request({ cookie }), details)).status, 401);
    assert.equal((await childPersonalGoal.POST(request({ cookie, body }), details)).status, 401);
});

test("revoked and expired devices lose read and write access to a personal goal", async () => {
    const spaceId = "personal-goal-access";
    const details = context(spaceId);
    await provision(spaceId);
    const expired = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const disconnected = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const config = db.doc(`spaces/${spaceId}/childAccess/config`);
    const devices = (await config.get()).get("devices");
    assert.equal((await access.POST(request({
        bearer: "owner", body: { action: "revoke", deviceId: devices[1].id },
    }), details)).status, 200);
    await config.update({ devices: [{ ...devices[0], expiresAt: 1 }] });
    const body = { action: "create", revision: null, title: "Paint a picture", target: 1 };
    for (const cookie of [expired, disconnected]) {
        assert.equal((await childPersonalGoal.GET(request({ cookie }), details)).status, 401);
        assert.equal((await childPersonalGoal.POST(request({ cookie, body }), details)).status, 401);
    }
    const renewed = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const goal = await personalGoalResponse(await childPersonalGoal.POST(request({ cookie: renewed, body }), details));
    assert.equal(goal.done, 0);
});

test("a personal goal survives restoring the room, respects ownership and is removed by recursive deletion", async () => {
    const spaceId = "personal-goal-lifecycle";
    const details = context(spaceId);
    const space = db.doc(`spaces/${spaceId}`);
    await space.set({ ownerId: "owner", kind: "family", isOpen: false, title: "Reading", createdAt: new Date(10_000) });
    const originalRoom = await space.get();
    const cookie = sessionCookie(await redeem(spaceId, await invite(spaceId)), spaceId);
    const childView = () => childPersonalGoal.GET(request({ cookie }), details);
    const parentView = (bearer = "owner") => parentPersonalGoal.GET(request({ bearer }), details);
    const created = await personalGoalResponse(await childPersonalGoal.POST(request({
        cookie, body: { action: "create", revision: null, title: "Draw a bird", target: 2 },
    }), details));
    const goalDoc = space.collection("childAccess").doc("personalGoal");

    await space.update({ roomArchived: true });
    assert.equal((await childView()).status, 401);
    assert.equal((await parentView()).status, 403);
    await space.update({ roomArchived: false });
    await changeSpaceDeletion(db, spaceId, "owner", "delete");
    assert.ok((await goalDoc.get()).exists);
    assert.equal((await parentView()).status, 403);
    assert.equal((await childView()).status, 401);
    await changeSpaceDeletion(db, spaceId, "owner", "restore");
    assert.deepEqual(await personalGoalResponse(await childView()), created);

    // Simulate an import preserving document fields but assigning a new system createTime.
    await space.delete();
    assert.equal((await childView()).status, 401);
    await space.set(originalRoom.data()!);
    assert.notEqual((await space.get()).createTime?.toMillis(), originalRoom.createTime?.toMillis());
    assert.deepEqual(await personalGoalResponse(await parentView()), created);

    await space.update({ createdAt: new Date(20_000) });
    assert.deepEqual(await (await parentView()).json(), { goal: null });
    await space.update({ createdAt: new Date(10_000), ownerId: "other" });
    assert.equal((await parentView()).status, 403);
    assert.equal((await childView()).status, 401);
    assert.deepEqual(await (await parentView("other")).json(), { goal: null });

    await db.recursiveDelete(space);
    assert.equal((await goalDoc.get()).exists, false);
});

test("expired, replaced and cancelled links cannot be redeemed, and disabled rooms reject device access", async () => {
    const spaceId = "second-family";
    await provision(spaceId);
    const expired = await invite(spaceId);
    await db.doc(`spaces/${spaceId}/childAccess/config`).update({ "invite.expiresAt": 1 });
    assert.equal((await redeem(spaceId, expired)).status, 401);
    const replaced = await invite(spaceId);
    const current = await invite(spaceId);
    assert.equal((await redeem(spaceId, replaced)).status, 401);
    assert.equal((await connect.POST(request({ body: { secret: current }, origin: "https://different.example" }), context(spaceId))).status, 403);
    assert.equal((await access.POST(request({ bearer: "owner", body: { action: "cancel" } }), context(spaceId))).status, 200);
    assert.equal((await redeem(spaceId, current)).status, 401);

    const secret = await invite(spaceId);
    const response = await connect.POST(request({
        body: { secret }, origin: "http://127.0.0.1:3321", host: "127.0.0.1:3321",
    }), context(spaceId));
    assert.equal(response.status, 200);
    const cookie = sessionCookie(response, spaceId);
    await db.doc(`spaces/${spaceId}`).update({ archived: true });
    assert.equal((await room.GET(request({ cookie }), context(spaceId))).status, 401);
    await db.doc(`spaces/${spaceId}`).update({ archived: false });
    await db.doc("users/owner").update({ authRevokedBefore: Math.floor(Date.now() / 1000) });
    assert.equal((await room.GET(request({ cookie }), context(spaceId))).status, 401);
});
