import OpenAI from "openai";
import { needsEmailVerification } from "@/lib/emailVerificationGuard";
import { parseExploreGeneration, readExploreGenerationResult } from "@/lib/explore/generation";
import { DRAFT_KINDS, MANUSCRIPT_BATCH } from "@/lib/explore/routeManuscript";
import { exploreGenerationPrompt } from "@/lib/explore/generationPrompt";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { reserveServerFeature } from "@/lib/serverFeatureGuard";

export const runtime = "nodejs";
export const maxDuration = 65;

const stopSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "text", "clue"],
  properties: { title: { type: "string" }, text: { type: "string" }, clue: { type: "string" } },
};

function reply(body: unknown, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return reply({ error: "Sign in required" }, 401);
  let release: (() => Promise<void>) | null = null;
  try {
    const { auth, db } = getAdmin();
    const actor = await auth.verifyIdToken(token, true);
    if (actor.firebase.sign_in_provider === "anonymous" || needsEmailVerification(actor)) {
      return reply({ error: "Verified teacher account required" }, 403);
    }
    const profile = (await db.doc(`users/${actor.uid}`).get()).data();
    if (profile?.role !== "teacher") return reply({ error: "Teacher access required" }, 403);
    const raw = await req.text();
    if (raw.length > 64_000) return reply({ error: "Request too large" }, 413);
    const value: unknown = await Promise.resolve().then(() => JSON.parse(raw)).catch(() => null);
    const input = parseExploreGeneration(value);
    if (!input) return reply({ error: "Invalid guide input" }, 400);
    const batch = input.mode === "manuscripts" ? input.stops.slice(input.offset, input.offset + MANUSCRIPT_BATCH) : null;
    const count = input.mode === "manuscripts" ? batch!.length : input.mode === "stop" ? 1 : input.count;
    const schema = batch ? {
      type: "object", additionalProperties: false, required: ["id", "text", "kind", "task"],
      properties: { id: { type: "string", enum: batch.map(stop => stop.id) }, text: { type: "string" },
        kind: { type: "string", enum: [...DRAFT_KINDS] }, task: { type: "string" } },
    } : stopSchema;
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return reply({ error: "Draft generation unavailable" }, 503);
    release = await reserveServerFeature({ ...profile, db, uid: actor.uid, feature: "ai_generate_text" });
    if (!release) return reply({ error: "Generation quota unavailable" }, 403);
    const client = new OpenAI({ apiKey, maxRetries: 0, timeout: 53_000 });
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      store: false,
      max_output_tokens: Math.min(6000, 400 + count * (input.words * 2 + 160)),
      input: exploreGenerationPrompt(input),
      text: { format: { type: "json_schema", name: "explore_draft", strict: true, schema: {
        type: "object", additionalProperties: false, required: ["stops"],
        properties: { stops: { type: "array", items: schema } },
      } } },
    }, { signal: req.signal });
    const stops = readExploreGenerationResult(JSON.parse(response.output_text), input);
    if (!stops) throw new Error("Unexpected draft");
    release = null;
    return reply({ stops }, 200);
  } catch (error) {
    if (release) {
      await release().catch(() => console.error("Explore could not release a failed generation quota reservation"));
    }
    const status = accountErrorStatus(error);
    if (!status) console.error("Explore draft generation failed", error instanceof Error ? error.name : "Unknown error", error instanceof OpenAI.APIError ? error.status : undefined);
    return reply({ error: "Draft generation unavailable" }, status ?? 502);
  }
}
