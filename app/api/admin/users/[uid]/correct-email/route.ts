import "server-only";

import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { correctStudentEmail, StudentEmailCorrectionError } from "@/lib/security/correctStudentEmail.server";

export const runtime = "nodejs";
export const maxDuration = 30;

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

function parseEmail(input: unknown) {
  if (typeof input !== "string") return null;
  const email = input.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export async function POST(req: Request, { params }: { params: Promise<{ uid: string }> }) {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) return json({ error: "unauthorized" }, 401);
  const { uid } = await params;
  if (!uid || uid.length > 128 || uid === "." || uid === ".." || /[/\s]/.test(uid)) {
    return json({ error: "invalid_request" }, 400);
  }

  try {
    const { auth, db } = getAdmin();
    const actor = await auth.verifyIdToken(token, true);
    const body = await req.json().catch(() => null);
    const currentEmail = parseEmail(body?.currentEmail);
    const newEmail = parseEmail(body?.newEmail);
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
    if (!currentEmail || !newEmail || currentEmail === newEmail || !reason || reason.length > 300) {
      return json({ error: "invalid_request" }, 400);
    }

    return json(await correctStudentEmail(auth, db, actor, uid, { currentEmail, newEmail, reason }));
  } catch (error) {
    if (error instanceof StudentEmailCorrectionError) return json({ error: error.code }, error.status);
    const status = accountErrorStatus(error) ?? 503;
    return json({ error: status === 401 ? "unauthorized" : status === 403 ? "forbidden" : "correction_unavailable" }, status);
  }
}
