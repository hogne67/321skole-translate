import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus, assertActiveProfile } from "@/lib/security/accountAccess.server";

const legacyProgressFields = [
  "feedback", "readingProgress", "submittedAt", "reviewedAt",
  "archived", "studentArchived", "archivedAt", "deletedAt",
] as const;

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const lessonId: unknown = body?.lessonId;
  const title: unknown = body?.title;
  if (typeof lessonId !== "string" || !lessonId.trim() || lessonId.includes("/") || typeof title !== "string") {
    return NextResponse.json({ error: "Invalid lesson" }, { status: 400 });
  }

  try {
    const { auth, db } = getAdmin();
    const decoded = await auth.verifyIdToken(token);
    if (decoded.firebase.sign_in_provider === "anonymous") {
      return NextResponse.json({ error: "Sign in to save an assignment" }, { status: 403 });
    }

    const uid = decoded.uid;
    const id = `${uid}_${lessonId}`;
    if (Buffer.byteLength(id, "utf8") > 1500) {
      return NextResponse.json({ error: "Invalid lesson" }, { status: 400 });
    }
    const practiceRef = db.collection("practiceSubmissions").doc(id);
    const legacyRef = db.collection("submissions").doc(id);
    const profileRef = db.collection("users").doc(uid);

    const saved = await db.runTransaction(async (transaction) => {
      const [practice, legacy, profile] = await transaction.getAll(practiceRef, legacyRef, profileRef);
      assertActiveProfile(profile.data(), decoded);
      if (practice.exists) return practice.get("uid") === uid;

      const older = legacy.data();
      const previous = older?.uid === uid &&
        !older.spaceId && !older.assignmentId && !older.courseId && older.source !== "course" &&
        (older.lessonId === lessonId || older.publishedLessonId === lessonId)
        ? older
        : undefined;
      const previousStatus = previous?.status || previous?.state || previous?.publishStatus;
      const status = typeof previousStatus === "string" && previousStatus.trim()
        ? previousStatus
        : previous ? (previous.reviewedAt ? "reviewed" : "submitted") : "draft";
      const answers = previous?.answers;
      const progress = previous ? Object.fromEntries(
        legacyProgressFields.filter((field) => previous[field] !== undefined).map((field) => [field, previous[field]])
      ) : {};
      const now = FieldValue.serverTimestamp();

      transaction.create(practiceRef, {
        uid,
        lessonId,
        publishedLessonId: lessonId,
        title: title.trim() || "Untitled",
        kind: "practice",
        source: "library",
        answers: answers && typeof answers === "object" && !Array.isArray(answers) ? answers : {},
        status,
        createdAt: previous?.createdAt ?? now,
        updatedAt: previous?.updatedAt ?? previous?.submittedAt ?? previous?.createdAt ?? now,
        ...progress,
      });
      return true;
    });

    return saved
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: "Forbidden" }, { status: 403 });
  } catch (error) {
    const status = accountErrorStatus(error) ?? 500;
    if (status === 500) console.error("Failed to save published lesson", error);
    return NextResponse.json({ error: "Could not save assignment" }, { status });
  }
}
