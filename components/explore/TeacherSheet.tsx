"use client";

import { useLocale } from "next-intl";
import type { Guide } from "@/lib/explore/guide";
import { guideLanguage } from "@/lib/explore/localization";
import { teacherSheet, type TeacherTask } from "@/lib/explore/teacherSheet";
import type { PrintableTour } from "@/lib/explore/tourBook";
import type { RebusPage } from "@/lib/explore/printRebus";
import { TeacherRebus } from "./PrintRebus";
import { exploreCopy } from "./copy";
import { outdoorCopy } from "./outdoorCopy";
import { taskCopy } from "./taskCopy";
import "./teacherSheet.css";

const labels = {
  nb: {
    title: "Lærerark • Fasit", notes: "Lærernotater", open: "Åpen oppgave",
    missing: "Mangler fasit", unmarked: "Riktig alternativ er ikke markert",
  },
  en: {
    title: "Teacher sheet • Answer key", notes: "Teacher notes", open: "Open-ended task",
    missing: "No answer provided", unmarked: "No correct option marked",
  },
  pt: {
    title: "Folha do professor • Gabarito", notes: "Notas do professor", open: "Atividade aberta",
    missing: "Sem resposta indicada", unmarked: "Nenhuma opção correta marcada",
  },
};

function Question({ task, language, locale }: { task: TeacherTask; language: string; locale: string }) {
  const ui = labels[locale === "nb" ? "nb" : locale === "pt" ? "pt" : "en"];
  const copy = taskCopy(locale);
  return <div className="teacher-task">
    <h4><strong>{task.label}</strong> {copy.kinds[task.kind]}</h4>
    <div>
      <div className="teacher-prompt" lang={task.language} dir="auto">{task.text}</div>
      {task.options.length > 0 && <ol lang={task.language}>
        {task.options.map((option, index) => <li key={index}>
          {String.fromCharCode(65 + index)}. <bdi>{option}</bdi>
        </li>)}
      </ol>}
      {task.correct && <div className="teacher-answer">
        <strong>{copy.correct}</strong> <bdi lang={task.language}>{task.correct}</bdi>
      </div>}
      {(["solution", "hint"] as const).map(key => {
        const field = task[key];
        if (!field) return null;
        return <div key={key} className={key === "solution" ? "teacher-answer" : "teacher-hint"}>
          <strong>{copy[key]}</strong>{" "}
          {field.language !== language && <small>({guideLanguage(field.language)?.label ?? field.language}) </small>}
          <bdi lang={field.language}>{field.text}</bdi>
        </div>;
      })}
      {task.status && <div className="teacher-status" data-open={task.status === "open"}>{ui[task.status]}</div>}
    </div>
  </div>;
}

export default function TeacherSheet({ guide, tour, notes, timing, rebusPage }: {
  guide: Guide; tour: PrintableTour; notes: string; timing?: string; rebusPage?: RebusPage;
}) {
  const locale = useLocale();
  const ui = labels[locale === "nb" ? "nb" : locale === "pt" ? "pt" : "en"];
  const common = outdoorCopy(locale);
  const copy = exploreCopy(locale);
  const stops = teacherSheet(guide, tour, outdoorCopy(tour.language.split("-")[0]).observation);

  return <div className="teacher-sheet" lang={locale}>
    <header>
      <div className="teacher-mark">{ui.title}</div>
      <h2 lang={tour.title.language} dir="auto">{tour.title.text || copy.untitled}</h2>
      <div className="teacher-summary">
        <span>{stops.length} {stops.length === 1 ? common.stop : common.stops}</span>
        {timing && <span>{timing}</span>}
      </div>
    </header>
    {rebusPage && guide.rebus && <TeacherRebus puzzle={guide.rebus} page={rebusPage} locale={locale} />}
    {notes.trim() && <aside>
      <strong>{ui.notes}</strong>
      <div dir="auto">{notes.trim()}</div>
    </aside>}
    {stops.map(stop => <section className="teacher-stop" key={stop.id}>
      <h3><span>{stop.number}</span><bdi lang={stop.title.language}>{stop.title.text || copy.stop}</bdi></h3>
      {stop.questions.map(task => <Question key={task.label} task={task} language={tour.language} locale={locale} />)}
    </section>)}
  </div>;
}
