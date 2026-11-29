"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { loadRecentStudentDrafts } from "@/lib/contentFeed";
import { auth, db } from "@/lib/firebase";

type DraftState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; drafts: Awaited<ReturnType<typeof loadRecentStudentDrafts>> };

const actionClass = "inline-flex min-h-11 items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";
const primaryAction = `${actionClass} bg-blue-700 text-white hover:bg-blue-800`;
const secondaryAction = `${actionClass} border border-solid border-slate-300 bg-white text-slate-900 hover:bg-slate-50`;

export function StudentSelfStudyDashboard({ uid }: { uid: string }) {
  const t = useTranslations("dashboard");
  const content = useTranslations("content.student");
  const locale = useLocale();
  const [state, setState] = useState<DraftState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    const isCurrent = () => !cancelled && auth.currentUser?.uid === uid;
    loadRecentStudentDrafts(db, uid).then(
      (drafts) => {
        if (isCurrent()) setState({ status: "ready", drafts });
      },
      () => {
        if (isCurrent()) setState({ status: "error" });
      }
    );
    return () => { cancelled = true; };
  }, [uid]);

  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  return (
    <section aria-labelledby="self-study-heading" className="mt-4 rounded-2xl border border-solid border-blue-200 bg-blue-50/60 p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="self-study-heading" className="m-0 text-xl font-semibold text-slate-950">{t("selfStudy.title")}</h2>
        <div className="flex flex-wrap gap-2">
          <Link href="/321lessons" className={primaryAction}>{t("selfStudy.findAssignments")}</Link>
          <Link href="/content" className={secondaryAction}>{t("quickLinks.myContent")}</Link>
        </div>
      </div>

      <h3 id="self-study-drafts" className="mb-0 mt-4 text-base font-semibold text-slate-950">{t("selfStudy.continueTitle")}</h3>
      {state.status === "ready" && state.drafts.length > 0 ? (
        <ul aria-labelledby="self-study-drafts" className="mb-0 mt-2 grid list-none gap-2 p-0">
          {state.drafts.map((draft) => {
            const title = draft.title || content("untitledTask");
            return (
              <li key={draft.lessonId} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-solid border-blue-200 bg-white p-3 sm:gap-4">
                <div className="min-w-0 flex-1 basis-36">
                  <h4 className="m-0 break-words text-sm font-semibold text-slate-950">{title}</h4>
                  {draft.updatedAt ? (
                    <p className="mb-0 mt-1 text-sm text-slate-600">{t("selfStudy.lastSaved", { date: dateFormat.format(draft.updatedAt) })}</p>
                  ) : null}
                </div>
                <Link href={`/student/lesson/${encodeURIComponent(draft.lessonId)}`} className={secondaryAction}>
                  {content("continueTask")}
                  <span className="sr-only"> {title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p role="status" className="mb-0 mt-2 text-sm text-slate-700">
          {t(state.status === "loading" ? "selfStudy.loading" : state.status === "error" ? "selfStudy.loadFailed" : "selfStudy.empty")}
        </p>
      )}
    </section>
  );
}
