"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { ChevronRight, ClipboardList, KeyRound, LockKeyhole, Trophy, X } from "lucide-react";
import type { Guide } from "@/lib/explore/guide";
import { answerKey, answerKind, finishNotice } from "@/lib/explore/guideAnswers";
import { completeTask, localizedTask, stopTasks, taskLabel } from "@/lib/explore/tasks";
import { MAX_REBUS_SOLUTION } from "@/lib/explore/rebus";
import { rebusSymbols } from "@/lib/explore/rebusGame";
import { ExploreImage } from "./ExploreStopMedia";
import { useGuideAnswers } from "./GuideAnswers";
import { answerBookCopy } from "./answerBookCopy";
import { exploreCopy } from "./copy";
import "./guideAnswerBook.css";

type Session = NonNullable<ReturnType<typeof useGuideAnswers>>;
type Props = { guide: Guide; language: string; onStop: (id: string) => void; compact?: boolean; bottom?: boolean };

function clueCount(progress: NonNullable<Session["progress"]>, locale: string) {
  return answerBookCopy(locale).clues.replace("{count}", String(progress.count)).replace("{total}", String(progress.clues.size));
}

export function ClueFeedback({ clue, triedChoice }: { clue: { symbol: string; when: "answered" | "correct" }; triedChoice: boolean }) {
  const ui = answerBookCopy(useLocale());
  return <p className="rebus-reward explore-no-print" role="status" data-found={!!clue.symbol}>
    <KeyRound size={17} aria-hidden />
    {clue.symbol ? <>{ui.found} <b>{clue.symbol}</b></> : triedChoice ? ui.retry : clue.when === "correct" ? ui.correct : ui.answer}
  </p>;
}

function answerRows(guide: Guide, language: string) {
  return guide.stops.map((stop, index) => {
    const tasks = stopTasks(stop).flatMap((task, i) => {
      const kind = answerKind(task);
      const text = localizedTask(task, language, guide.language);
      return kind && completeTask(text) ? [{
        id: task.id, key: answerKey(stop.id, task.id), label: taskLabel(index + 1, i), text, kind,
      }] : [];
    });
    const title = stop.translations?.[language]?.title.trim() || stop.title;
    return { id: stop.id, number: index + 1, title, tasks };
  }).filter(row => row.tasks.length);
}

function Puzzle({ guide, session }: { guide: Guide; session: Session }) {
  const locale = useLocale();
  const ui = answerBookCopy(locale);
  const [guess, setGuess] = useState("");
  const [wrong, setWrong] = useState(false);
  const puzzle = guide.rebus;
  const { progress, solved } = session;
  if (!progress || !puzzle) return null;
  if (solved) return <section className="rebus-finished">
    <Trophy size={34} aria-hidden />
    <h3 role="status">{ui.done}</h3>
    <strong dir="auto">{rebusSymbols(puzzle.solution).join("")}</strong>
    {puzzle.image && <ExploreImage source={puzzle.image} alt="" />}
    {puzzle.text && <p lang={guide.language} dir="auto">{puzzle.text}</p>}
  </section>;

  return <section className="rebus-collection">
    <h3><KeyRound size={19} aria-hidden />{clueCount(progress, locale)}</h3>
    <ol dir="ltr">{Array.from(progress.clues, ([id, clue]) =>
      <li key={id} data-earned={!!clue.symbol}>{clue.symbol || "?"}</li>)}</ol>
    {progress.ready ? <form className="rebus-guess" onSubmit={event => {
      event.preventDefault();
      setWrong(!session.solve(guess));
    }}>
      <label>{puzzle.kind === "word" ? ui.word : ui.code}
        <input type="text" inputMode={puzzle.kind === "code" ? "numeric" : "text"} maxLength={MAX_REBUS_SOLUTION}
          autoComplete="off" spellCheck={false} autoCapitalize="characters" dir="auto"
          value={guess} onChange={e => { setGuess(e.target.value); setWrong(false); }} />
      </label>
      <button type="submit" disabled={!guess.trim()}>{ui.check}</button>
      {wrong && <p role="alert" className="rebus-feedback">{ui.wrong}</p>}
    </form> : <p><LockKeyhole size={16} aria-hidden />{ui.need}</p>}
  </section>;
}

function AnswerDialog({ guide, rows, session, onStop, onClose }: Pick<Props, "guide" | "onStop"> & {
  rows: ReturnType<typeof answerRows>; session: Session; onClose: () => void;
}) {
  const locale = useLocale();
  const ui = answerBookCopy(locale);
  const copy = exploreCopy(locale);
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const element = ref.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return <dialog className="guide-answers-dialog explore-no-print" ref={ref} aria-labelledby={id} lang={locale} dir="auto"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="answers-heading">
      <h2 id={id}><ClipboardList size={21} aria-hidden />{ui.title}</h2>
      <button type="button" onClick={onClose} aria-label={ui.close}><X size={20} aria-hidden /></button>
    </div>
    <Puzzle session={session} guide={guide} />
    <ol className="answer-stops">
      {rows.map(row => {
        const clue = session.progress?.clues.get(row.id);
        return <li key={row.id}>
          <button type="button" onClick={() => { onClose(); requestAnimationFrame(() => onStop(row.id)); }}>
            <span className="explore-number">{row.number}</span>
            <bdi>{row.title || copy.stop}</bdi>
            <ChevronRight size={19} aria-hidden />
          </button>
          <dl>{row.tasks.map(task => {
            const value = session.answers.get(task.key) ?? "";
            const answer = !value.trim() ? "" : task.kind === "check" ? copy.walkDone
              : task.kind === "choice" ? task.text.options[Number(value)] : value;
            const reward = clue?.taskId === task.id ? clue : null;
            return <div key={task.id}>
              <dt><b>{task.label}</b> <bdi lang={task.text.language}>{task.text.prompt}</bdi></dt>
              <dd data-empty={!answer}><bdi>{answer || ui.pending}</bdi>
                {reward && <span className="answer-clue">
                  <KeyRound size={15} aria-hidden />
                  {reward.symbol || (answer ? ui.retry : "?")}
                </span>}
              </dd>
            </div>;
          })}</dl>
        </li>;
      })}
    </ol>
    <small>{copy.sharedAnswers}</small>
  </dialog>;
}

// Reaching the last pin and earning the last clue are separate events. Keep the
// notice outside the scrolling stop and let the child finish reading or typing.
export function GuideFinishNotice({ guide, language, onStop, allVisited }: Pick<Props, "guide" | "language" | "onStop"> & {
  allVisited: boolean;
}) {
  const locale = useLocale();
  const ui = answerBookCopy(locale);
  const session = useGuideAnswers();
  const [open, setOpen] = useState(false);
  if (!session) return null;
  const { progress } = session;
  if (open) return <AnswerDialog guide={guide} rows={answerRows(guide, language)} session={session} onStop={onStop} onClose={() => setOpen(false)} />;
  const notice = finishNotice(allVisited && guide.stops.length > 1, session);
  if (!notice) return null;
  const ready = notice === "ready";
  const hasAnswers = ready || answerRows(guide, language).length > 0;
  return <div key={notice} className="guide-finish-notice explore-no-print" lang={locale} dir="auto" data-ready={ready}>
    {ready ? <KeyRound size={22} aria-hidden /> : <Trophy size={22} aria-hidden />}
    <div>
      <strong role="status">{ui[notice]}{!ready && progress && <small>{clueCount(progress, locale)}</small>}</strong>
      {hasAnswers && <button type="button" className="guide-finish-action" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {ready ? ui.solve : ui.title}<ChevronRight size={17} aria-hidden />
      </button>}
    </div>
    <button type="button" className="guide-finish-close" aria-label={ui.dismiss} onClick={() => session.dismiss(notice)}>
      <X size={20} aria-hidden />
    </button>
  </div>;
}

export function GuideAnswerBook({ guide, language, compact, bottom, onStop }: Props) {
  const locale = useLocale();
  const ui = answerBookCopy(locale);
  const session = useGuideAnswers();
  const [open, setOpen] = useState(false);
  const rows = useMemo(() => answerRows(guide, language), [guide, language]);
  if (!session || !rows.length) return null;
  const { progress, solved } = session;
  const tasks = rows.flatMap(row => row.tasks);
  const answered = tasks.filter(item => session.answers.get(item.key)?.trim()).length;
  const count = progress
    ? clueCount(progress, locale)
    : exploreCopy(locale).answeredTasks.replace("{count}", String(answered)).replace("{total}", String(tasks.length));
  const unlocked = progress?.ready && !solved;
  const status = solved ? ui.done : unlocked ? ui.solve : count;
  const Icon = solved ? Trophy : unlocked ? KeyRound : ClipboardList;
  if (bottom && !answered) return null;
  return <>
    <button type="button" className="guide-answers-open explore-no-print" data-compact={!!compact}
      data-ready={!!unlocked} aria-haspopup="dialog" aria-label={ui.title + " · " + status} title={ui.title}
      onClick={() => setOpen(true)}>
      <Icon size={19} aria-hidden />{!compact && <><span>{ui.title}</span><small>{status}</small></>}
    </button>
    {open && <AnswerDialog guide={guide} rows={rows} session={session} onStop={onStop} onClose={() => setOpen(false)} />}
  </>;
}
