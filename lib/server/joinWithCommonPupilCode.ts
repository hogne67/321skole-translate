import "server-only";

import { isIP } from "node:net";
import type { DecodedIdToken } from "firebase-admin/auth";
import { Timestamp, type Firestore } from "firebase-admin/firestore";
import { joinText } from "@/lib/spaceJoinPolicy";
import { commonPupilCodeAttemptKey, commonPupilCodeConfigured, findCommonPupilCode, hasCommonPupilCodeFormat } from "./commonPupilCode";
import { enterPrivatePupilCode, privatePupilCodeEnabled, PrivatePupilCodeError } from "./privatePupilCode";
import type { RememberedPupilBrowser } from "./rememberedPupilBrowser";
import { runCapacityTransaction } from "./runCapacityTransaction";
import { enterSchoolPupilWithCode } from "./schoolSpacePupilCode";

const failureWindowMs = 5 * 60_000;
const sessionFailureLimit = 8;
const networkFailureLimit = 120;
const invalidCode = { body: { error: "invalid_student_code" }, status: 403 } as const;
const tooManyAttempts = { body: { error: "student_code_attempts" }, status: 429 } as const;
const switchSession = { body: { ok: true, preview: true, switchRequired: true }, status: 200 } as const;

function clientNetwork(headers: Headers) {
  // Vercel supplies this header. Other hosts share a bucket until a trusted source is configured.
  const address = process.env.VERCEL === "1" ? headers.get("x-vercel-forwarded-for")?.trim() : null;
  return address && isIP(address) ? address.toLowerCase() : "shared";
}

export async function joinWithCommonPupilCode(db: Firestore, decoded: DecodedIdToken, headers: Headers,
  body: Record<string, unknown>, rememberedBrowser?: RememberedPupilBrowser) {
  if (process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED !== "true" || !commonPupilCodeConfigured()) {
    return { body: { error: "common_pupil_code_unavailable" }, status: 503 } as const;
  }
  if (decoded.firebase?.sign_in_provider !== "anonymous") {
    return { body: { error: "common_pupil_code_guest_required" }, status: 403 } as const;
  }
  const code = joinText(body.studentCode).toUpperCase();
  if (!hasCommonPupilCodeFormat(code) || (body.submit !== true && body.statusOnly !== true)) return invalidCode;

  const failures = db.collection("spaceCommonPupilCodeAttempts");
  const session = failures.doc(commonPupilCodeAttemptKey("session", decoded.uid));
  const network = failures.doc(commonPupilCodeAttemptKey("network", clientNetwork(headers)));
  return runCapacityTransaction(db, async tx => {
    const now = Date.now();
    const buckets = (await tx.getAll(session, network)).map(snapshot => {
      const expiry: unknown = snapshot.get("expiresAt");
      const current = expiry instanceof Timestamp && expiry.toMillis() > now;
      return {
        ref: snapshot.ref,
        expiresAt: current ? expiry : Timestamp.fromMillis(now + failureWindowMs),
        failures: current ? Number(snapshot.get("failures")) || 0 : 0,
      };
    });
    if (buckets[0].failures >= sessionFailureLimit || buckets[1].failures >= networkFailureLimit) return tooManyAttempts;

    function rejectCode() {
      for (const { ref, expiresAt, failures } of buckets) tx.set(ref, { expiresAt, failures: failures + 1 });
      return invalidCode;
    }

    const target = await findCommonPupilCode(db, tx, code);
    if (!target) return rejectCode();
    if (target.kind === "school") {
      const result = await enterSchoolPupilWithCode({ db, tx, decoded, schoolId: target.scopeId, studentCode: code });
      if ("error" in result) return result.error === "student_code_attempts" ? tooManyAttempts : rejectCode();
      if (result.preview) return switchSession;
      return { body: result, status: 200 } as const;
    }

    if (!privatePupilCodeEnabled()) return rejectCode();
    try {
      const result = await enterPrivatePupilCode(db, tx, decoded, {
        teacherId: target.scopeId, studentCode: code, submit: body.submit === true, statusOnly: body.statusOnly === true,
      }, rememberedBrowser);
      return "error" in result ? rejectCode() : { body: result, status: 200 } as const;
    } catch (error) {
      if (!(error instanceof PrivatePupilCodeError)) throw error;
      if (error.message === "student_code_attempts") return tooManyAttempts;
      if (error.message === "identity_conflict") return switchSession;
      if (error.message === "request_rejected" || error.message === "request_expired") {
        return { body: { error: error.message }, status: 409 } as const;
      }
      return rejectCode();
    }
  });
}
