import { NextResponse, type NextRequest } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { getAdmin } from "@/lib/firebaseAdmin";
import {
  clearRememberedPupilBrowserCookie, getRememberedPupilBrowserId, isPupilBrowserSameOrigin,
  rememberedPupilBrowserEnabled, rememberedPupilBrowserRef, rememberedPupilBrowserSessionRef, rememberedPupilBrowserTtlMs,
} from "@/lib/server/rememberedPupilBrowser";
import { runCapacityTransaction } from "@/lib/server/runCapacityTransaction";

const noStore = { "Cache-Control": "private, no-store" };

export async function POST(request: NextRequest) {
  if (!rememberedPupilBrowserEnabled()) return NextResponse.json({ error: "not_found" }, { status: 404, headers: noStore });
  if (!isPupilBrowserSameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: noStore });
  try {
    const id = getRememberedPupilBrowserId(request);
    const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
    if (id || token) {
      const { auth, db } = getAdmin();
      const actor = token ? await auth.verifyIdToken(token, true).catch(() => null) : null;
      if (token && !actor) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: noStore });
      const uid = actor?.firebase?.sign_in_provider === "anonymous" ? actor.uid : null;

      await runCapacityTransaction(db, async tx => {
        const ids = new Set<string>();
        if (id) ids.add(id);
        if (uid) {
          const session = rememberedPupilBrowserSessionRef(db, uid);
          const issuedIds: unknown = (await tx.get(session)).get("issuedIds");
          if (Array.isArray(issuedIds)) {
            for (const issuedId of issuedIds) {
              if (typeof issuedId === "string" && /^[a-f0-9]{64}$/.test(issuedId)) ids.add(issuedId);
            }
          }
          // In-flight joins must not reissue a ticket from the session being left behind.
          tx.set(session, { forgotten: true, expiresAt: Timestamp.fromMillis(Date.now() + rememberedPupilBrowserTtlMs) });
        }
        for (const ticketId of ids) tx.delete(rememberedPupilBrowserRef(db, ticketId));
      });
    }
    const response = new NextResponse(null, { status: 204, headers: noStore });
    clearRememberedPupilBrowserCookie(response);
    return response;
  } catch {
    return NextResponse.json({ error: "pupil_browser_forget_failed" }, { status: 503, headers: noStore });
  }
}
