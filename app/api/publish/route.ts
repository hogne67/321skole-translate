import { canPublishQuizToLibrary, isQuizContent } from "@/lib/quizPublishing";
import { assertQuizOpenSource, publicQuizFields, publicQuizRatings, quizSourceCollection, verifiedQuizSource } from "@/lib/quizPublishing.server";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { assertPublishedBinding, PublicationAccessError } from "@/lib/security/publicationAccess.server";
// app/api/publish/route.ts
import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { createHash } from "crypto";
import { hasTeacherReviewApproval } from "@/lib/lessons/server/factCheck";
import { getAdmin } from "@/lib/firebaseAdmin";
import { currentPosterAttachments } from "@/lib/learningPosters/attachmentsPolicy.server";
import { emailVerificationRequiredResponse, needsEmailVerification } from "@/lib/emailVerificationGuard";
import { stageLibraryAudioPilot } from "@/lib/audio/libraryAudioPilot.server";

export const runtime = "nodejs";

type Visibility = "public" | "unlisted" | "private";

function bool(v: unknown) {
  return v === true;
}

function isVisibility(v: unknown): v is Visibility {
  return v === "public" || v === "unlisted" || v === "private";
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function textHash(text: string): string {
  return createHash("sha256").update(text.trim().replace(/\s+/g, " "), "utf8").digest("hex");
}

function containsAny(haystack: string, needles: string[]): boolean {
  return needles.some((needle) => haystack.includes(needle));
}

function inferFactCheckRequired(draft: Record<string, unknown>): { required: boolean; reason: string } {
  const rawAiQuality = draft.aiQuality;
  const hasAiQuality = isRecord(rawAiQuality);
  const aiQuality: Record<string, unknown> = hasAiQuality ? rawAiQuality : {};
  if (aiQuality.factCheckRequired === true) {
    if (aiQuality.generatedWith === "manual") {
      return { required: false, reason: "" };
    }
    return {
      required: true,
      reason: typeof aiQuality.factCheckReason === "string" ? aiQuality.factCheckReason : "marked",
    };
  }

  if (hasAiQuality) {
    return { required: false, reason: "" };
  }

  const textType = String(draft.textType ?? draft.texttype ?? "").toLocaleLowerCase();
  const topic = String(draft.topic ?? draft.prompt ?? draft.title ?? "").toLocaleLowerCase();
  const combined = `${textType} ${topic}`;

  if (
    containsAny(combined, [
      "saktekst",
      "factual",
      "texto informativo",
      "biografi",
      "biography",
      "person",
      "historisk",
      "historical",
      "historie",
    ])
  ) {
    return { required: true, reason: "sensitive_type_or_topic" };
  }

  return { required: false, reason: "" };
}

function isTeacherProfile(profile: Record<string, unknown>): boolean {
  const role = String(profile.role ?? "").toLowerCase();
  if (role === "teacher") return true;

  const roles = isRecord(profile.roles) ? (profile.roles as Record<string, unknown>) : null;
  return roles ? bool(roles.teacher) : false;
}

function isAdminProfile(profile: Record<string, unknown>): boolean {
  const role = String(profile.role ?? "").toLowerCase();
  if (role === "admin") return true;

  const roles = isRecord(profile.roles) ? (profile.roles as Record<string, unknown>) : null;
  return roles ? bool(roles.admin) : false;
}

function isActivePartnerProfile(profile: Record<string, unknown>): boolean {
  return profile.partnerAccess === true && String(profile.partnerStatus ?? "").toLowerCase() === "active";
}

export async function POST(req: Request) {
  const { auth, db } = getAdmin();

  // --- Auth ---
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) {
    return NextResponse.json({ error: "Missing Authorization Bearer token" }, { status: 401 });
  }

  let uid: string;
  try {
    const decoded = await auth.verifyIdToken(token);
    if (needsEmailVerification(decoded)) {
      return emailVerificationRequiredResponse();
    }
    uid = decoded.uid;
  } catch (accountError) {
    return NextResponse.json({ error: "Invalid token" }, { status: (accountErrorStatus(accountError) ?? 401) });
  }

  // --- Input ---
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const idRaw = body.id ?? body.lessonId;
  const draftId = typeof idRaw === "string" ? idRaw : undefined;

  const visibility = body.visibility;
  if (!isVisibility(visibility)) {
    return NextResponse.json({ error: "Explicit visibility is required." }, { status: 400 });
  }
  const showInLibrary = visibility === "public" ? body.showInLibrary !== false : false;

  if (!draftId) return NextResponse.json({ error: "Missing id/lessonId" }, { status: 400 });

  const now = FieldValue.serverTimestamp();

  // --- Load user profile ---
  const userRef = db.doc(`users/${uid}`);
  const userSnap = await userRef.get();
  if (!userSnap.exists) {
    return NextResponse.json({ error: `Missing user profile (users/${uid})` }, { status: 400 });
  }

  const profile = ((userSnap.data() ?? {}) as Record<string, unknown>) || {};
  const caps = isRecord(profile.caps) ? (profile.caps as Record<string, unknown>) : {};
  const canPublishByCaps = bool(caps.publish);

  const isAdmin = isAdminProfile(profile);
  const isTeacher = isTeacherProfile(profile);
  const isActivePartner = isActivePartnerProfile(profile);

  // ✅ Authorization: admin OR teacher OR active partner OR caps.publish
  const canPublish = isAdmin || isTeacher || isActivePartner || canPublishByCaps;

  if (!canPublish) {
    await db.collection("auditEvents").add({
      type: "PUBLISH_BLOCKED",
      uid,
      lessonId: draftId,
      ts: now,
      meta: {
        reason: "NOT_ALLOWED_TO_PUBLISH",
        role: profile.role ?? null,
        rolesAdmin: isRecord(profile.roles) ? bool((profile.roles as Record<string, unknown>).admin) : false,
        rolesTeacher: isRecord(profile.roles) ? bool((profile.roles as Record<string, unknown>).teacher) : false,
        partnerAccess: profile.partnerAccess === true,
        partnerStatus: profile.partnerStatus ?? null,
        capsPublish: canPublishByCaps,
      },
    });

    return NextResponse.json(
      {
        error:
          "Publishing not allowed (requires role=teacher, roles.teacher=true, active partner, caps.publish=true, or admin). " +
          `role=${String(profile.role)} admin=${String(isAdmin)} teacher=${String(isTeacher)} caps.publish=${String(
            canPublishByCaps
          )} partner=${String(isActivePartner)}`,
      },
      { status: 403 }
    );
  }

  // --- Load draft ---
  const draftRefA = db.doc(`lessons/${draftId}`);
  const draftSnapA = await draftRefA.get();

  const draftRefB = db.doc(`texts/${draftId}`);
  const draftSnapB = draftSnapA.exists ? null : await draftRefB.get();

  const draftSnap = draftSnapA.exists ? draftSnapA : draftSnapB;
  const draftPath = draftSnapA.exists
    ? `lessons/${draftId}`
    : draftSnapB?.exists
      ? `texts/${draftId}`
      : null;

  if (!draftSnap || !draftSnap.exists) {
    await db.collection("auditEvents").add({
      type: "PUBLISH_BLOCKED",
      uid,
      lessonId: draftId,
      ts: now,
      meta: { reason: "DRAFT_NOT_FOUND" },
    });

    return NextResponse.json({ error: "Draft not found in lessons/ or texts/" }, { status: 404 });
  }

  const draft = ((draftSnap.data() ?? {}) as Record<string, unknown>) || {};
  const ownerId = typeof draft.ownerId === "string" ? draft.ownerId : null;
  const importedFromQuizLibrary =
    draft.source === "321quiz-library" ||
    (typeof draft.sourcePublishedQuizId === "string" && draft.sourcePublishedQuizId.trim().length > 0);

  // Ikke-admin kan kun publisere egne utkast
  if (!isAdmin && ownerId !== uid) {
    await db.collection("auditEvents").add({
      type: "PUBLISH_BLOCKED",
      uid,
      lessonId: draftId,
      ts: now,
      meta: { reason: "NOT_OWNER", draftPath, ownerId },
    });
    return NextResponse.json({ error: "Not owner of draft" }, { status: 403 });
  }

  const effectiveOwnerId = ownerId || uid;
  const sourceSnap = visibility === "private" ? null : await db.collection(quizSourceCollection).doc(draftId).get();
  const isQuizDraft = sourceSnap?.exists === true || isQuizContent(draft);
  const effectiveShowInLibrary = isQuizDraft ? false : showInLibrary;
  let openQuizSource: "topic" | "paste" | null = null;

  if (importedFromQuizLibrary && visibility === "public") {
    await db.collection("auditEvents").add({
      type: "PUBLISH_BLOCKED",
      uid,
      lessonId: draftId,
      ts: now,
      meta: { reason: "IMPORTED_LIBRARY_QUIZ_PUBLIC_PUBLISH_BLOCKED", draftPath },
    });

    return NextResponse.json(
      { error: "Quizzes imported from the library cannot be published back to the public library." },
      { status: 400 }
    );
  }

  if (isQuizDraft && visibility !== "private") {
    try {
      const source = verifiedQuizSource(sourceSnap?.data(), effectiveOwnerId);
      assertQuizOpenSource(source, draft);
      openQuizSource = source;
      if (visibility === "public" && !canPublishQuizToLibrary(profile)) {
        throw new PublicationAccessError("Bare godkjente lærere og aktive partnere kan publisere i 321Quiz-biblioteket.");
      }
    } catch (error) {
      if (error instanceof PublicationAccessError) return NextResponse.json({ error: error.message }, { status: error.status });
      throw error;
    }
  }

  const factCheckRequirement = inferFactCheckRequired(draft);
  const teacherReview = (await db.collection("lessonFactChecks").doc(draftId).get()).data();
  if (teacherReview || factCheckRequirement.required) {
    const aiQuality = isRecord(draft.aiQuality) ? draft.aiQuality : {};
    const sourceText = String(draft.sourceText ?? draft.text ?? "").trim();
    const checkedTextHash = typeof aiQuality.checkedTextHash === "string" ? aiQuality.checkedTextHash : "";
    const factChecked = teacherReview
      ? hasTeacherReviewApproval(draft, teacherReview)
      : aiQuality.factChecked === true && checkedTextHash === textHash(sourceText);

    if (!factChecked) {
      await db.collection("auditEvents").add({
        type: "PUBLISH_BLOCKED",
        uid,
        lessonId: draftId,
        ts: now,
        meta: {
          reason: "FACT_CHECK_REQUIRED",
          draftPath,
          factCheckReason: factCheckRequirement.reason,
        },
      });

      return NextResponse.json(
        {
          error:
            "Extra fact check is required before publishing this text. " +
            "Open the editor, run the fact check and confirm that you have reviewed the comments, text, tasks and answer keys.",
          code: "FACT_CHECK_REQUIRED",
          reason: factCheckRequirement.reason,
        },
        { status: 400 }
      );
    }
  }

  // --- Build published doc (signed snapshot) ---
  const existingPublishedId =
    typeof draft.activePublishedId === "string" && draft.activePublishedId.trim()
      ? draft.activePublishedId.trim()
      : typeof draft.publishedLessonId === "string" && draft.publishedLessonId.trim()
        ? draft.publishedLessonId.trim()
        : null;
  const publishedRef = existingPublishedId
    ? db.collection("published_lessons").doc(existingPublishedId)
    : db.collection("published_lessons").doc();
  const publishedId = publishedRef.id;

  const att =
    profile.publisherAttestation && typeof profile.publisherAttestation === "object"
      ? (profile.publisherAttestation as Record<string, unknown>)
      : null;

  const signedBy = {
    uid,
    nameSnapshot: typeof profile.displayName === "string" ? profile.displayName : "",
    emailSnapshot: typeof profile.email === "string" ? profile.email : "",
    orgSnapshot:
      profile.org && typeof profile.org === "object" ? (profile.org as Record<string, unknown>) : {},
    attestationVersion: att && typeof att.version === "number" ? att.version : null,
    signedAt: now,
    viaAdmin: isAdmin && effectiveOwnerId !== uid,
  };

  const publishedDoc = {
    ...(openQuizSource ? publicQuizFields(draft, openQuizSource) : { ...draft, learningPosterAttachments: currentPosterAttachments(draft) }),

    // Correct linkage
    lessonId: draftId,
    publishedId,
    ownerId: effectiveOwnerId,
    isActive: true,

    // Publish metadata
    visibility,
    publishVisibility: visibility,
    publish: { ...(!openQuizSource && isRecord(draft.publish) ? draft.publish : {}), state: "published", visibility },
    showInLibrary: effectiveShowInLibrary,
    status: "published",
    publishedAt: now,
    updatedAt: now,

    signedBy: openQuizSource ? { nameSnapshot: signedBy.nameSnapshot } : signedBy,

    moderation: {
      status: "pending",
      checkedAt: now,
      model: "none-yet",
    },
  };

  try {
    await db.runTransaction(async tx => {
      const [currentDraft, currentPublished] = await Promise.all([tx.get(draftSnap.ref), tx.get(publishedRef)]);
      if (!currentDraft.exists || !currentDraft.updateTime?.isEqual(draftSnap.updateTime!)) throw new PublicationAccessError("Draft changed; try again", 409);
      assertPublishedBinding(currentPublished.data(), effectiveOwnerId, draftId);
      if (openQuizSource && visibility === "public" && !canPublishQuizToLibrary((await tx.get(userRef)).data())) {
        throw new PublicationAccessError("Bare godkjente lærere og aktive partnere kan publisere i 321Quiz-biblioteket.");
      }
      if (!isQuizDraft) await stageLibraryAudioPilot(tx, publishedId, publishedDoc);
      if (openQuizSource) tx.set(publishedRef, { ...publishedDoc, ...publicQuizRatings(currentPublished.data()) });
      else tx.set(publishedRef, publishedDoc, { merge: true });
      tx.set(draftSnap.ref, {
        status: "published",
        activePublishedId: publishedId,
        publishedLessonId: publishedId,
        publishVisibility: visibility,
        showInLibrary: effectiveShowInLibrary,
        publish: { visibility, state: "published" },
        publishedAt: now,
        updatedAt: now,
      }, { merge: true });
    });
  } catch (error) {
    if (error instanceof PublicationAccessError) return NextResponse.json({ error: error.message }, { status: error.status });
    throw error;
  }
  await db.collection("auditEvents").add({
    type: "PUBLISH_SUCCESS",
    uid,
    lessonId: draftId,
    publishedLessonId: publishedId,
    ts: now,
    meta: { draftPath, visibility, isAdminPublish: isAdmin, effectiveOwnerId },
  });

  return NextResponse.json({
    ok: true,
    publishedLessonId: publishedId,
    publishedId,
    lessonId: draftId,
  });
}
