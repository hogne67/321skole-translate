"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { openTour } from "@/lib/explore/cloudTours.client";
import type { TourSummary } from "@/lib/explore/cloudTours";
import type { Guide } from "@/lib/explore/guide";
import { rebusIssue } from "@/lib/explore/rebusGame";
import { answerBookCopy } from "./answerBookCopy";
import ExploreAssignmentForm from "./ExploreAssignmentForm";
import { outdoorCopy } from "./outdoorCopy";
import { spaceExploreCopy } from "./spaceCopy";
import { tourShareCopy } from "./tourShareCopy";

type Props = { uid: string; tour: TourSummary; onClose: () => void };

export default function TourSpaceDialog({ uid, tour, onClose }: Props) {
  const locale = useLocale();
  const ui = outdoorCopy(locale);
  const copy = spaceExploreCopy(locale);
  const share = tourShareCopy(locale);
  const dialog = useRef<HTMLDialogElement>(null);
  const [guide, setGuide] = useState<Guide>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ href: string; message: string }>();

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    openTour(uid, tour.id, controller.signal).then(saved => {
      if (controller.signal.aborted) return;
      if (saved.summary.revision !== tour.revision) setError(share.changed);
      else if (rebusIssue(saved.guide)) setError(answerBookCopy(locale).unfinished);
      else setGuide(saved.guide);
    }, error => {
      if (!controller.signal.aborted) setError(error instanceof Error && error.message === "conflict" ? share.changed : ui.loadFailed);
    });
    return () => controller.abort();
  }, [uid, tour.id, tour.revision, share.changed, ui.loadFailed, locale]);

  useEffect(() => {
    if (result) dialog.current?.querySelector("a")?.focus();
  }, [result]);

  return <dialog className="tour-space-dialog" ref={dialog} aria-label={ui.share} onCancel={event => {
    event.preventDefault();
    if (!saving) onClose();
  }}>
    {result ? <section>
      <h2 role="status">{result.message}</h2>
      <div className="explore-actions">
        <Link href={result.href} target="_blank" rel="noopener">{copy.openAssignment}</Link>
        <button type="button" onClick={onClose}>{share.close}</button>
      </div>
    </section> : guide ? <ExploreAssignmentForm guide={guide} ownerUid={uid} onCancel={onClose} onSavingChange={setSaving}
      onCreated={(spaceId, activityId, existing) => setResult({
        href: `/${locale}/321explore/spaces/${encodeURIComponent(spaceId)}?activity=${encodeURIComponent(activityId)}`,
        message: existing ? copy.exampleReady : copy.assignmentReady,
      })} /> : <section>
      <h2>{ui.share}</h2>
      {error ? <p role="alert">{error}</p> : <p role="status">{ui.loading}</p>}
      <button type="button" onClick={onClose}>{error ? share.close : copy.cancel}</button>
    </section>}
  </dialog>;
}
