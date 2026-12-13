"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Check, Circle, Clock3, Diamond, Eye, Layers3, Maximize, MessageCircle, Minimize, Moon, Play, QrCode, RotateCcw, Settings2, Square, Sun, Triangle, Trophy, Users, Volume2, VolumeX, X } from "lucide-react";
import { quizDisplayAction, quizPhaseSeconds, type SessionView, type ScoreRow } from "@/lib/live/quizDisplay";
import "./quizScreen.css";

type Timings = { answerSeconds: number; revealSeconds: number; resultsSeconds: number; nextSeconds: number };
type Props = {
  session: SessionView | null; error: string; busy: boolean; secondsLeft: number | null;
  qrUrl: string; liveUrlText: string; timings: Timings; timingDirty: boolean;
  onTiming: (key: keyof Timings, value: number) => void;
  onControl: (action: string, mode?: "manual" | "auto") => void;
  onClose: () => void; audioEnabled: boolean; onAudio: () => void; speaking: boolean; onSpeak: () => void;
};

function ScreenDialog({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const t = useTranslations("teacherBoardIndex.quizScreen");
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current; if (!dialog) return; if (open && !dialog.open) dialog.showModal(); else if (!open && dialog.open) dialog.close(); }, [open]);
  return <dialog className="quiz-screen-dialog" ref={ref} onClose={onClose} aria-label={title}><header><h2>{title}</h2><button type="button" className="quiz-icon-button" onClick={onClose} aria-label={t("closeDialog")}><X aria-hidden="true" /></button></header>{children}</dialog>;
}

export default function QuizScreen(props: Props) {
  const { session, busy, secondsLeft } = props;
  const t = useTranslations("teacherBoardIndex.quizScreen");
  const ref = useRef<HTMLElement>(null);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [qrOpen, setQrOpen] = useState(false), [fullscreen, setFullscreen] = useState(false);
  const [confirm, setConfirm] = useState<"reset" | "finish" | null>(null);
  const question = session?.questions[session.currentIndex];
  const action = session ? quizDisplayAction(session) : "showAnswer";
  const actionLabel = action === "showAnswer" ? "showAnswer" : action === "showResults" ? "showResults" : action === "finish" ? "finishQuiz" : action === "next" ? "startQuestion" : "nextQuestion";
  const revealing = session?.showAnswer === true || session?.phase === "reveal";
  const time = secondsLeft ?? (session ? quizPhaseSeconds(session) : 0);
  useEffect(() => { const update = () => setFullscreen(document.fullscreenElement === ref.current); document.addEventListener("fullscreenchange", update); return () => document.removeEventListener("fullscreenchange", update); }, []);
  async function toggleFullscreen() { try { if (document.fullscreenElement) await document.exitFullscreen(); else await ref.current?.requestFullscreen(); } catch { /* Browser full screen is optional. */ } }

  return <main ref={ref} className="quiz-screen" data-theme={theme} data-phase={session?.status === "active" ? session.phase : session?.status ?? "loading"}>
    <header className="quiz-screen-header"><div className="quiz-screen-brand"><span className="quiz-brand-mark" aria-hidden="true"><Triangle /><Diamond /><Circle /><Square /></span><div><strong>321 LIVE <span>/ QUIZ</span></strong><small>{session?.title || t("displayTitle")}</small></div></div>
      <div className="quiz-screen-header-actions">{session ? <button type="button" className="quiz-code-button" onClick={() => setQrOpen(true)} aria-label={t("showQr")}><small>{t("code")}</small><strong>{session.code}</strong><QrCode size={21} aria-hidden="true" /></button> : null}
        <details className="quiz-screen-tools"><summary aria-label={t("tools")}><Settings2 size={20} aria-hidden="true" /><span>{t("tools")}</span></summary><div>
          {session?.status === "active" && question ? <button type="button" onClick={props.onSpeak}><Volume2 size={18} aria-hidden="true" />{t(props.speaking ? "stopReading" : "readQuestion")}</button> : null}
          <button type="button" onClick={() => setTheme(current => current === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}{t(theme === "dark" ? "lightBackground" : "darkBackground")}</button>
          <button type="button" onClick={props.onAudio} aria-pressed={props.audioEnabled}>{props.audioEnabled ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}{t(props.audioEnabled ? "audioOn" : "audioOff")}</button>
          <button type="button" onClick={() => void toggleFullscreen()}>{fullscreen ? <Minimize size={18} aria-hidden="true" /> : <Maximize size={18} aria-hidden="true" />}{t(fullscreen ? "exitFullscreen" : "fullscreen")}</button>
          {session && session.status !== "lobby" ? <button type="button" onClick={() => setConfirm("reset")}><RotateCcw size={18} aria-hidden="true" />{t("reset")}</button> : null}
          {session?.status === "active" ? <button type="button" onClick={() => setConfirm("finish")}><X size={18} aria-hidden="true" />{t("finishQuiz")}</button> : null}
        </div></details><button type="button" className="quiz-icon-button" onClick={props.onClose} aria-label={t("closeTitle")}><X size={22} aria-hidden="true" /></button>
      </div></header>
    {props.error ? <div className="quiz-screen-error" role="alert">{props.error}</div> : null}
    <div className="quiz-screen-stage">
      {!session ? <section className="quiz-screen-loading"><Layers3 size={48} aria-hidden="true" /><h1>{t("loading")}</h1></section>
        : session.status === "lobby" ? <QuizLobby {...props} />
        : session.status === "finished" ? <QuizScores scores={session.scores} finished />
        : session.phase === "results" ? <QuizScores scores={session.scores} />
        : session.phase === "next" ? <section className="quiz-next-scene"><span className="quiz-eyebrow">{t("nextQuestion")}</span><h1>{t("getReady")}</h1><div className="quiz-next-number">{session.mode === "auto" ? time : <ArrowRight aria-hidden="true" />}</div><p>{t(session.mode === "auto" ? "timerAuto" : "timerManual")}</p></section>
        : question ? <section className="quiz-question-scene"><div className="quiz-question-meta"><span className="quiz-eyebrow">{t("questionLabel", { current: session.currentIndex + 1, total: session.questions.length })}</span><span><Users size={17} aria-hidden="true" />{t("answersReceived", { answers: session.currentAnswerCount, participants: session.participantCount })}</span></div>
          <h1 data-dense={question.question.length > 150}>{question.question}</h1>
          <p className="quiz-question-guidance">{t(revealing ? "revealPhase" : "questionPhase")}</p>
          <div className="quiz-answer-grid">{question.options.map((option, index) => { const Icon = [Triangle, Diamond, Circle, Square][index % 4]; const correct = revealing && index === question.correctIndex; const count = session.counts[option] ?? 0; const percent = Math.round(count / Math.max(1, session.currentAnswerCount) * 100); return <article className="quiz-answer-tile" data-tone={index % 4} data-revealed={revealing} data-correct={correct} key={index}>
            <div className="quiz-answer-content"><span className="quiz-answer-symbol" aria-hidden="true"><Icon /><b>{String.fromCharCode(65 + index)}</b></span><h2>{option}</h2>{correct ? <span className="quiz-correct-mark" aria-label={t("correctOption")}><Check size={27} aria-hidden="true" /></span> : null}</div>
            {revealing ? <div className="quiz-answer-distribution"><span>{t("answerDistribution", { count, percent })}</span><div className="quiz-answer-track"><span style={{ width: percent + "%" }} /></div></div> : null}
          </article>; })}</div>
          {revealing && question.explanation ? <aside className="quiz-answer-explanation"><MessageCircle size={22} aria-hidden="true" /><div><strong>{t("explanation")}</strong><p>{question.explanation}</p></div></aside> : null}
        </section> : <section className="quiz-screen-loading"><h1>{t("noQuestion")}</h1></section>}
    </div>
    <footer className="quiz-screen-footer">{session?.status === "active" ? <>
      <div className="quiz-screen-pace">{session.mode === "auto" ? <QuizTimer seconds={time} total={quizPhaseSeconds(session)} label={t(session.phase === "answer" ? "timeLeft" : "continueIn")} /> : <span><Clock3 size={18} aria-hidden="true" />{t("manualPace")}</span>}</div>
      <div className="quiz-question-dots" aria-label={t("questionLabel", { current: session.currentIndex + 1, total: session.questions.length })}>{session.questions.map((_, index) => <span key={index} data-current={index === session.currentIndex} data-done={index < session.currentIndex} />)}</div>
      <button type="button" className="quiz-primary-button" disabled={busy} onClick={() => action === "finish" ? setConfirm("finish") : props.onControl(action)}>{action === "showAnswer" ? <Eye size={19} aria-hidden="true" /> : null}{t(actionLabel)}<ArrowRight size={20} aria-hidden="true" /></button>
    </> : session?.status === "finished" ? <><span className="quiz-finished-note">321 LIVE · {t("scoreHeading")}</span><button type="button" className="quiz-primary-button" disabled={busy} onClick={() => setConfirm("reset")}><RotateCcw size={19} aria-hidden="true" />{t("reset")}</button></> : <span className="quiz-finished-note">321 LIVE · {t("lobbyText")}</span>}</footer>
    <ScreenDialog open={qrOpen} title={t("joinHeading")} onClose={() => setQrOpen(false)}><QuizJoin qrUrl={props.qrUrl} code={session?.code || "------"} liveUrl={props.liveUrlText} /></ScreenDialog>
    <ScreenDialog open={confirm !== null} title={t(confirm === "reset" ? "restartQuestion" : "finishQuestion")} onClose={() => setConfirm(null)}><p className="quiz-confirm-text">{t(confirm === "reset" ? "restartText" : "finishText")}</p><div className="quiz-confirm-actions"><button type="button" className="quiz-secondary-button" onClick={() => setConfirm(null)}>{t("cancel")}</button><button type="button" className="quiz-primary-button" disabled={busy} onClick={() => { if (confirm) props.onControl(confirm); setConfirm(null); }}>{t(confirm === "reset" ? "reset" : "finishQuiz")}</button></div></ScreenDialog>
  </main>;
}

function QuizJoin({ qrUrl, code, liveUrl }: { qrUrl: string; code: string; liveUrl: string }) {
  const t = useTranslations("teacherBoardIndex.quizScreen");
  return (
    <div className="quiz-join-panel">
      <div className="quiz-join-code">
        <span>{t("participantCode")}</span>
        <strong>{code}</strong>
        <p>{t("goTo")} <b>{liveUrl}</b></p>
        <p>{t("liveSharingNotice")}</p>
      </div>
      <div className="quiz-join-qr">
        {qrUrl
          ? <Image src={qrUrl} alt={t("qrAlt")} width={240} height={240} unoptimized />
          : <QrCode size={100} aria-label={t("makingQr")} />}
      </div>
    </div>
  );
}

function QuizLobby(props: Props) {
  const t = useTranslations("teacherBoardIndex.quizScreen"); const session = props.session!; const participants = session.participants.slice(0, 18);
  return <section className="quiz-lobby"><QuizJoin code={session.code} qrUrl={props.qrUrl} liveUrl={props.liveUrlText} /><div className="quiz-lobby-main"><span className="quiz-eyebrow">{t("readyForLiveQuiz")}</span><h1>{session.title}</h1><div className="quiz-lobby-badges"><span>{t("questionCount", { count: session.questions.length })}</span><strong><Users size={21} aria-hidden="true" />{t("participantsReady", { count: session.participantCount })}</strong></div><div className="quiz-lobby-participants" aria-live="polite">{participants.length ? participants.map(p => <span key={p.id}>{p.emoji} {p.alias}</span>) : <p>{t("waitingParticipants")}</p>}{session.participantCount > participants.length ? <span>{t("participantsMore", { count: session.participantCount - participants.length })}</span> : null}</div>
      <details className="quiz-timing-settings"><summary><Settings2 size={17} aria-hidden="true" />{t("settings")}</summary><div><p>{t("timings")}</p><fieldset disabled={props.busy}>{([['answerSeconds', 'answerDeadline', [15, 30, 60]], ['revealSeconds', 'correctAnswer', [10, 20, 30]], ['resultsSeconds', 'result', [10, 20, 30]], ['nextSeconds', 'countdown', [5, 10]]] as const).map(([key, label, choices]) => <div className="quiz-timing-group" key={key}><span>{t(label)}</span><div>{choices.map(value => <button type="button" key={value} aria-pressed={props.timings[key] === value} onClick={() => props.onTiming(key, value)}>{value} {t("seconds")}</button>)}</div></div>)}</fieldset><button type="button" className="quiz-secondary-button" disabled={props.busy || !props.timingDirty} onClick={() => props.onControl("settings")}>{t("saveTimes")}</button></div></details>
      <div className="quiz-lobby-start"><button type="button" className="quiz-primary-button" disabled={props.busy} onClick={() => props.onControl("start", "manual")}><Play size={21} aria-hidden="true" />{t("startManual")}</button><button type="button" className="quiz-secondary-button" disabled={props.busy} onClick={() => props.onControl("start", "auto")}><Play size={20} aria-hidden="true" />{t("startAuto")}</button></div>
    </div></section>;
}

function QuizTimer({ seconds, total, label }: { seconds: number; total: number; label: string }) {
  return <div className="quiz-timer" data-urgent={seconds <= 5}><span><Clock3 size={18} aria-hidden="true" />{label}<strong>{seconds}<small>s</small></strong></span><div className="quiz-timer-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={Math.max(1, total)} aria-valuenow={Math.min(total, Math.max(0, seconds))}><span style={{ width: Math.max(0, Math.min(100, seconds / Math.max(1, total) * 100)) + "%" }} /></div></div>;
}

function QuizScores({ scores, finished = false }: { scores: ScoreRow[]; finished?: boolean }) {
  const t = useTranslations("teacherBoardIndex.quizScreen");
  const locale = useLocale();
  const number = (value: number) => value.toLocaleString(locale === "pt" ? "pt-BR" : locale);
  return <section className="quiz-score-scene"><div className="quiz-score-heading"><Trophy size={38} aria-hidden="true" /><span className="quiz-eyebrow">{t(finished ? "scoreHeading" : "resultsSoFar")}</span><h1>{t(finished ? "quizFinished" : "top3")}</h1></div>{scores.length ? <><ol className="quiz-podium">{scores.slice(0, 3).map((row, index) => <li key={row.participantId} data-rank={index + 1}><span className="quiz-podium-medal">{index === 0 ? <Trophy aria-hidden="true" /> : index + 1}</span><span className="quiz-podium-emoji" aria-hidden="true">{row.emoji}</span><h2>{row.alias}</h2><strong>{number(row.score)} <small>{t("points")}</small></strong><span>{t("place", { rank: index + 1 })}</span>{finished ? <p>{t("correctCount", { count: row.correct })}</p> : null}</li>)}</ol>{finished && scores.length > 3 ? <ol className="quiz-score-runners" start={4}>{scores.slice(3, 5).map((row, index) => <li key={row.participantId}><span>{index + 4}.</span><strong>{row.emoji} {row.alias}</strong><b>{number(row.score)} <small>{t("points")}</small></b></li>)}</ol> : null}</> : <p>{t("noAnswers")}</p>}</section>;
}
