"use client";

import { ArrowRight, House } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { ParentFollowUpData } from "@/lib/parentFeedback";

export default function ParentDashboardRooms({ rooms, retry }: {
  rooms: ParentFollowUpData["familyRooms"] | "error" | null;
  retry: () => void;
}) {
  const locale = useLocale();
  const t = useTranslations("dashboardPage.familyRooms");
  const sortedRooms = Array.isArray(rooms)
    ? [...rooms].sort((a, b) => (a.title ?? "").localeCompare(b.title ?? "", locale))
    : [];
  const needsFirstRoom = Array.isArray(rooms) && rooms.length === 0;

  return (
    <section aria-labelledby="parent-family-rooms" className="mb-4 rounded-2xl border border-solid border-emerald-200 bg-emerald-50/60 p-4 shadow-sm sm:p-5">
      <div className="flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
        <h2 id="parent-family-rooms" className="m-0 text-xl font-semibold text-slate-950">{t("title")}</h2>
        {needsFirstRoom ? (
          <Link href="/parent/spaces/new" className="inline-flex min-h-11 items-center rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white no-underline hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800">
            {t("create")}
          </Link>
        ) : (
          <Link href="/parent/spaces" className="inline-flex min-h-11 items-center rounded-lg border border-solid border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-950 no-underline hover:border-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800">
            {t("all")}
          </Link>
        )}
      </div>

      {rooms === "error" ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-3">
          <p role="status" className="m-0 text-sm text-slate-700">{t("failed")}</p>
          <button type="button" onClick={retry} className="min-h-11 cursor-pointer text-sm font-semibold text-emerald-950 underline underline-offset-4">{t("retry")}</button>
        </div>
      ) : rooms === null ? (
        <p role="status" className="mb-0 mt-2 text-sm text-slate-700">{t("loading")}</p>
      ) : needsFirstRoom ? (
        <p className="mb-0 mt-2 text-sm text-slate-700">{t("empty")}</p>
      ) : (
        <ul className={`m-0 mt-3 grid list-none gap-2 p-0 ${sortedRooms.length > 1 ? "sm:grid-cols-2" : ""}`}>
          {sortedRooms.map(({ spaceId, title }) => (
            <li key={spaceId} className="min-w-0">
              <Link
                href={`/parent/spaces/${encodeURIComponent(spaceId)}`}
                prefetch={false}
                className="flex h-full min-h-16 items-center gap-3 rounded-xl border border-solid border-emerald-200 bg-white p-3 text-slate-950 no-underline hover:border-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-100 text-emerald-900" aria-hidden="true">
                  <House size={18} />
                </span>
                <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <span className="min-w-0 break-words text-base font-semibold">{title ?? t("unnamed")}</span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-emerald-900">
                    {t("open")} <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
