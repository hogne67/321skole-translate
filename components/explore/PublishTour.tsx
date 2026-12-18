"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { libraryRequest } from "@/lib/explore/libraryTours.client";
import type { TourSummary } from "@/lib/explore/cloudTours";
import type { LibraryTour } from "@/lib/explore/libraryTours";
import { libraryMessage, libraryTourCopy } from "./libraryTourCopy";
import "./tourLibrary.css";

export default function PublishTour({ uid, tour, locale, buttonClass }: { uid: string; tour: TourSummary; locale: string; buttonClass: string }) {
  const ui = libraryTourCopy(locale);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<{ publication: LibraryTour | null; current: string | null }>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    libraryRequest<NonNullable<typeof state>>(uid, { source: tour.id }, "GET", controller.signal)
      .then(value => { if (!controller.signal.aborted) setState(value); })
      .catch(error => { if (!controller.signal.aborted) setMessage(libraryMessage(error, ui)); });
    return () => controller.abort();
  }, [open, uid, tour.id, attempt, ui]);
  async function publish() {
    setBusy(true);
    setMessage("");
    try {
      const publication = await libraryRequest<LibraryTour>(uid, { source: tour.id, revision: tour.revision }, "POST");
      setState({ publication, current: tour.revision });
    } catch (error) { setMessage(libraryMessage(error, ui)); }
    finally { setBusy(false); }
  }
  const upToDate = state?.current === tour.revision;
  return <>
    <button type="button" className={buttonClass} aria-expanded={open} disabled={busy}
      onClick={() => { setOpen(!open); setState(undefined); setMessage(""); }}>{ui.publish}</button>
    {open && <div className="tour-library-publish">
      <p>{upToDate ? ui.saved : ui.notice}</p>
      {message && <p role="alert">{message}</p>}
      {!state && !message && <span role="status">{ui.loading}</span>}
      {!state && message && <button type="button" className={buttonClass} onClick={() => { setMessage(""); setAttempt(n => n + 1); }}>{ui.retry}</button>}
      {state && !upToDate && <button type="button" className={buttonClass} disabled={busy} onClick={publish}>
        {busy ? ui.loading : state.publication ? ui.update : ui.publish}
      </button>}
      {state?.publication && <Link className={buttonClass} href={`/${locale}/321explore/library`}>{ui.view}</Link>}
    </div>}
  </>;
}
