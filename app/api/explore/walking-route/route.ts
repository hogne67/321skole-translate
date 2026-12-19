import { needsEmailVerification } from "@/lib/emailVerificationGuard";
import { pedestrianRequest, pedestrianResult, walkingPoints } from "@/lib/explore/walkingRequest";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";

export const runtime = "nodejs";
export const maxDuration = 20;

function reply(status: number, legs?: string[]) {
  return Response.json(legs ? { legs } : { error: "walking_route_unavailable" }, {
    status, headers: { "Cache-Control": "private, no-store", ...(status === 429 ? { "Retry-After": "5" } : {}) },
  });
}

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return reply(401);
  try {
    const { auth, db } = getAdmin();
    const actor = await auth.verifyIdToken(token, true);
    if (actor.firebase.sign_in_provider === "anonymous" || needsEmailVerification(actor)) return reply(403);
    if ((await db.doc("users/" + actor.uid).get()).data()?.role !== "teacher") return reply(403);
    if (process.env.EXPLORE_WALKING_ROUTER !== "valhalla-demo") return reply(503);
    if (Number(req.headers.get("content-length")) > 4096) return reply(413);
    const raw = await req.text();
    if (raw.length > 4096) return reply(413);
    let data: unknown;
    try { data = JSON.parse(raw); } catch { return reply(400); }
    const points = walkingPoints(data);
    if (!points) return reply(422);

    // Shared throttle across instances. Store no request data or user identifier.
    const limit = db.doc("exploreServiceLimits/walking");
    const available = await db.runTransaction(async tx => {
      const last = (await tx.get(limit)).data()?.requestedAt;
      const now = Date.now();
      if (typeof last === "number" && now - last < 5000) return false;
      tx.set(limit, { requestedAt: now });
      return true;
    });
    if (!available) return reply(429);

    const response = await fetch("https://valhalla1.openstreetmap.de/route", {
      method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(12_000),
      headers: { "Content-Type": "application/json", "X-Client-Id": "321school.com",
        "User-Agent": "321school-Turbygger/1.0 (+https://321school.com)" },
      body: JSON.stringify(pedestrianRequest(points)),
    });
    if (!response.ok) return reply(response.status === 429 ? 429 : response.status === 400 ? 422 : 503);
    const legs = pedestrianResult(await response.json(), points);
    return legs ? reply(200, legs) : reply(422);
  } catch (error) {
    return reply(accountErrorStatus(error) ?? 503);
  }
}
