import "server-only";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdmin } from "@/lib/firebaseAdmin";
import { isRecord, safeString } from "@/lib/quizSessions";
import { canReadOpenQuiz, isQuizContent } from "@/lib/quizPublishing";
import { assertQuizOpenSource, publicQuizFields, publicQuizRatings, quizSourceCollection, verifiedQuizSource } from "@/lib/quizPublishing.server";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { assertPublishedBinding, PublicationAccessError } from "@/lib/security/publicationAccess.server";

export async function POST(req: Request) {
  try {
    const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return NextResponse.json({ error: "Missing Authorization Bearer token" }, { status: 401 });
    const body = (await req.json().catch(() => ({}))) as { lessonId?: unknown };
    const lessonId = safeString(body.lessonId);
    if (!lessonId || lessonId.includes("/")) return NextResponse.json({ error: "Missing lessonId" }, { status: 400 });

    const { auth, db } = getAdmin();
    const { uid } = await auth.verifyIdToken(token);
    const lessonRef = db.collection("lessons").doc(lessonId);
    const userRef = db.collection("users").doc(uid);
    const sourceRef = db.collection(quizSourceCollection).doc(lessonId);
    const newPublishedRef = db.collection("published_lessons").doc();
    const auditRef = db.collection("auditEvents").doc();
    const now = FieldValue.serverTimestamp();

    const publishedId = await db.runTransaction(async tx => {
      const [lessonSnap, userSnap, sourceSnap] = await Promise.all([
        tx.get(lessonRef), tx.get(userRef), tx.get(sourceRef),
      ]);
      const draft = lessonSnap.data();
      if (!draft) throw new PublicationAccessError("Quiz not found", 404);
      const user = userSnap.data() ?? {};
      const isAdmin = user.role === "admin" || (isRecord(user.roles) && user.roles.admin === true);
      const ownerId = safeString(draft.ownerId || draft.uid);
      if (ownerId !== uid && !isAdmin) throw new PublicationAccessError("Not allowed");
      if (!sourceSnap.exists && !isQuizContent(draft)) throw new PublicationAccessError("Only quizzes can be shared this way", 400);
      const effectiveOwnerId = ownerId || uid;
      const source = verifiedQuizSource(sourceSnap.data(), effectiveOwnerId);
      assertQuizOpenSource(source, draft);

      const activeId = safeString(draft.activePublishedId);
      const activeRef = activeId ? db.collection("published_lessons").doc(activeId) : null;
      const active = activeRef ? (await tx.get(activeRef)).data() : undefined;
      assertPublishedBinding(active, effectiveOwnerId, lessonId);
      if (activeRef && active && canReadOpenQuiz(active)) {
        if (active.quizSource === source) return activeRef.id;
        const visibility = active.visibility === "public" ? "public" : "unlisted";
        tx.set(activeRef, {
          ...publicQuizFields(active, source),
          ...publicQuizRatings(active),
          lessonId, ownerId: effectiveOwnerId, publishedId: activeRef.id,
          isActive: true, visibility, publishVisibility: visibility,
          publish: { state: "published", visibility },
          showInLibrary: false, status: "published",
          publishedAt: active.publishedAt ?? now, updatedAt: now,
          signedBy: { nameSnapshot: isRecord(active.signedBy) ? safeString(active.signedBy.nameSnapshot) : "" },
        });
        return activeRef.id;
      }

      tx.set(newPublishedRef, {
        ...publicQuizFields(draft, source),
        lessonId, ownerId: effectiveOwnerId, publishedId: newPublishedRef.id,
        isActive: true, visibility: "unlisted", publishVisibility: "unlisted",
        publish: { state: "published", visibility: "unlisted" },
        showInLibrary: false, status: "published",
        publishedAt: now, updatedAt: now,
        signedBy: { nameSnapshot: safeString(user.displayName) },
        moderation: { status: "not_required", checkedAt: now, model: "quiz-share" },
      });
      tx.set(lessonRef, {
        status: "published",
        activePublishedId: newPublishedRef.id,
        publishVisibility: "unlisted",
        showInLibrary: false,
        publish: { state: "published", visibility: "unlisted" },
        updatedAt: now,
      }, { merge: true });
      tx.create(auditRef, {
        type: "QUIZ_SHARE_LINK_CREATED", uid, lessonId, publishedLessonId: newPublishedRef.id, ts: now,
        meta: { visibility: "unlisted", effectiveOwnerId },
      });
      return newPublishedRef.id;
    });

    return NextResponse.json({ ok: true, publishedId, publishedLessonId: publishedId, lessonId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not prepare quiz sharing";
    const status = error instanceof PublicationAccessError ? error.status : accountErrorStatus(error) ?? 500;
    return NextResponse.json({ error: message }, { status });
  }
}
