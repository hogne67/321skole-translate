"use client";

import { MessageCircle } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { ParentFollowUpData } from "@/lib/parentFeedback";

export default function ParentFollowUp({ pending }: { pending: ParentFollowUpData["pending"] }) {
  const t = useTranslations("dashboardPage.followUp");
  const format = useFormatter();
  if (pending.length === 0) return null;

  return (
    <section aria-labelledby="parent-follow-up" className="mb-4 rounded-2xl border border-solid border-amber-200 bg-amber-50/70 p-4 shadow-sm sm:p-5">
      <h2 id="parent-follow-up" className="m-0 flex items-center gap-2 text-xl font-semibold text-amber-950">
        <MessageCircle size={20} aria-hidden="true" />
        {t("title")}
      </h2>
      <ul className="m-0 mt-3 grid list-none gap-2 p-0">
        {pending.map(({ spaceId, spaceTitle, assignmentId, title, submittedAt }) => {
          const assignmentTitle = title ?? t("assignment");
          const roomTitle = spaceTitle ?? t("room");
          return (
            <li key={spaceId + "/" + assignmentId} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-solid border-amber-200 bg-white px-3 py-2.5">
              <div className="min-w-0">
                <h3 className="m-0 break-words text-base font-semibold text-slate-950">{assignmentTitle}</h3>
                <p className="mb-0 mt-0.5 break-words text-sm text-slate-600">
                  {roomTitle}
                  {submittedAt > 0 ? " · " + t("submitted", {
                    date: format.dateTime(new Date(submittedAt), { dateStyle: "medium", timeStyle: "short" }),
                  }) : ""}
                </p>
              </div>
              <Link
                href={`/parent/spaces/${encodeURIComponent(spaceId)}/assignments/${encodeURIComponent(assignmentId)}#parent-review`}
                aria-label={t("respondTo", { assignment: assignmentTitle, room: roomTitle })}
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-950 no-underline hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"
              >
                {t("respond")}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
