"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

const codeLinkClassName = "inline-flex min-h-11 w-full items-center justify-center rounded-lg px-3 py-2 text-center text-sm font-semibold no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:w-auto";

export function StudentGuestEntry() {
  const locale = useLocale();
  const t = useTranslations("dashboard");

  return (
    <section aria-labelledby="student-guest-entry-title" className="rounded-2xl border border-solid border-blue-200 bg-white p-4 sm:p-5">
      <h1 id="student-guest-entry-title" className="m-0 text-xl font-semibold leading-tight text-slate-950 sm:text-2xl">
        {t("submissions.actions.joinSpace")}
      </h1>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col items-start gap-2 rounded-xl bg-blue-50 p-3">
          <h2 className="m-0 text-base font-semibold text-slate-950">{t("guestEntry.roomCode.title")}</h2>
          <p className="m-0 text-sm leading-relaxed text-slate-700">{t("guestEntry.roomCode.help")}</p>
          <Link
            href={`/${locale}/join?method=account`}
            className={`${codeLinkClassName} mt-auto bg-blue-700 text-white hover:bg-blue-800`}
          >
            {t("guestEntry.roomCode.action")}
          </Link>
        </div>

        <div className="flex min-w-0 flex-col items-start gap-2 rounded-xl bg-slate-50 p-3">
          <h2 className="m-0 text-base font-semibold text-slate-950">{t("guestEntry.pupilCode.title")}</h2>
          <p className="m-0 text-sm leading-relaxed text-slate-700">{t("guestEntry.pupilCode.help")}</p>
          <Link
            href={`/${locale}/join?method=code`}
            className={`${codeLinkClassName} mt-auto border border-solid border-slate-300 bg-white text-slate-950 hover:bg-slate-100`}
          >
            {t("guestEntry.pupilCode.action")}
          </Link>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-5 pt-1">
        <Link href={`/${locale}/login`} className="inline-flex min-h-11 items-center text-sm font-medium text-slate-800 underline underline-offset-4">
          {t("dashboardIntro.actions.registerLogin")}
        </Link>
        <Link href={`/${locale}/321lessons`} className="inline-flex min-h-11 items-center text-sm font-medium text-slate-800 underline underline-offset-4">
          {t("dashboardIntro.actions.openLibrary")}
        </Link>
      </div>
    </section>
  );
}
