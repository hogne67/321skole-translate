"use client";

import { useEffect, useState } from "react";
import { doc, getDocFromServer } from "firebase/firestore";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import SpaceRoomClosedNotice from "@/components/SpaceRoomClosedNotice";
import { readStudentAudioAsset, resolveStudentAudioForPlayback } from "@/lib/audio/studentAudio";
import { auth, db } from "@/lib/firebase";
import { getSubmissionStatus } from "@/lib/submissions/status";

export type ArchivedSourceScope = {
  spaceId: string;
  assignmentId: string;
  uid: string;
  participantId: string;
  title: string;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export default function ArchivedSourceWork({ scope, submissionId }: {
  scope: ArchivedSourceScope;
  submissionId: string | null;
}) {
  const t = useTranslations("studentAssignment");
  const [result, setResult] = useState<{ work: Record<string, unknown> | null; audioUrl?: string } | null>(null);
  const { spaceId, assignmentId, uid, participantId, title } = scope;

  useEffect(() => {
    let cancelled = false;
    const identities = [uid, participantId];
    const ownIds = identities.map((identity) => `${spaceId}_${assignmentId}_${identity}`);
    const ids = new Set(submissionId && !submissionId.includes("/") ? [submissionId, ...ownIds] : ownIds);
    async function readWork() {
      for (const id of ids) {
        if (cancelled || auth.currentUser?.uid !== uid) return;
        const candidate = await getDocFromServer(doc(db, "spaces", spaceId, "lessons", assignmentId, "submissions", id))
          .catch(() => null);
        if (!candidate?.exists()) continue;

        const work = candidate.data();
        if ((work.spaceId !== undefined && work.spaceId !== spaceId)
          || (work.assignmentId !== undefined && work.assignmentId !== assignmentId)) continue;
        const owner = text(work.uid) || text(work.studentUid) || text(work.userId);
        const storedParticipant = text(work.participantId);
        if (owner !== uid && storedParticipant !== participantId
          && (owner || storedParticipant || !ownIds.includes(id))) continue;

        const audio = await resolveStudentAudioForPlayback(readStudentAudioAsset(work.audioReading, "audio_reading"))
          .catch(() => null);
        if (!cancelled && auth.currentUser?.uid === uid) setResult({ work, audioUrl: audio?.audioDataUrl });
        return;
      }

      if (!cancelled && auth.currentUser?.uid === uid) setResult({ work: null });
    }
    void readWork();
    return () => { cancelled = true; };
  }, [spaceId, assignmentId, uid, participantId, submissionId]);

  const work = result?.work;
  const feedback = asRecord(work?.teacherFeedback);
  const feedbackText = text(feedback.text ?? feedback.message ?? feedback.comment ?? feedback.body ?? feedback.note)
    || text(work?.teacherText ?? work?.feedback);
  const draft = work ? getSubmissionStatus(work) === "draft" : false;
  const renderAnswer = (value: unknown) => {
    if (typeof value === "boolean") return t(value ? "archivedSource.true" : "archivedSource.false");
    if (typeof value === "number") return String(value);
    return text(value);
  };
  const answers = Object.entries(asRecord(work?.answers))
    .map(([id, value]) => ({ id, answer: Array.isArray(value) ? value.map(renderAnswer).filter(Boolean).join(", ") : renderAnswer(value) }))
    .filter(({ answer }) => answer);

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4">
      <Link href={`/student/spaces/${encodeURIComponent(spaceId)}`} className="text-sm font-semibold text-emerald-900 underline">
        {t("actions.backToSpace")}
      </Link>
      <h1 className="m-0 break-words text-2xl font-semibold text-slate-950">{title}</h1>
      <SpaceRoomClosedNotice archived />
      <p className="m-0 text-sm text-slate-700">{t("archivedSource.unavailable")}</p>
      {!result ? <p role="status">{t("common.loading")}</p> : null}
      {result && !work ? <p>{t("archivedSource.noSavedWork")}</p> : null}
      {work ? (
        <section aria-labelledby="archived-source-answers" className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <h2 id="archived-source-answers" className="m-0 text-lg font-semibold text-slate-950">{t("archivedSource.savedWork")}</h2>
          {draft ? <p className="m-0 text-sm text-slate-700">{t("archivedSource.draft")}</p> : null}
          {answers.length > 0 ? (
            <ul className="m-0 space-y-2 pl-5">
              {answers.map(({ id, answer }) => <li key={id} className="whitespace-pre-wrap break-words">{answer}</li>)}
            </ul>
          ) : null}
          {result?.audioUrl ? <audio controls preload="none" src={result.audioUrl} aria-label={t("archivedSource.audio")} /> : null}
          {feedbackText ? (
            <div className="rounded-lg bg-emerald-50 p-3">
              <h3 className="m-0 text-sm font-semibold">{t("archivedSource.feedback")}</h3>
              <p className="mb-0 mt-1 whitespace-pre-wrap break-words">{feedbackText}</p>
            </div>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}
