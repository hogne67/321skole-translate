"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { MapPinned } from "lucide-react";
import { useUserProfile } from "@/lib/useUserProfile";
import { libraryRequest } from "@/lib/explore/libraryTours.client";
import type { LibraryPage, LibraryTour, Placement } from "@/lib/explore/libraryTours";
import { ExploreImage } from "./ExploreStopMedia";
import { guideLanguage } from "@/lib/explore/localization";
import { libraryMessage, libraryTourCopy } from "./libraryTourCopy";
import "./tourLibrary.css";

function TourRow({ row, uid, locale, onWithdraw }: { row: LibraryTour; uid: string; locale: string; onWithdraw: () => void }) {
  const ui = libraryTourCopy(locale);
  const router = useRouter();
  const group = useId();
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<Placement>("keep");
  const request = useRef<{ id: string; placement: Placement } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function copy() {
    setBusy(true);
    setError("");
    if (request.current?.placement !== placement) request.current = { id: crypto.randomUUID(), placement };
    try {
      const result = await libraryRequest<{ id: string }>(uid, {
        id: row.id, revision: row.revision, copy: request.current.id, placement,
      }, "POST");
      router.push(`/${locale}/321explore?view=builder&tour=${encodeURIComponent(result.id)}&action=${placement === "keep" ? "edit" : "map"}`);
    } catch (err) {
      setError(libraryMessage(err, ui));
      setBusy(false);
    }
  }
  async function withdraw() {
    if (!window.confirm(ui.confirmWithdraw)) return;
    setBusy(true);
    setError("");
    try {
      await libraryRequest(uid, { id: row.id, revision: row.revision }, "DELETE");
      onWithdraw();
    } catch (err) { setError(libraryMessage(err, ui)); setBusy(false); }
  }
  return <article className="tour-library-card">
    {row.coverImage && <div className="tour-library-cover"><ExploreImage source={row.coverImage} alt="" /></div>}
    <p className="tour-library-meta"><MapPinned size={16} aria-hidden />{row.stops} {ui.stops} · {guideLanguage(row.language)?.label ?? row.language} · {row.level}</p>
    <h2 dir="auto">{row.title}</h2>
    {row.description && <p dir="auto">{row.description}</p>}
    {row.mine && <small>{ui.mine}</small>}
    <div className="tour-library-actions">
      <button type="button" className="primary" aria-expanded={open} disabled={busy} onClick={() => setOpen(!open)}>{ui.use}</button>
      {row.mine && <button type="button" disabled={busy} onClick={withdraw}>{ui.withdraw}</button>}
    </div>
    {open && <fieldset disabled={busy}>
      <legend>{ui.placement}</legend>
      {(["keep", "local"] as const).map(option => <label key={option}>
        <input type="radio" name={group} checked={option === placement} onChange={() => setPlacement(option)} />
        {ui[option]}
      </label>)}
      {placement === "local" && <p>{ui.localHelp}</p>}
      <button type="button" className="primary" onClick={copy}>{busy ? ui.loading : ui.save}</button>
    </fieldset>}
    {error && <p role="alert">{error}</p>}
  </article>;
}

function LibraryList({ uid, locale }: { uid: string; locale: string }) {
  const ui = libraryTourCopy(locale);
  const [items, setItems] = useState<LibraryTour[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [after, setAfter] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    libraryRequest<LibraryPage>(uid, after ? { after } : {}, "GET", controller.signal).then(page => {
      if (controller.signal.aborted) return;
      setItems(prior => after ? [...new Map([...prior, ...page.items].map(row => [row.id, row])).values()] : page.items);
      setNext(page.next);
      setBusy(false);
    }).catch(() => {
      if (!controller.signal.aborted) { setFailed(true); setBusy(false); }
    });
    return () => controller.abort();
  }, [uid, after, attempt]);
  return <>
    <div className="tour-library-heading"><p>{ui.intro}</p><Link href={`/${locale}/content?filter=tour`}>{ui.manage}</Link></div>
    <div className="tour-library-grid">
      {items.map(row => <TourRow key={row.id + row.revision} row={row} uid={uid} locale={locale} onWithdraw={() => {
        setItems(current => current.filter(item => item.id !== row.id));
        setMessage(ui.withdrawn);
      }} />)}
    </div>
    <p role="status">{busy ? ui.loading : failed ? ui.error : message || (items.length ? "" : ui.empty)}</p>
    {failed && <button type="button" onClick={() => { setBusy(true); setFailed(false); setAttempt(n => n + 1); }}>{ui.retry}</button>}
    {next && !failed && <button type="button" disabled={busy} onClick={() => { setBusy(true); setAfter(next); }}>{ui.more}</button>}
  </>;
}

export default function TourLibrary() {
  const { user, profile, loading } = useUserProfile();
  const locale = useLocale();
  const ui = libraryTourCopy(locale);
  return <main className="tour-library"><h1>{ui.title}</h1>
    {loading ? <p role="status">{ui.loading}</p> : user && !user.isAnonymous && profile?.role === "teacher"
      ? <LibraryList uid={user.uid} key={user.uid} locale={locale} />
      : <p>{ui.access}</p>}
  </main>;
}
