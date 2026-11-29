"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  studentDashboardTaskGroups,
  type StudentDashboardStatsResult,
  type StudentDashboardTaskGroup,
} from "@/lib/dashboardSubmissionStats";

export function StudentDashboardAssignments({ tasksByStatus }: {
  tasksByStatus: StudentDashboardStatsResult["tasksByStatus"];
}) {
  const t = useTranslations("dashboard.submissions");
  const content = useTranslations("content.student");
  const locale = useLocale();
  const [group, setGroup] = useState<StudentDashboardTaskGroup>("todo");
  const tasks = tasksByStatus[group];
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });

  return (
    <>
      <div role="group" aria-label={t("title")} className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {studentDashboardTaskGroups.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={status === group}
            onClick={() => setGroup(status)}
            className={`flex min-h-11 min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border border-solid px-3 py-2 text-left text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${status === group
              ? "border-blue-300 bg-blue-50 text-blue-900"
              : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"}`}
          >
            <span className="min-w-0 break-words">{t(status)}</span>
            <span className="shrink-0 tabular-nums">{tasksByStatus[status].length}</span>
          </button>
        ))}
      </div>

      {tasks.length === 0 ? (
        <p className="mb-0 mt-3 text-sm text-slate-600">{t("emptyStatus")}</p>
      ) : (
        <ul aria-label={t(group)} className="mb-0 mt-3 grid list-none gap-2 p-0">
          {tasks.map((task) => {
            const title = task.title ?? content("untitledTask");
            const roomTitle = task.roomTitle ?? content("untitledRoom");
            const canContinue = task.status === "draft" || task.status === "needsWork" || task.status === "planningReviewed";
            const action = task.status === "todo" ? t("startTask")
              : canContinue ? content("continueTask")
              : task.hasFeedback ? t("viewFeedback") : content("viewWork");

            return (
              <li key={task.href} className="flex min-w-0 flex-col items-start gap-2 rounded-lg border border-solid border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <div className="w-full min-w-0 sm:w-auto sm:flex-1 sm:basis-36">
                  <h3 className="m-0 break-words text-base font-semibold text-slate-950">{title}</h3>
                  <p className="mb-0 mt-1 flex flex-wrap gap-x-3 gap-y-1 break-words text-sm text-slate-600">
                    <span className="min-w-0">{roomTitle}</span>
                    {task.dueAt ? <span>{content("due", { date: dateFormat.format(task.dueAt) })}</span> : null}
                  </p>
                </div>
                <Link
                  href={task.href}
                  className="inline-flex min-h-11 items-center rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white no-underline hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  {action}
                  <span className="sr-only"> {title} ({roomTitle})</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
