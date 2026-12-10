import "server-only";

import { createHash, randomBytes, randomInt } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { Timestamp, type Firestore, type DocumentReference } from "firebase-admin/firestore";
import { completeSort, prepareSortActivity, sortDistribution, type SortActivity, type SortAnswers, type SortDraft } from "./sortTogether";
import type { SortControl, SortResult, SortSessionView } from "./sortSession";

export const SORT_SESSION_LIFETIME_MS = 24 * 60 * 60 * 1000;
export const SORT_MAX_PARTICIPANTS = 300;
const codePattern = /^[A-HJ-NP-Z2-9]{6}$/;
const capabilityPattern = /^[A-Za-z0-9_-]{43}$/;
type Participant = { first?: SortAnswers; second?: SortAnswers };
type SortSession = {
  schemaVersion: 1;
  revision: number;
  ownerId: string;
  code: string;
  activity: SortActivity;
  phase: SortSessionView["phase"];
  round: 1 | 2;
  resultsVisible: boolean;
  participants: Record<string, Participant>;
  participantCount: number;
  savedResults?: { first: SortResult[]; second: SortResult[] };
  expiresAt: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export class SortSessionError extends Error {
  constructor(public readonly code: string, public readonly status: number) { super(code); }
}
function fail(code: string, status: number): never { throw new SortSessionError(code, status); }
export function validSortCode(value: string): boolean { return codePattern.test(value); }
export function sortCookieName(id: string): string { return "sort_participant_" + id; }
export function sortCapability(): string { return randomBytes(32).toString("base64url"); }
function participantKey(id: string, capability: string | undefined): string | null {
  return capability && capabilityPattern.test(capability) ? createHash("sha256").update(id + ":" + capability).digest("hex") : null;
}
function sessionRef(db: Firestore, id: string): DocumentReference {
  if (!validSortCode(id)) fail("not_found", 404);
  return db.collection("sortSessions").doc(id);
}
function currentSession(data: unknown, now: number): SortSession {
  if (!data || typeof data !== "object") fail("not_found", 404);
  const session = data as SortSession;
  if (session.schemaVersion !== 1 || !session.activity || !(session.expiresAt instanceof Timestamp)) fail("not_found", 404);
  if (session.expiresAt.toMillis() <= now) fail("expired", 410);
  return session;
}
/** Compare-and-swap avoids holding a document lock while a whole class joins or submits.
 * Every retry rechecks the current phase, owner and prior answer before attempting a write. */
async function mutateSession<T>(ref: DocumentReference, now: number, change: (session: SortSession) => { next?: SortSession; result: T }): Promise<T> {
  for (let attempt = 0; attempt < 16; attempt++) {
    const snapshot = await ref.get();
    const decision = change(currentSession(snapshot.data(), Math.max(now, Date.now())));
    if (!decision.next) return decision.result;
    try {
      await ref.update({ ...decision.next }, { lastUpdateTime: snapshot.updateTime! });
      return decision.result;
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
      if (![9, 10, "failed-precondition", "aborted"].includes(code as string | number)) throw error;
      await delay(randomInt(20, Math.min(900, 60 * 2 ** Math.min(attempt, 4))));
    }
  }
  return fail("busy", 503);
}
function requireOwner(session: SortSession, ownerId: string) {
  if (session.ownerId !== ownerId) fail("not_allowed", 403);
}
function roundResults(session: SortSession, which: "first" | "second"): SortResult[] {
  if (session.savedResults) return session.savedResults[which];
  const responses = Object.entries(session.participants).flatMap(([id, value]) => value[which] ? [{ id, answers: value[which]! }] : []);
  return session.activity.cards.map(card => ({ cardId: card.id, ...sortDistribution(session.activity, responses, card.id) }));
}
function responseCount(session: SortSession): number {
  return roundResults(session, session.round === 1 ? "first" : "second")[0]?.total ?? 0;
}
function view(id: string, session: SortSession, capability?: string): SortSessionView {
  const key = participantKey(id, capability);
  const own = key ? session.participants[key] : undefined;
  const answers = own?.[session.round === 1 ? "first" : "second"] ?? null;
  return {
    id, revision: session.revision, code: session.code, activity: session.activity, phase: session.phase, round: session.round,
    resultsVisible: session.resultsVisible, participantCount: session.participantCount,
    responseCount: responseCount(session), expiresAt: session.expiresAt.toMillis(),
    results: session.resultsVisible ? { first: roundResults(session, "first"), second: roundResults(session, "second") } : null,
    participant: own ? { submitted: !!answers, answers } : null,
  };
}

export function parseSortDraft(value: unknown): SortDraft {
  if (!value || typeof value !== "object") fail("invalid_activity", 400);
  const draft = value as Record<string, unknown>;
  if (typeof draft.title !== "string" || typeof draft.cards !== "string" || !Array.isArray(draft.groups) || !draft.groups.every(group => typeof group === "string")) fail("invalid_activity", 400);
  const parsed = { title: draft.title, cards: draft.cards, groups: draft.groups as string[] };
  if (prepareSortActivity(parsed).error) fail("invalid_activity", 400);
  return parsed;
}

export async function createSortSession(db: Firestore, ownerId: string, draft: SortDraft, now = Date.now()): Promise<SortSessionView> {
  const prepared = prepareSortActivity(draft);
  if (!prepared.activity) fail("invalid_activity", 400);
  for (let attempt = 0; attempt < 12; attempt++) {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
    const collisions = await Promise.all(["quizSessions", "wordwallSessions", "imageSessions", "pollSessions"].map(collection => db.collection(collection).where("code", "==", code).limit(1).get()));
    if (collisions.some(snapshot => !snapshot.empty)) continue;
    const session: SortSession = { schemaVersion: 1, revision: 0, ownerId, code, activity: prepared.activity,
      phase: "lobby", round: 1, resultsVisible: false, participants: {}, participantCount: 0,
      expiresAt: Timestamp.fromMillis(now + SORT_SESSION_LIFETIME_MS), createdAt: Timestamp.fromMillis(now), updatedAt: Timestamp.fromMillis(now) };
    try { await sessionRef(db, code).create(session); return view(code, session); }
    catch (error) { if (!(error && typeof error === "object" && "code" in error && (error.code === 6 || error.code === "already-exists"))) throw error; }
  }
  return fail("code_unavailable", 503);
}

export async function readSortSession(db: Firestore, id: string, options: { capability?: string; ownerId?: string; now?: number } = {}): Promise<SortSessionView> {
  const session = currentSession((await sessionRef(db, id).get()).data(), options.now ?? Date.now());
  if (options.ownerId !== undefined) requireOwner(session, options.ownerId);
  return view(id, session, options.capability);
}

export async function joinSortSession(db: Firestore, id: string, capability: string, now = Date.now()): Promise<SortSessionView> {
  const key = participantKey(id, capability);
  if (!key) fail("invalid_participant", 400);
  const ref = sessionRef(db, id);
  return mutateSession(ref, now, session => {
    if (session.phase === "finished") fail("finished", 409);
    if (session.participants[key]) return { result: view(id, session, capability) };
    if (session.phase === "closed") fail("round_closed", 409);
    if (session.participantCount >= SORT_MAX_PARTICIPANTS) fail("session_full", 409);
    const participants = { ...session.participants, [key]: {} };
    const updated = { ...session, revision: session.revision + 1, participants, participantCount: session.participantCount + 1, updatedAt: Timestamp.fromMillis(now) };
    return { next: updated, result: view(id, updated, capability) };
  });
}

export async function submitSortSession(db: Firestore, id: string, capability: string | undefined, round: unknown, value: unknown, now = Date.now()): Promise<SortSessionView> {
  const key = participantKey(id, capability);
  if (!key) fail("join_required", 403);
  const ref = sessionRef(db, id);
  return mutateSession(ref, now, session => {
    if (!session.participants[key]) fail("join_required", 403);
    if (round !== session.round) fail("round_changed", 409);
    if (!value || typeof value !== "object" || Array.isArray(value)) fail("invalid_answers", 400);
    const answers = value as SortAnswers;
    if (Object.keys(answers).length !== session.activity.cards.length || !completeSort(session.activity, answers)) fail("invalid_answers", 400);
    const safeAnswers = Object.fromEntries(session.activity.cards.map(card => [card.id, answers[card.id]]));
    const which = session.round === 1 ? "first" : "second";
    const prior = session.participants[key][which];
    if (prior && JSON.stringify(prior) === JSON.stringify(safeAnswers)) return { result: view(id, session, capability) };
    if (session.phase !== "collecting") fail("round_closed", 409);
    if (prior) fail("already_submitted", 409);
    const participants = { ...session.participants, [key]: { ...session.participants[key], [which]: safeAnswers } };
    const updated = { ...session, revision: session.revision + 1, participants, updatedAt: Timestamp.fromMillis(now) };
    return { next: updated, result: view(id, updated, capability) };
  });
}

export async function controlSortSession(db: Firestore, id: string, ownerId: string, action: SortControl, now = Date.now()): Promise<SortSessionView> {
  const ref = sessionRef(db, id);
  return mutateSession(ref, now, session => {
    requireOwner(session, ownerId);
    if (session.phase === "finished") fail("finished", 409);
    let updated: SortSession = { ...session, revision: session.revision + 1, updatedAt: Timestamp.fromMillis(now) };
    if (action === "start" && session.phase === "lobby") updated.phase = "collecting";
    else if (action === "reveal" && ["collecting", "closed"].includes(session.phase) && responseCount(session) > 0) updated = { ...updated, phase: "closed", resultsVisible: true };
    else if (action === "hide" && session.phase === "closed") updated.resultsVisible = false;
    else if (action === "retry" && session.phase === "closed" && session.round === 1) updated = { ...updated, phase: "collecting", round: 2, resultsVisible: false };
    else if (action === "finish") updated = { ...updated, phase: "finished", savedResults: { first: roundResults(session, "first"), second: roundResults(session, "second") }, participants: {} };
    else fail("invalid_transition", 409);
    return { next: updated, result: view(id, updated) };
  });
}
