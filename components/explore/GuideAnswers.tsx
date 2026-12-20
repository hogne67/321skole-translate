"use client";

import { createContext, useContext, useId, useState, type ReactNode } from "react";
import type { GuideStop } from "@/lib/explore/guide";
import type { StopTask, TaskText } from "@/lib/explore/tasks";
import { answerKey, answerKind, stopAnswerCounts, updateAnswer, type GuideAnswers } from "@/lib/explore/guideAnswers";
import type { ExploreCopy } from "./copy";

type Session = {
  answers: GuideAnswers;
  set: (key: string, value: string) => void;
  reset: () => void;
  shared: boolean;
};

const AnswerContext = createContext<Session | null>(null);

// Mounted for one shared tour, or one standalone walk. Nothing goes into the guide data.
export function GuideAnswersProvider({ children, shared = false }: { children: ReactNode; shared?: boolean }) {
  const [answers, setAnswers] = useState<GuideAnswers>(() => new Map());
  return <AnswerContext.Provider value={{
    answers, shared,
    set: (key, value) => setAnswers(current => updateAnswer(current, key, value)),
    reset: () => setAnswers(new Map()),
  }}>{children}</AnswerContext.Provider>;
}

export function useGuideAnswers() {
  return useContext(AnswerContext);
}

export function GuideTaskAnswer({ stopId, task, text, copy }: {
  stopId: string; task: StopTask; text: TaskText; copy: ExploreCopy;
}) {
  const session = useGuideAnswers();
  // A walk dialog can sit above a guide with the same question. Keep the radio groups independent.
  const group = useId();
  const options = text.options.length > 0 ? <ol className="guide-task-options">
    {text.options.map((option, i) => <li key={i}>{option}</li>)}
  </ol> : null;
  if (!session) return options;
  const key = answerKey(stopId, task.id);
  const answer = session.answers.get(key) ?? "";
  const kind = answerKind(task);
  if (kind === "choice") return <>
    <fieldset className="walk-choices explore-no-print" aria-label={text.prompt}>
      {text.options.map((option, index) => <label key={index}>
        <input type="radio" name={group} checked={answer === String(index)}
          onChange={() => session.set(key, String(index))} />
        <span>{option}</span>
      </label>)}
    </fieldset>
    {options}
  </>;
  if (kind === "check") return <label className="walk-check explore-no-print">
    <input type="checkbox" checked={answer === "done"} onChange={e => session.set(key, e.target.checked ? "done" : "")} />
    {copy.walkDone}
  </label>;
  if (kind === "text") return <label className="walk-answer explore-no-print">{copy.walkAnswer}
    <textarea rows={2} maxLength={2400} autoComplete="off" dir="auto" value={answer}
      aria-label={copy.walkAnswer + " · " + text.prompt} onChange={e => session.set(key, e.target.value)} />
  </label>;
  return null;
}

export function GuideAnswerStatus({ stop, language, original, copy, compact }: {
  stop: GuideStop; language: string; original: string; copy: ExploreCopy; compact?: boolean;
}) {
  const session = useGuideAnswers();
  if (!session) return null;
  const { answered, total } = stopAnswerCounts(stop, language, original, session.answers);
  if (!total) return null;
  if (compact) return <small className="guide-answer-count">
    {copy.answeredTasks.replace("{count}", String(answered)).replace("{total}", String(total))}
  </small>;
  if (!answered) return null;
  return <small className="walk-answer-note explore-no-print">
    {session.shared ? copy.sharedAnswers : copy.localAnswers}
  </small>;
}
