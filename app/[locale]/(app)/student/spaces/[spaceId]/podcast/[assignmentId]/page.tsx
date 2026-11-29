"use client";
import { getSpaceOwnerUid } from "@/lib/security/spaceOwnership";

import { getSubmissionStatus } from "@/lib/submissions/status";
import SpacePupilIdentity from "@/components/SpacePupilIdentity";
import SpaceRoomClosedNotice from "@/components/SpaceRoomClosedNotice";
import { useSpaceRoomState } from "@/lib/useSpaceRoomClosed";

import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, getDoc, onSnapshot } from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import { Link } from "@/i18n/navigation";
import { getStudentContentOrigin, getStudentContentReturnHref } from "@/lib/studentContentNavigation";
import { ensureAnonymousUser } from "@/lib/anonAuth";
import { getStudentSpaceMembership } from "@/lib/studentSpaceMembership";
import { authedPost } from "@/lib/authedPost";
import {
  resolveStudentAudioForPlayback,
  uploadStudentAudioAsset,
} from "@/lib/audio/studentAudio";
import PodcastWorkshopStudentSection from "@/app/[locale]/(app)/student/spaces/[spaceId]/assignments/[assignmentId]/PodcastWorkshopStudentSection";
import {
  createPodcastWorkshopSubmission,
  readPodcastWorkshopFeedback,
  readPodcastWorkshopConfig,
  readPodcastWorkshopSubmission,
  type PodcastWorkshopFeedback,
  type PodcastWorkshopConfig,
  type PodcastWorkshopRoomKey,
  type PodcastWorkshopSubmission,
} from "@/lib/podcastWorkshop";

type AssignmentDoc = {
  title?: string;
  level?: string;
  language?: string;
  sourceId?: string;
  sourceType?: "myContent" | "library" | string;
  sourceText?: string;
  text?: string;
  podcastWorkshopConfig?: unknown;
};

type SubmissionDoc = {
  submittedAt?: unknown;
  status?: string;
  uid?: string;
  participantId?: string;
  podcastWorkshop?: unknown;
  podcastWorkshopFeedback?: unknown;
};

async function resolveUser(opts?: { allowAnonymous?: boolean }): Promise<User> {
  if (auth.currentUser) return auth.currentUser;

  const existingUser = await new Promise<User | null>((resolve) => {
    let done = false;
    let unsub: (() => void) | null = null;
    const timer = window.setTimeout(() => finish(auth.currentUser ?? null), opts?.allowAnonymous === false ? 5000 : 1500);

    const finish = (user: User | null) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      if (unsub) unsub();
      resolve(user);
    };

    unsub = onAuthStateChanged(auth, (user) => finish(user ?? null), () => finish(null));
  });

  if (existingUser) return existingUser;
  if (opts?.allowAnonymous === false) {
    throw new Error("Du må være logget inn for å forhåndsvise elevoppgaven.");
  }
  return ensureAnonymousUser();
}

function buildSubmissionId(spaceId: string, assignmentId: string, uid: string) {
  return `${spaceId}_${assignmentId}_${uid}`;
}

function hasPodcastTeacherFeedback(feedback: PodcastWorkshopFeedback | null): boolean {
  if (!feedback) return false;
  return Object.values(feedback.rooms).some((room) => {
    return String(room.text ?? "").trim().length > 0 || !!room.status;
  });
}

async function resolvePodcastAudioForPlayback(
  submission: PodcastWorkshopSubmission
): Promise<PodcastWorkshopSubmission> {
  const entries = await Promise.all(
    Object.entries(submission.productionSegments).map(async ([segmentId, segment]) => {
      const voice = await resolveStudentAudioForPlayback(segment.voice).catch(() => segment.voice);
      return [segmentId, { ...segment, voice }] as const;
    })
  );

  return {
    ...submission,
    productionSegments: Object.fromEntries(entries),
  };
}

async function uploadPodcastAudio({
  spaceId,
  assignmentId,
  submissionId,
  studentIdentityId,
  submission,
}: {
  spaceId: string;
  assignmentId: string;
  submissionId: string;
  studentIdentityId: string;
  submission: PodcastWorkshopSubmission;
}): Promise<PodcastWorkshopSubmission> {
  const entries = await Promise.all(
    Object.entries(submission.productionSegments).map(async ([segmentId, segment]) => {
      if (!segment.voice) return [segmentId, segment] as const;
      const voice = await uploadStudentAudioAsset({
        spaceId,
        assignmentId,
        submissionId,
        uid: studentIdentityId,
        activityType: "podcast",
        assetId: segmentId,
        asset: segment.voice,
      });
      return [segmentId, { ...segment, voice }] as const;
    })
  );

  return {
    ...submission,
    productionSegments: Object.fromEntries(entries),
  };
}

export default function StudentPodcastWorkshopPage() {
  const t = useTranslations("studentAssignment");
  const tContent = useTranslations("content.student");
  const tAny = t as unknown as (key: string, values?: Record<string, unknown>) => string;
  const params = useParams<{ spaceId: string; assignmentId: string }>();
  const searchParams = useSearchParams();
  const spaceId = params.spaceId;
  const returnHref = getStudentContentReturnHref(getStudentContentOrigin(searchParams), spaceId);
  const assignmentId = params.assignmentId;
  const isTeacherPreview = searchParams.get("preview") === "teacher";

  const [uid, setUid] = useState<string | null>(null);
  const { closed: roomClosed, archived: roomArchived } = useSpaceRoomState(spaceId, uid);
  const [isAnon, setIsAnon] = useState(true);
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [assignment, setAssignment] = useState<AssignmentDoc | null>(null);
  const [config, setConfig] = useState<PodcastWorkshopConfig | null>(null);
  const [submission, setSubmission] = useState<PodcastWorkshopSubmission>(() => createPodcastWorkshopSubmission(null));
  const [activeRoom, setActiveRoom] = useState<PodcastWorkshopRoomKey>("ideas");
  const [feedback, setFeedback] = useState<PodcastWorkshopFeedback | null>(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const submissionId = useMemo(
    () => (uid ? buildSubmissionId(spaceId, assignmentId, participantId || uid) : ""),
    [assignmentId, participantId, spaceId, uid]
  );

  useEffect(() => {
    let alive = true;

    async function run() {
      setLoading(true);
      setErr(null);

      try {
        const user = await resolveUser({ allowAnonymous: !isTeacherPreview });
        if (!alive) return;
        setUid(user.uid);
        setIsAnon(user.isAnonymous);

        const membership = await getStudentSpaceMembership(db, spaceId, user.uid);
        if (!membership.isMember) {
          if (!isTeacherPreview) throw new Error(t("errors.notMember"));

          const spaceSnap = await getDoc(doc(db, "spaces", spaceId));
          const spaceData = spaceSnap.exists() ? (spaceSnap.data() as { ownerId?: unknown }) : {};
          if (getSpaceOwnerUid(spaceData) !== user.uid) throw new Error(t("errors.notMember"));
        }
        setParticipantId(membership.participantId || user.uid);

        const assignmentSnap = await getDoc(doc(db, "spaces", spaceId, "lessons", assignmentId));
        if (!assignmentSnap.exists()) throw new Error(t("errors.assignmentNotFoundInSpace"));
        const nextAssignment = (assignmentSnap.data() as AssignmentDoc) ?? {};

        let nextConfig = readPodcastWorkshopConfig(
          nextAssignment.podcastWorkshopConfig,
          String(nextAssignment.sourceText ?? nextAssignment.text ?? "")
        );

        if (!nextConfig && nextAssignment.sourceId) {
          const collectionName = nextAssignment.sourceType === "library" ? "published_lessons" : "lessons";
          const sourceSnap = await getDoc(doc(db, collectionName, String(nextAssignment.sourceId)));
          const source = sourceSnap.exists() ? (sourceSnap.data() as AssignmentDoc) : null;
          nextConfig = readPodcastWorkshopConfig(
            source?.podcastWorkshopConfig,
            String(source?.sourceText ?? source?.text ?? "")
          );
        }

        if (!nextConfig) throw new Error(t("errors.sourceLessonMissing"));

        if (!alive) return;
        setAssignment(nextAssignment);
        setConfig(nextConfig);
        setSubmission(createPodcastWorkshopSubmission(nextConfig));
      } catch (error) {
        const message = error instanceof Error ? error.message : t("errors.generic");
        if (alive) setErr(message);
      } finally {
        if (alive) setLoading(false);
      }
    }

    void run();
    return () => {
      alive = false;
    };
  }, [assignmentId, isTeacherPreview, spaceId, t]);

  useEffect(() => {
    if (!submissionId || !config) return;
    const ref = doc(db, "spaces", spaceId, "lessons", assignmentId, "submissions", submissionId);
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) return;
        const data = (snap.data() as SubmissionDoc) ?? {};
        setStatus(getSubmissionStatus(data));
        void resolvePodcastAudioForPlayback(
          readPodcastWorkshopSubmission(data.podcastWorkshop, config)
        ).then(setSubmission);
        setFeedback(readPodcastWorkshopFeedback(data.podcastWorkshopFeedback));
      },
      () => {
        // The first draft may not exist yet. Firestore rules still protect writes.
      }
    );
  }, [assignmentId, config, spaceId, submissionId]);

  async function save(nextStatus: "draft" | "submitted") {
    if (roomClosed || !uid || !config) return;
    if (nextStatus === "submitted" && activeRoom !== "final") {
      setMsg(t("podcastWorkshop.goToFinalBeforeSubmit"));
      return;
    }
    setSaving(true);
    setMsg(null);
    setErr(null);

    try {
      const activeParticipantId = participantId || uid;
      const persistedSubmission = await uploadPodcastAudio({
        spaceId,
        assignmentId,
        submissionId,
        studentIdentityId: activeParticipantId,
        submission,
      });

      const payload = {
        spaceId,
        assignmentId,
        sourceId: assignment?.sourceId ?? null,
        sourceType: assignment?.sourceType ?? null,
        title: assignment?.title ?? null,
        level: assignment?.level ?? null,
        language: assignment?.language ?? null,
        uid,
        participantId: activeParticipantId,
        isAnon,
        status: nextStatus,
        lessonType: "podcast_workshop",
        contentType: "podcast_workshop",
        podcastWorkshop: persistedSubmission,
        submittedAt: nextStatus === "submitted" ? Date.now() : null,
        auth: { isAnon, uid, participantId: activeParticipantId },
      };

      await authedPost<{ ok: boolean; submissionId: string }>(
        `/api/student/spaces/${encodeURIComponent(spaceId)}/lessons/${encodeURIComponent(assignmentId)}/submission`,
        {
          submissionId,
          payload,
          isFirstWrite: true,
        }
      );
      setStatus(nextStatus);
      setSubmission(
        await resolvePodcastAudioForPlayback({
            ...persistedSubmission,
            productionSegments: Object.fromEntries(
              Object.entries(persistedSubmission.productionSegments).map(([segmentId, segment]) => [
                segmentId,
                {
                  ...segment,
                  voice: segment.voice
                    ? {
                      ...segment.voice,
                      audioDataUrl: submission.productionSegments[segmentId]?.voice?.audioDataUrl,
                    }
                    : null,
                },
              ])
            ),
          })
      );
      const message = t(nextStatus === "submitted" ? "messages.submitted" : "messages.draftSaved");
      setMsg(message);
      if (nextStatus === "submitted") {
        setTimeout(() => setMsg((current) => current === message ? null : current), 2200);
      }
    } catch (error) {
      setErr(error instanceof Error ? error.message : t("errors.submitFailed"));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <main className="mx-auto w-full max-w-5xl p-4 text-sm text-slate-600">{t("common.loading")}</main>;
  }

  if (err || !config) {
    return (
      <main className="mx-auto w-full max-w-5xl p-4">
        {returnHref ? (
          <Link href={returnHref} className="mb-3 inline-flex text-sm font-semibold text-emerald-900 underline">
            {tContent("backToContent")}
          </Link>
        ) : null}
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-900">
          {err ?? t("errors.generic")}
        </div>
      </main>
    );
  }

  const normalizedStatus = status.trim().toLowerCase();
  const hasTeacherFeedback = hasPodcastTeacherFeedback(feedback);
  const lockedByFinalReview = normalizedStatus === "reviewed" || normalizedStatus === "approved";
  const waitingForTeacher = normalizedStatus === "submitted" && !hasTeacherFeedback;
  const canEdit = !roomClosed && !lockedByFinalReview && !waitingForTeacher;
  const submitLabel =
    normalizedStatus === "submitted" && hasTeacherFeedback
      ? t("actions.resubmit")
      : t("actions.submit");
  const showSubmitButton = activeRoom === "final";
  const footerHint = showSubmitButton
    ? t("podcastWorkshop.submitFooterHint")
    : t("podcastWorkshop.draftFooterHint");

  return (
    <main className="mx-auto w-full max-w-5xl space-y-4 p-3 pb-28">
      <SpacePupilIdentity spaceId={spaceId} returnToContent={Boolean(returnHref)} />
      {roomClosed ? <SpaceRoomClosedNotice archived={roomArchived} /> : null}
      <Link href={returnHref ?? `/student/spaces/${spaceId}`} className="text-sm font-semibold text-emerald-900 underline">
        {returnHref ? tContent("backToContent") : t("actions.backToSpace")}
      </Link>

      <PodcastWorkshopStudentSection
        spaceId={spaceId}
        assignmentId={assignmentId}
        title={assignment?.title ?? t("fallback.title")}
        config={config}
        value={submission}
        feedback={feedback}
        disabled={saving}
        submitted={!canEdit}
        t={tAny}
        onChange={setSubmission}
        onRoomChange={setActiveRoom}
      />

      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 p-3 shadow-lg">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold text-slate-700">
            <div role="status">{msg}</div>
            {footerHint}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={saving || !canEdit}
              onClick={() => save("draft")}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-black text-slate-900 disabled:opacity-60"
            >
              {saving ? t("actions.saving") : t("actions.saveDraft")}
            </button>
            {showSubmitButton ? (
              <button
                type="button"
                disabled={saving || !canEdit}
                onClick={() => save("submitted")}
                className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-black text-white disabled:opacity-60"
              >
                {saving ? t("actions.saving") : submitLabel}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
}
