import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { SortSessionError, sortCookieName } from "./sortSession.server";

export function sortJson(value: unknown, status = 200): NextResponse {
  return NextResponse.json(value, { status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization" } });
}
export function sortFailure(error: unknown): NextResponse {
  if (error instanceof SortSessionError) return sortJson({ error: error.code }, error.status);
  const status = accountErrorStatus(error);
  if (status) return sortJson({ error: status === 401 ? "login_required" : status === 403 ? "not_allowed" : "unavailable" }, status);
  console.error("Sort session request failed", { name: error instanceof Error ? error.name : "UnknownError" });
  return sortJson({ error: "unavailable" }, 503);
}
export function sortRequestAllowed(request: Request): void {
  const origin = request.headers.get("origin");
  const url = new URL(request.url);
  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host).split(",")[0].trim();
  const protocol = (request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")).split(",")[0].trim();
  if (origin && origin !== protocol + "://" + host) throw new SortSessionError("not_allowed", 403);
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new SortSessionError("invalid_request", 400);
}
export async function sortBody(request: Request): Promise<Record<string, unknown>> {
  sortRequestAllowed(request);
  const raw = await request.text();
  if (raw.length > 16000) throw new SortSessionError("invalid_request", 413);
  let value: unknown;
  try { value = JSON.parse(raw); } catch { throw new SortSessionError("invalid_request", 400); }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new SortSessionError("invalid_request", 400);
  return value as Record<string, unknown>;
}
export async function sortTeacher(request: Request): Promise<string> {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) throw new SortSessionError("login_required", 401);
  const { auth, db } = getAdmin();
  const user = await auth.verifyIdToken(token);
  const profile = (await db.doc("users/" + user.uid).get()).data();
  const roles = profile?.roles && typeof profile.roles === "object" ? profile.roles as Record<string, unknown> : {};
  if (!profile || (! ["teacher", "admin"].includes(String(profile.role)) && roles.teacher !== true && roles.admin !== true)) throw new SortSessionError("not_allowed", 403);
  return user.uid;
}
export function sortParticipantCookie(request: NextRequest, id: string): string | undefined {
  return request.cookies.get(sortCookieName(id))?.value;
}
