import { getEffectiveStudentModeForAccount } from "@/lib/studentAccessMode.server";
import { NextResponse } from "next/server";
import { getAdmin, getAdminApp } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { getFeatureStatusAdmin, consumeFeatureAdmin } from "@/lib/featureGuardAdmin";
import { getEffectivePlan } from "@/lib/featureAccess";
import { needsEmailVerification, emailVerificationRequiredWebResponse } from "@/lib/emailVerificationGuard";
import { LANGUAGES } from "@/lib/languages";
import { AUDIO_UPLOAD_REQUIRED, supportsListeningRealtime } from "@/lib/listeningTests/audioAvailability";
import { MAX_LISTENING_AUDIO_BYTES } from "@/lib/listeningTests/types";
import { InvalidRealtimeAudioError } from "@/lib/audio/realtime-reading-speech.server";
import { listeningRealtimeLanguage, synthesizeListeningMp3 } from "@/lib/audio/listening-realtime.server";

export const runtime = "nodejs";
export const maxDuration = 60;

function uploadRequired(status: 422 | 500 | 502 | 503 | 504) {
  return NextResponse.json(
    { code: AUDIO_UPLOAD_REQUIRED, error: "Upload an audio file for this listening test." },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(req: Request) {
  try {
    const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return NextResponse.json({error:"Unauthorized"},{status:401});
    const {auth,db}=getAdmin();
    const decoded=await auth.verifyIdToken(token);
    if(needsEmailVerification(decoded)) return emailVerificationRequiredWebResponse();
    const profile=(await db.doc(`users/${decoded.uid}`).get()).data()??{};
    const status=await getFeatureStatusAdmin({uid:decoded.uid,role:typeof profile.role==="string"?profile.role:"anonymous",
      plan:getEffectivePlan({plan:profile.plan,billing:profile.billing,partnerAccess:profile.partnerAccess,partnerStatus:profile.partnerStatus,schoolId:profile.schoolId,schoolRole:profile.schoolRole,schoolStatus:profile.schoolStatus}),
      studentAccessMode:await getEffectiveStudentModeForAccount(profile,decoded),feature:"producer_create_reading_test"});
    if(!status.allowed)return NextResponse.json({error:"Generator access unavailable",code:"QUOTA"},{status:403});
    const raw=await req.text();
    if(raw.length>20_000)return NextResponse.json({error:"Request too large"},{status:413});
    let body:Record<string,unknown>;
    try {const value:unknown=JSON.parse(raw);if(!value||typeof value!=="object"||Array.isArray(value))return NextResponse.json({error:"Invalid request"},{status:400});body=value as Record<string,unknown>;} catch {return NextResponse.json({error:"Invalid request"},{status:400});}
    const script=typeof body.script==="string"?body.script.trim():"";
    const level=typeof body.level==="string"?body.level:"";
    const language=LANGUAGES.find(item=>item.code===body.language);
    if(!script||script.length>4000||!["A1","A2","B1","B2","C1","C2"].includes(level)||!language){
      return NextResponse.json({error:"Invalid script, level or language"},{status:400});
    }
    req.signal.throwIfAborted();
    if (!supportsListeningRealtime(language.code)) return uploadRequired(422);

    const realtimeLanguage = listeningRealtimeLanguage(getAdminApp().options.projectId, language.code);
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!realtimeLanguage || !apiKey || typeof WebSocket !== "function") return uploadRequired(503);

    const timeout = AbortSignal.timeout(45_000);
    const signal = AbortSignal.any([req.signal, timeout]);
    let bytes: Buffer;
    try {
      bytes = await synthesizeListeningMp3(script, level, realtimeLanguage, apiKey, signal);
    } catch (error) {
      req.signal.throwIfAborted();
      if (timeout.aborted) return uploadRequired(504);
      return uploadRequired(error instanceof InvalidRealtimeAudioError ? 502 : 500);
    }
    if (!bytes.byteLength || bytes.byteLength > MAX_LISTENING_AUDIO_BYTES) return uploadRequired(502);
    req.signal.throwIfAborted();
    await consumeFeatureAdmin({ uid: decoded.uid, feature: "producer_create_reading_test" });
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, no-store",
        "Content-Disposition": 'inline; filename="listening-test.mp3"',
      },
    });
  } catch (error) {
    if (req.signal.aborted) return NextResponse.json({ error: "Cancelled" }, { status: 499 });
    return NextResponse.json({ error: "Audio generation failed" }, { status: accountErrorStatus(error) ?? 500 });
  }
}
