import "server-only";

import { randomUUID } from "node:crypto";
import { FieldValue, Timestamp, type DocumentData } from "firebase-admin/firestore";

// Local candidate policy. This does not configure TTL or an automatic deletion job.
export const REQUEST_ROUND_LIFETIME_MS = 14 * 24 * 60 * 60 * 1000;
export type RequestRoundExpectation = { roundId: string; revision: number };
type Metadata = RequestRoundExpectation & { requestSchemaVersion: 1; submittedAt: Timestamp; expiresAt: Timestamp };
type State = "absent" | "pending" | "expired" | "legacy" | "terminal" | "invalid";
const roundIdPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

export class SpaceRequestRoundError extends Error {
  constructor(message: string, public readonly status = 409) { super(message); }
}

// Runtime-only switch: blank/open keeps the normal request flow; any other value pauses mutations.
export function assertRequestMutationsOpen(): void {
  const mode = process.env.SPACES_REQUESTS_MODE;
  if (mode && mode !== "open") throw new SpaceRequestRoundError("request_temporarily_paused", 503);
}

export function parseRequestRoundExpectation(value: unknown): RequestRoundExpectation | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  return typeof data.roundId === "string" && roundIdPattern.test(data.roundId)
    && typeof data.revision === "number" && Number.isSafeInteger(data.revision) && data.revision > 0
    ? { roundId: data.roundId, revision: data.revision } : null;
}

function metadata(data: DocumentData | undefined): Metadata | null {
  const expected = parseRequestRoundExpectation(data);
  if (!expected || data?.requestSchemaVersion !== 1 || !(data.submittedAt instanceof Timestamp)
    || !(data.expiresAt instanceof Timestamp)) return null;
  const start = data.submittedAt.toMillis(), end = data.expiresAt.toMillis();
  if (!Number.isSafeInteger(start) || start < 0 || !Number.isSafeInteger(end)
    || end - start !== REQUEST_ROUND_LIFETIME_MS) return null;
  return { requestSchemaVersion: 1, ...expected, submittedAt: data.submittedAt, expiresAt: data.expiresAt };
}

export function requestRoundState(data: DocumentData | undefined, nowMs = Date.now()): State {
  if (!Number.isSafeInteger(nowMs) || nowMs < 0) return "invalid";
  if (!data) return "absent";
  if (data.status === "approved" || data.status === "rejected") return "terminal";
  if (data.status !== "pending" && data.status !== "expired") return "invalid";
  const round = metadata(data);
  if (!round) {
    const reserved = ["requestSchemaVersion", "roundId", "submittedAt", "expiresAt", "revision"];
    return data.status === "pending" && !reserved.some(key => key in data) ? "legacy" : "invalid";
  }
  if (round.submittedAt.toMillis() > nowMs) return "invalid";
  return data.status === "expired" || nowMs >= round.expiresAt.toMillis() ? "expired" : "pending";
}

export function pendingRequestRound(data: DocumentData | undefined, options: { newRound?: boolean } = {}, nowMs = Date.now()): Metadata {
  const state = requestRoundState(data, nowMs);
  if (state === "terminal" || state === "invalid") throw new SpaceRequestRoundError("request_unavailable");
  if (state === "pending") {
    const round = metadata(data)!;
    if (round.revision === Number.MAX_SAFE_INTEGER) throw new SpaceRequestRoundError("request_unavailable");
    assertRequestMutationsOpen();
    return { ...round, revision: round.revision + 1 };
  }
  if ((state === "legacy" || state === "expired") && options.newRound !== true) {
    throw new SpaceRequestRoundError(state === "legacy" ? "request_confirmation_required" : "request_expired");
  }
  const expiresMs = nowMs + REQUEST_ROUND_LIFETIME_MS;
  if (!Number.isSafeInteger(expiresMs)) throw new SpaceRequestRoundError("request_unavailable");
  assertRequestMutationsOpen();
  return { requestSchemaVersion: 1, roundId: randomUUID(), revision: 1,
    submittedAt: Timestamp.fromMillis(nowMs), expiresAt: Timestamp.fromMillis(expiresMs) };
}

export function requestRoundSummary(data: DocumentData | undefined, nowMs = Date.now()): {
  requestState: "pending" | "expired" | "confirmation_required" | "unavailable";
  roundId?: string; revision?: number; expiresAt?: number;
} {
  const state = requestRoundState(data, nowMs);
  const round = metadata(data);
  return { requestState: state === "pending" ? "pending" : state === "expired" ? "expired"
    : state === "legacy" ? "confirmation_required" : "unavailable",
    ...(round ? { roundId: round.roundId, revision: round.revision, expiresAt: round.expiresAt.toMillis() } : {}) };
}

export function assertRequestRound(data: DocumentData | undefined, expected: RequestRoundExpectation | null | undefined, nowMs = Date.now()): void {
  const state = requestRoundState(data, nowMs);
  if (state === "legacy") throw new SpaceRequestRoundError("request_confirmation_required");
  if (state === "expired") throw new SpaceRequestRoundError("request_expired");
  if (state !== "pending") throw new SpaceRequestRoundError("request_unavailable");
  const round = metadata(data)!;
  if (!parseRequestRoundExpectation(expected) || expected?.roundId !== round.roundId || expected.revision !== round.revision) {
    throw new SpaceRequestRoundError("request_changed");
  }
}

export function closeRequestRound(data: DocumentData | undefined, status: "approved" | "rejected") {
  // Explicit invitations may close legacy requests too; never retain their transient payload.
  return { ...(metadata(data) ?? {}), status, updatedAt: FieldValue.serverTimestamp() };
}
