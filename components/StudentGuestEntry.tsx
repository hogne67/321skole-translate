"use client";

import Link from "next/link";
import { BookOpen, KeyRound, LogIn } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

const actionClass = "inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-center text-sm font-semibold no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

export function StudentGuestEntry() {
  const locale = useLocale();
  const t = useTranslations("dashboard");
  const next = encodeURIComponent(`/${locale}/student`);
  const choices = [
    { key: "code", icon: KeyRound, href: `/${locale}/join?method=code` },
    { key: "account", icon: LogIn, href: `/${locale}/login?next=${next}` },
    { key: "selfStudy", icon: BookOpen, href: `/${locale}/login?mode=signup&next=${next}` },
  ] as const;

  return (
    <section aria-labelledby="student-entry-choices" className="mt-5">
      <h2 id="student-entry-choices" className="mb-3 mt-0 text-xl font-semibold text-slate-950">{t("entry.choicesTitle")}</h2>
      <div className="grid gap-3 md:grid-cols-3">
        {choices.map(({ key, icon: Icon, href }) => (
          <div key={key} className="flex min-w-0 flex-col items-start rounded-2xl border border-solid border-slate-200 bg-white p-5">
            <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-800">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="m-0 text-lg font-semibold text-slate-950">{t(`entry.${key}.title`)}</h3>
            <p className="mb-5 mt-2 text-sm leading-relaxed text-slate-600">{t(`entry.${key}.body`)}</p>
            <div className="mt-auto grid w-full gap-2">
              <Link href={href} className={`${actionClass} bg-blue-700 text-white hover:bg-blue-800`}>{t(`entry.${key}.action`)}</Link>
              {key === "account" ? (
                <Link href={`/${locale}/join?method=account`} className={`${actionClass} border border-solid border-slate-300 bg-white text-slate-900 hover:bg-slate-50`}>
                  {t("guestEntry.roomCode.action")}
                </Link>
              ) : null}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-1 rounded-xl bg-slate-100 px-4 py-2">
        <p className="m-0 text-sm leading-relaxed text-slate-600">{t("entry.exploreHelp")}</p>
        <Link href={`/${locale}/321lessons`} className={`${actionClass} text-blue-800 underline underline-offset-4`}>{t("dashboardIntro.actions.openLibrary")}</Link>
      </div>
    </section>
  );
}
