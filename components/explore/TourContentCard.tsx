"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { LockKeyhole, MapPinned } from "lucide-react";
import PublishTour from "./PublishTour";
import TourSpaceDialog from "./TourSpaceDialog";
import { deleteTour } from "@/lib/explore/cloudTours.client";
import type { TourSummary } from "@/lib/explore/cloudTours";
import { outdoorCopy } from "./outdoorCopy";
import { exploreCopy } from "./copy";

const actionClass = "inline-flex items-center justify-center rounded-xl border border-solid border-slate-300 bg-white px-3 py-2 text-sm font-extrabold text-slate-800 no-underline hover:bg-zinc-50";

export default function TourContentCard({ tour, uid, onDeleted }: {
  tour: TourSummary; uid: string; onDeleted: () => void;
}) {
  const locale = useLocale();
  const ui = outdoorCopy(locale);
  const t = useTranslations("content");
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [failed, setFailed] = useState(false);
  const title = tour.title || exploreCopy(locale).untitled;
  const href = `/${locale}/321explore?view=builder&tour=${encodeURIComponent(tour.id)}`;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  async function remove() {
    if (busy || !window.confirm(ui.confirmRemove.replace("{title}", () => title))) return;
    setBusy(true);
    setFailed(false);
    try {
      await deleteTour(uid, tour);
      onDeleted();
    } catch {
      setBusy(false);
      setFailed(true);
    }
  }
  return <article className="box-border w-full min-w-0 rounded-2xl border border-solid border-slate-300 bg-white p-3 shadow-sm sm:p-4">
    <div className="flex flex-wrap items-center gap-2">
      <h2 dir="auto" className="m-0 break-words text-base font-black text-slate-900">
        <Link href={href} className="text-slate-900 no-underline hover:underline">{title}</Link>
      </h2>
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-800">
        <LockKeyhole size={13} aria-hidden />{ui.private}
      </span>
    </div>
    <p className="mt-2 flex items-center gap-1 text-xs font-black uppercase text-slate-500"><MapPinned size={15} aria-hidden />{ui.builder}</p>
    <p className="mt-1 text-sm text-slate-600">
      {date.format(tour.updatedAt)} · {tour.stops} {tour.stops === 1 ? ui.stop : ui.stops} · {tour.level} · {tour.language}
    </p>
    <div className="mt-3 flex flex-wrap gap-2">
      <Link href={href + "&action=preview"} className={actionClass}>{t("actions.open")}</Link>
      <Link href={href} className={actionClass}>{ui.edit}</Link>
      <Link href={href + "&action=book"} className={actionClass}>{ui.print}</Link>
      <button type="button" className={actionClass} aria-haspopup="dialog" disabled={busy}
        onClick={() => setSharing(true)}>{ui.share}</button>
      <PublishTour uid={uid} tour={tour} locale={locale} buttonClass={actionClass} />
      <button type="button" className={actionClass} disabled={busy} onClick={remove}>{ui.remove}</button>
    </div>
    {sharing && <TourSpaceDialog key={uid + tour.revision} uid={uid} tour={tour} onClose={() => setSharing(false)} />}
    {failed && <p role="alert" className="mt-2 text-sm text-red-800">{ui.removeFailed}</p>}
  </article>;
}
