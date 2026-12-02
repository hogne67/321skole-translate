"use client";

import Link from "next/link";
import { ArrowUpRight, ClipboardList, DoorOpen, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import SpaceDeletionAction from "./SpaceDeletionAction";
import SpaceRoomClosureAction from "./SpaceRoomClosureAction";

export default function SpaceRoomCard({
  spaceId, title, memberCount, loading = false, showAccessRequests = false, canDelete = false,
  closed = false, deleted = false, canReopen = false, archived = false, archiveAction,
}: {
  spaceId: string;
  title: string;
  memberCount?: number;
  loading?: boolean;
  showAccessRequests?: boolean;
  canDelete?: boolean;
  closed?: boolean;
  deleted?: boolean;
  canReopen?: boolean;
  archived?: boolean;
  archiveAction?: "archive" | "unarchive";
}) {
  const t = useTranslations("spaces");
  const locale = useLocale();
  const roomTitle = title || t("list.untitled");
  const roomHref = `/${locale}/teacher/spaces/${spaceId}`;

  if (deleted) return (
    <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-300 bg-slate-100 p-5 sm:p-6">
      <span className="text-xs font-bold uppercase tracking-wide text-slate-500">{t("deletion.deleted")}</span>
      <h2 className="m-0 break-words text-lg font-bold text-slate-900">{roomTitle}</h2>
      {canDelete ? <div className="mt-auto"><SpaceDeletionAction spaceId={spaceId} title={title} deleted /></div> : null}
    </article>
  );

  return (
    <article className="min-w-0">
      <div className="group relative rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:border-emerald-300 hover:shadow-lg">
        <Link
          href={roomHref}
          className="block min-w-0 rounded-2xl p-5 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 sm:p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100">
              <DoorOpen className="h-6 w-6" aria-hidden="true" />
            </span>
            {!canDelete ? <ArrowUpRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:text-emerald-700" aria-hidden="true" /> : null}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="m-0 min-w-0 break-words text-lg font-bold text-slate-900">{roomTitle}</h2>
            {closed ? <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{t(archived ? "list.archived" : "list.closed")}</span> : null}
          </div>
          <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
            <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("list.members")} <span className="font-semibold text-slate-700">{loading ? "…" : memberCount ?? "—"}</span></span>
          </div>
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm font-semibold text-emerald-700">
            <span>{t(archived ? "list.viewArchived" : "list.openSpace")}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </div>
        </Link>
        {showAccessRequests && !closed && (
          <div className="border-t border-slate-100 px-5 py-2 sm:px-6">
            <Link
              href={`${roomHref}/members#access-requests`}
              aria-label={t("list.accessRequestsForRoom", { room: roomTitle })}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800 no-underline hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              <ClipboardList className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              {t("list.accessRequests")}
            </Link>
          </div>
        )}
        {canDelete ? <div className="absolute right-4 top-4 z-10"><SpaceDeletionAction spaceId={spaceId} title={title} compact /></div> : null}
      </div>
      {canReopen || archiveAction ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {canReopen ? <SpaceRoomClosureAction spaceId={spaceId} action="reopen" /> : null}
          {archiveAction ? <SpaceRoomClosureAction spaceId={spaceId} action={archiveAction} /> : null}
        </div>
      ) : null}
    </article>
  );
}
