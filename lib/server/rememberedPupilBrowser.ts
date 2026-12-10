import "server-only";

import { createHash, randomBytes } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import type { NextRequest, NextResponse } from "next/server";

export const rememberedPupilBrowserTtlMs = 30 * 24 * 60 * 60_000;
export type RememberedPupilBrowser = { existingId: string | null; freshId: string | null };

const cookieIsSecure = process.env.NODE_ENV === "production";
const cookieName = cookieIsSecure ? "__Host-321_pupil_browser" : "321_pupil_browser";
const cookieOptions = { httpOnly: true, secure: cookieIsSecure, sameSite: "strict", path: "/" } as const;

export function rememberedPupilBrowserEnabled() {
  return process.env.NEXT_PUBLIC_PRIVATE_PUPIL_REMEMBER_BROWSER === "true";
}

export function isPupilBrowserSameOrigin(request: NextRequest) {
  // Next can normalize a listener's hostname (for example 127.0.0.1 to
  // localhost). The Host header contains the origin the browser connected to.
  const host = request.headers.get("host")?.toLowerCase() ?? request.nextUrl.host;
  return request.headers.get("origin") === `${request.nextUrl.protocol}//${host}`;
}

function tokenId(token: string) {
  return createHash("sha256").update(token, "ascii").digest("hex");
}

export function getRememberedPupilBrowserId(request: NextRequest) {
  const token = request.cookies.get(cookieName)?.value;
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? tokenId(token) : null;
}

export function rememberedPupilBrowserRef(db: Firestore, id: string) {
  return db.collection("spaceRememberedPrivateBrowsers").doc(id);
}

export function rememberedPupilBrowserSessionRef(db: Firestore, uid: string) {
  return db.collection("spaceRememberedPrivateBrowserSessions").doc(uid);
}

export function prepareRememberedPupilBrowser(request: NextRequest, remember: boolean) {
  if (!rememberedPupilBrowserEnabled() || !isPupilBrowserSameOrigin(request)) return undefined;
  const existingId = getRememberedPupilBrowserId(request);
  const freshToken = remember ? randomBytes(32).toString("base64url") : null;
  if (!existingId && !freshToken) return undefined;
  return { proof: { existingId, freshId: freshToken ? tokenId(freshToken) : null }, freshToken };
}

export function setRememberedPupilBrowserCookie(response: NextResponse, token: string) {
  response.cookies.set(cookieName, token, { ...cookieOptions, maxAge: rememberedPupilBrowserTtlMs / 1000 });
}

export function clearRememberedPupilBrowserCookie(response: NextResponse) {
  response.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
}
