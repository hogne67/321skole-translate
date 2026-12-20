"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "next-intl";
import { CheckCircle2, Copy, Download, ExternalLink, Link2, Link2Off, Printer, QrCode, RefreshCw, Save } from "lucide-react";
import type { TourSummary } from "@/lib/explore/cloudTours";
import type { Guide } from "@/lib/explore/guide";
import { tourQrData } from "@/lib/explore/tourQr.client";
import { getTourShare, publishTourShare, stopTourShare, tourShareUrl, type TourShare } from "@/lib/explore/tourSharing.client";
import { outdoorCopy } from "./outdoorCopy";
import { tourSharingCopy } from "./tourSharingCopy";
import "./tourSharing.css";

type Props = {
  uid: string;
  tour: TourSummary | null;
  stops: Guide["stops"];
  onPosters: () => void;
  dirty: boolean;
  disabled: boolean;
  blockPublish?: boolean;
  onSave: () => void;
  onBusy: (busy: boolean) => void;
};

function SharedLink({ url, title, stopNumber }: { url: string; title?: string; stopNumber?: number }) {
  const locale = useLocale();
  const ui = tourSharingCopy(locale);
  const input = useRef<HTMLInputElement>(null);
  const [qr, setQr] = useState<string>();
  const [retry, setRetry] = useState(0);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    tourQrData(url).then(data => { if (!cancelled) setQr(data); }, () => { if (!cancelled) setQr(""); });
    return () => { cancelled = true; };
  }, [url, retry]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setNotice(ui.copied);
    } catch {
      input.current?.focus();
      input.current?.select();
      setNotice(ui.manual);
    }
  }

  return <div className="tour-link-tools">
    <div className="tour-link-url">
      <label>{ui.link}
        <input ref={input} dir="ltr" readOnly value={url} onFocus={event => event.target.select()} />
      </label>
      <div className="explore-actions">
        <button type="button" onClick={copy}><Copy size={16} aria-hidden />{ui.copy}</button>
        <a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} aria-hidden />{stopNumber ? ui.openStop : ui.open}</a>
      </div>
      <p role="status">{notice}</p>
    </div>
    <div className="tour-link-qr">
      {qr ? <>
        <img src={qr} alt={stopNumber ? `${ui.qr} · ${title}` : ui.qr} width={172} height={172} />
        <a download={stopNumber ? `321school-qr-${stopNumber}.png` : "321school-qr.png"} href={qr}><Download size={16} aria-hidden />{ui.download}</a>
        {!stopNumber && <button type="button" onClick={() => window.print()}><Printer size={16} aria-hidden />{ui.print}</button>}
        {!stopNumber && createPortal(<section className="tour-link-print" lang={locale}>
          {title && <h1 dir="auto">{title}</h1>}
          <img src={qr} alt={ui.qr} />
          <p>{ui.scan}</p>
          <small dir="ltr">{url}</small>
        </section>, document.body)}
      </> : qr === "" ? <>
        <p role="alert">{ui.noQr}</p>
        <button type="button" onClick={() => { setQr(undefined); setRetry(value => value + 1); }}>{outdoorCopy(locale).retry}</button>
      </> : <span aria-busy="true">{ui.qr} …</span>}
    </div>
  </div>;
}

function StopLinks({ stops, token, onPosters, disabled }: Pick<Props, "stops" | "onPosters" | "disabled"> & { token: string }) {
  const locale = useLocale();
  const ui = tourSharingCopy(locale);
  const [active, setActive] = useState<string>();
  return <section className="tour-stop-links" aria-label={ui.stops}>
    <header>
      <h3>{ui.stops}</h3>
      <button type="button" onClick={onPosters} disabled={disabled}><Printer size={16} aria-hidden />{ui.posters}</button>
    </header>
    <p>{ui.stopHint}</p>
    <ol>
      {stops.map(({ id, title }, index) => {
        const expanded = active === id;
        return <li key={id}>
          <button type="button" className="tour-stop-toggle" aria-expanded={expanded}
            onClick={() => setActive(expanded ? undefined : id)}>
            <span>{index + 1}</span>
            <bdi>{title}</bdi>
            <span><QrCode size={17} aria-hidden />{expanded ? ui.hideQr : ui.showQr}</span>
          </button>
          {expanded && <SharedLink url={tourShareUrl(token, locale, id)} title={title} stopNumber={index + 1} />}
        </li>;
      })}
    </ol>
  </section>;
}

export default function TourSharing({ uid, tour, stops, onPosters, dirty, disabled, blockPublish, onSave, onBusy }: Props) {
  const locale = useLocale();
  const ui = tourSharingCopy(locale);
  const common = outdoorCopy(locale);
  const source = tour?.id;
  const [share, setShare] = useState<TourShare | null | undefined>(source ? undefined : null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [attempt, setAttempt] = useState(0);
  const pending = useRef(false);
  const mustSave = !tour || dirty;
  const upToDate = share && share.sourceRevision === tour?.revision;
  const url = share && tourShareUrl(share.token, locale);

  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    getTourShare(uid, source, controller.signal).then(
      value => { if (!controller.signal.aborted) setShare(value); },
      reason => { if (!controller.signal.aborted) setError(reason?.message === "forbidden" ? ui.forbidden : ui.unavailable); },
    );
    return () => controller.abort();
  }, [uid, source, attempt, ui]);

  async function change(action: "publish" | "stop") {
    if (!tour || share === undefined || disabled || pending.current || (action === "publish" && (mustSave || blockPublish))) return;
    if (action === "stop" && (!share || !window.confirm(ui.confirm))) return;
    pending.current = true;
    onBusy(true);
    setError("");
    setNotice(ui.working);
    try {
      if (action === "stop" && share) {
        await stopTourShare(uid, tour.id, share);
        setShare(null);
        setNotice(ui.stopped);
      } else {
        setShare(await publishTourShare(uid, tour, share));
        setNotice(share ? ui.updated : "");
      }
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      if (code !== "incomplete") setShare(undefined);
      setNotice("");
      setError(code === "incomplete" ? ui.incomplete : code === "changed" ? ui.changed :
        code === "forbidden" ? ui.forbidden : ui.unavailable);
    } finally {
      pending.current = false;
      onBusy(false);
    }
  }

  return <section className="tour-link-panel" aria-label={ui.tab}>
    {share !== undefined ? <>
      <header>
        <h3 aria-live="polite">{share ? <CheckCircle2 size={18} aria-hidden /> : <Link2Off size={18} aria-hidden />}
          {share ? ui.on : ui.off}
        </h3>
        {share && <small>{ui.current} {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(share.updatedAt)}</small>}
      </header>
      <p>{ui.access}</p>
      {share && url && <SharedLink key={url} url={url} title={upToDate ? tour?.title : undefined} />}
      {share && <p>{ui.updateHint}</p>}
      {(mustSave || !upToDate) && <div className="tour-link-change">
        {mustSave ? <>
          <p>{tour ? ui.saveChanges : ui.saveFirst}</p>
          <button type="button" className="tour-link-primary" disabled={disabled} onClick={onSave}>
            <Save size={16} aria-hidden />{common.saveAccount}
          </button>
        </> : <>
          <p>{ui.notice}</p>
          <button type="button" className="tour-link-primary" disabled={disabled || blockPublish} onClick={() => change("publish")}>
            {share ? <RefreshCw size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}
            {share ? ui.update : ui.activate}
          </button>
        </>}
      </div>}
      {share && (upToDate && !dirty
        ? <StopLinks key={share.token} stops={stops} token={share.token} onPosters={onPosters} disabled={disabled} />
        : <p>{ui.pendingStops}</p>)}
      {share && <button type="button" className="tour-link-stop" disabled={disabled} onClick={() => change("stop")}>
        <Link2Off size={16} aria-hidden />{ui.stop}
      </button>}
    </> : !error && <p role="status">{ui.loading}</p>}
    <p role="status">{notice}</p>
    {error && <p role="alert">{error}</p>}
    {error && share === undefined && <button type="button" disabled={disabled}
      onClick={() => { setError(""); setAttempt(value => value + 1); }}>{common.retry}</button>}
  </section>;
}
