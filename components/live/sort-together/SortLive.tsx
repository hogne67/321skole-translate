"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight, CheckCheck, Eye, EyeOff, Layers3, MessageCircle, QrCode, Radio, RotateCcw, Users, X } from "lucide-react";
import { SortEditor, SortResults, SortStudentBoard } from "./SortLiveParts";
import { sortApi, sortErrorCode, useSortSession } from "./useSortSession";
import type { SortAnswers, SortDraft } from "@/lib/live/sortTogether";
import type { SortControl } from "@/lib/live/sortSession";
import "./sortTogether.css";
import "./sortLive.css";

function SortError({ code }: { code: string }) {
  const t = useTranslations("teacherBoardIndex.sortTogether.live");
  return <p className="sort-error" role="alert">{t.has("errors." + code) ? t("errors." + code) : t("errors.connection")}</p>;
}

function SortTopbar() {
  const t = useTranslations("teacherBoardIndex.sortTogether");
  const locale = useLocale();
  return <div className="sort-topbar"><Link href={"/" + locale + "/teacher/board"}><ArrowLeft size={17} aria-hidden="true" />{t("back")}</Link><span><Radio size={15} aria-hidden="true" />321 LIVE <b>/</b>{t("title")}</span></div>;
}

export function SortCreate() {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const locale = useLocale();
  const router = useRouter();
  async function create(draft: SortDraft) {
    if (busy) return;
    setBusy(true); setError("");
    try { const session = await sortApi("/api/sort-sessions/start", draft, true); router.push("/" + locale + "/sort/host/" + session.id); }
    catch (failure) { setError(sortErrorCode(failure)); setBusy(false); }
  }
  return <div className="sort-preview sort-live-create"><SortTopbar /><div className="sort-shell">{error ? <SortError code={error} /> : null}<SortEditor onStart={create} busy={busy} /></div></div>;
}

export function SortLiveSession({ id, host }: { id: string; host: boolean }) {
  const t = useTranslations("teacherBoardIndex.sortTogether");
  const locale = useLocale();
  const { session, error: connectionError, loading, accept } = useSortSession(id, host);
  const [busy, setBusy] = useState(false), [actionError, setActionError] = useState("");
  const [showQr, setShowQr] = useState<boolean | null>(null), [qr, setQr] = useState("");
  const [confirmFinish, setConfirmFinish] = useState(false);
  const joinUrl = typeof window === "undefined" ? "" : window.location.origin + "/" + locale + "/sort/" + encodeURIComponent(id);
  const displayQr = host && session && (showQr ?? session.phase === "lobby");
  const fatalError = ["login_required", "not_allowed", "expired", "not_found"].includes(connectionError);

  useEffect(() => {
    let active = true;
    if (host && joinUrl) void import("qrcode").then(module => module.default.toDataURL(joinUrl, { margin: 1, scale: 8 })).then(value => { if (active) setQr(value); }).catch(() => {});
    return () => { active = false; };
  }, [joinUrl, host]);

  useEffect(() => {
    if (session?.phase === "finished" || connectionError === "expired") {
      try { sessionStorage.removeItem("sort-draft:" + id + ":1"); sessionStorage.removeItem("sort-draft:" + id + ":2"); } catch { /* Storage is optional. */ }
    }
  }, [id, session?.phase, connectionError]);

  async function send(action: "join" | "submit" | SortControl, answers?: SortAnswers) {
    if (busy || !session) return;
    setBusy(true); setActionError("");
    try {
      const path = "/api/sort-sessions/" + encodeURIComponent(id);
      const next = action === "join" ? await sortApi(path + "/join", {})
        : action === "submit" ? await sortApi(path + "/submit", { round: session.round, answers })
        : await sortApi(path + "/control", { action }, true);
      accept(next); setConfirmFinish(false);
      if (action === "submit") { try { sessionStorage.removeItem("sort-draft:" + id + ":" + session.round); } catch { /* Storage is optional. */ } }
    } catch (failure) { setActionError(sortErrorCode(failure)); }
    finally { setBusy(false); }
  }

  if (loading || !session || fatalError) return <main className="sort-preview"><SortTopbar /><div className="sort-shell"><section className="sort-before-start"><Layers3 size={48} aria-hidden="true" /><h1>{t(loading ? "live.loading" : "title")}</h1>{!loading && connectionError ? <SortError code={connectionError} /> : null}{connectionError === "login_required" ? <Link className="sort-primary" href={"/" + locale + "/login?next=" + encodeURIComponent("/" + locale + "/sort/host/" + id)}>{t("live.login")}</Link> : null}</section></div></main>;

  const phaseLabel = session.phase === "lobby" ? "live.waiting" : session.phase === "finished" ? "live.finished" : session.phase === "collecting" ? "collecting" : "live.roundClosed";
  const results = session.resultsVisible && session.results;
  return <main className={"sort-preview sort-live-session " + (host ? "sort-live-host" : "sort-live-student")} data-presenting={host} lang={locale}>
    {host ? <Link className="sort-exit-screen" href={"/" + locale + "/teacher/board"} aria-label={t("back")}><X size={21} aria-hidden="true" /></Link> : <div className="sort-topbar"><Link href={"/" + locale + "/live"}><ArrowLeft size={17} aria-hidden="true" />321 LIVE</Link><span>{t("title")}</span></div>}
    <div className="sort-shell"><header className="sort-session-header"><div><span className="sort-eyebrow">{host ? "321 LIVE · " + t("title") : t("studentKicker")}</span><h1>{session.activity.title}</h1><p>{t(host ? "noStudentNames" : session.round === 2 ? "roundTwoText" : "studentIntro")}</p></div><div className="sort-session-badges"><span>{t("round", { number: session.round })}</span><span className="sort-phase" data-revealed={session.phase !== "collecting"}>{t(phaseLabel)}</span>{host && session.phase !== "finished" ? <button type="button" className="sort-live-code" aria-expanded={!!displayQr} aria-controls="sort-live-qr" onClick={() => setShowQr(!displayQr)}><span>{t("live.code")} <strong>{session.code}</strong></span><QrCode size={20} aria-hidden="true" /></button> : null}</div></header>
      {connectionError ? <SortError code={connectionError} /> : null}{actionError ? <SortError code={actionError} /> : null}
      {host ? <>
        <div className="sort-host-controls"><span className="sort-response-count"><Users size={19} aria-hidden="true" />{t("responseCount", { count: session.responseCount })}<small>{t("live.joined", { count: session.participantCount })}</small></span><div>
          {session.phase === "lobby" ? <button type="button" className="sort-primary" disabled={busy} onClick={() => void send("start")}>{t("live.startRound")}<ArrowRight size={18} aria-hidden="true" /></button> : null}
          {session.phase === "collecting" || session.phase === "closed" ? <button type="button" className="sort-primary" disabled={busy || !session.responseCount} onClick={() => void send(session.resultsVisible ? "hide" : "reveal")}>{session.resultsVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}{t(session.resultsVisible ? "hideResults" : "showResults")}</button> : null}
          {session.phase === "closed" && session.round === 1 ? <button type="button" className="sort-secondary" disabled={busy} onClick={() => void send("retry")}><RotateCcw size={17} aria-hidden="true" />{t("retry")}</button> : null}
          {session.phase !== "finished" ? <button type="button" className="sort-secondary" disabled={busy} onClick={() => setConfirmFinish(true)}>{t("live.finish")}</button> : <Link className="sort-secondary" href={"/" + locale + "/teacher/board/sort"}>{t("newActivity")}<ArrowRight size={17} aria-hidden="true" /></Link>}
        </div></div>
        {confirmFinish ? <div className="sort-live-end-confirm" role="alert"><div><strong>{t("live.finishQuestion")}</strong><p>{t("live.finishText")}</p></div><button type="button" className="sort-secondary" onClick={() => setConfirmFinish(false)} disabled={busy}>{t("live.cancel")}</button><button type="button" className="sort-primary" onClick={() => void send("finish")} disabled={busy}>{t("live.finish")}</button></div> : null}
        {displayQr ? <aside id="sort-live-qr" className="sort-live-qr"><div>{qr ? (
          <Image src={qr} width={220} height={220} unoptimized alt={t("live.qrAlt")} />
        ) : <QrCode size={80} aria-hidden="true" />}</div><div><span>{t("live.joinAt")}</span><strong>{typeof window === "undefined" ? "321school.com/live" : window.location.host + "/live"}</strong><p>{t("live.code")} <b>{session.code}</b></p><small>{t("live.noAccount")}</small></div><button type="button" className="sort-secondary" onClick={() => setShowQr(false)} aria-label={t("live.closeQr")}><X size={18} aria-hidden="true" /></button></aside> : null}
        {results ? <SortResults activity={session.activity} first={results.first} second={results.second} round={session.round} /> : <section className="sort-hidden-stage"><div className="sort-hidden-art" aria-hidden="true"><span><CircleArtwork /></span><span><Layers3 /></span><span><MessageCircle /></span><EyeOff /></div><h2>{t(session.phase === "lobby" ? "live.waitingTitle" : session.phase === "finished" ? "live.finished" : "emptyTitle")}</h2><p>{t(session.phase === "lobby" ? "live.waitingText" : session.phase === "finished" ? "live.finishedText" : "live.hiddenText")}</p></section>}
      </> : session.phase === "finished" ? <><section className="sort-student-confirmation"><span className="sort-confirm-icon"><CheckCheck size={36} aria-hidden="true" /></span><h2>{t("live.finished")}</h2><p>{t("live.finishedText")}</p></section>{results ? <SortResults activity={session.activity} first={results.first} second={results.second} round={session.round} /> : null}</>
        : !session.participant ? <section className="sort-student-confirmation"><span className="sort-confirm-icon"><Users size={36} aria-hidden="true" /></span><h2>{t("live.joinTitle")}</h2><p>{t("live.noAccount")}</p><button type="button" className="sort-primary" disabled={busy || session.phase === "closed"} onClick={() => void send("join")}>{t(busy ? "live.joining" : "live.join")}<ArrowRight size={18} aria-hidden="true" /></button></section>
        : session.phase === "lobby" ? <section className="sort-student-confirmation"><span className="sort-confirm-icon"><CheckCheck size={36} aria-hidden="true" /></span><h2>{t("live.youAreReady")}</h2><p>{t("live.waitForStart")}</p></section>
        : session.phase === "closed" || session.participant.submitted ? <><section className="sort-student-confirmation"><span className="sort-confirm-icon"><CheckCheck size={36} aria-hidden="true" /></span><h2>{t(session.participant.submitted ? "sentTitle" : "closedTitle")}</h2><p>{t(results ? "live.discussResults" : session.phase === "closed" ? "live.roundClosedText" : "live.waitForResults")}</p></section>{results ? <SortResults activity={session.activity} first={results.first} second={results.second} round={session.round} /> : null}</>
        : <SortStudentBoard key={session.id + ":" + session.round} id={session.id} round={session.round} activity={session.activity} busy={busy} onSubmit={answers => send("submit", answers)} />}
      {!host ? <footer className="sort-page-footer"><span>321 LIVE</span><span>{t("live.privacy")}</span></footer> : null}
    </div>
  </main>;
}

function CircleArtwork() { return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="8" /></svg>; }
