import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { documentId } from "@/lib/server/schoolSpacePupilCode";
import { runCapacityTransaction } from "@/lib/server/runCapacityTransaction";
import { managePrivatePupilCode, managePrivatePupilRequests, PrivatePupilCodeError, privatePupilCodeEnabled } from "@/lib/server/privatePupilCode";

const json = (body: unknown, status = 200) => NextResponse.json(body, {
  status, headers: { "Cache-Control": "private, no-store" },
});

async function handle(request: Request, method: "GET" | "POST") {
  try {
    if (!privatePupilCodeEnabled()) return json({ error: "not_found" }, 404);
    const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return json({ error: "unauthorized" }, 401);
    const { auth, db } = getAdmin();
    const decoded = await auth.verifyIdToken(token, true);
    if (decoded.firebase?.sign_in_provider === "anonymous") return json({ error: "forbidden" }, 403);
    const params = new URL(request.url).searchParams;
    const input = method === "POST" ? await request.json().catch(() => null) : null;
    if (method === "POST" && (!input || typeof input !== "object" || Array.isArray(input))) {
      return json({ error: "invalid_request" }, 400);
    }
    const spaceId = documentId(method === "POST" ? input.spaceId : params.get("spaceId"));
    if (!spaceId) return json({ error: "invalid_request" }, 400);
    const action = method === "POST" ? input.action : params.get("section") === "devices" ? "devices" : "read";
    const codeAction = method === "POST" ? ["issue", "rotate", "revoke-device"].includes(action) : params.has("memberId");
    if (codeAction) {
      const memberId = documentId(method === "POST" ? input.memberId : params.get("memberId"));
      const deviceId = action === "revoke-device" ? documentId(input.deviceId) : undefined;
      if (!memberId || (action === "revoke-device" && !deviceId)) return json({ error: "invalid_request" }, 400);
      return json(await runCapacityTransaction(db, tx => managePrivatePupilCode(db, tx, decoded, spaceId, memberId, action, deviceId || undefined)));
    }
    const response = await runCapacityTransaction(db, tx => managePrivatePupilRequests(db, tx, decoded, spaceId, input ?? undefined));
    return json(response, "error" in response ? 400 : 200);
  } catch (error) {
    if (error instanceof PrivatePupilCodeError) return json({ error: error.message }, error.status);
    return json({ error: "private_code_unavailable" }, accountErrorStatus(error) ?? 500);
  }
}

export const GET = (request: Request) => handle(request, "GET");
export const POST = (request: Request) => handle(request, "POST");
