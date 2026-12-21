import { KeyRound, PencilLine } from "lucide-react";
import type { Rebus } from "@/lib/explore/rebus";
import { teacherRebusKey, type RebusPage } from "@/lib/explore/printRebus";
import type { PrintableTour } from "@/lib/explore/tourBook";
import { exploreCopy } from "./copy";
import { outdoorCopy } from "./outdoorCopy";
import { rebusEditorCopy } from "./rebusEditorCopy";
import "./printRebus.css";

const labels = {
  nb: {
    field: "Svarfelt for rebus", solutionPage: "Løsningsark med fasit",
    separate: "Fasiten starter på en ny side. Skriv den ut separat hvis elevene skal få den etterpå.",
    sheet: "Samleside for rebusen", key: "Fasit til rebusen",
    missing: "Rebusen er utelatt. Du mangler spor fra post {numbers}.", restore: "Ta med manglende poster",
    incomplete: "Rebusen er utelatt. Gjør den ferdig i «Avslutning» før du skriver den ut.",
    letters: "Samle bokstavene", digits: "Samle sifrene",
    collect: "Finn oppgaven på hver post. Skriv sporet du får i ruta ved siden av navnet på posten.",
    word: "Mitt løsningsord", code: "Min tallkode",
    solveWord: "Hvilket ord kan du lage av alle bokstavene? Skriv én bokstav i hver rute.",
    solveCode: "Sett alle sifrene i riktig rekkefølge. Skriv ett siffer i hver rute.",
  },
  en: {
    field: "Puzzle answer boxes", solutionPage: "Solution page with answer",
    separate: "The answer starts on a new page. Print it separately to hand it out later.",
    sheet: "Puzzle collection page", key: "Puzzle answer key",
    missing: "Puzzle omitted. Missing clues from stops {numbers}.", restore: "Include missing stops",
    incomplete: "Puzzle omitted. Complete it in “Ending” before printing.",
    letters: "Collect the letters", digits: "Collect the digits",
    collect: "Complete the tasks below. Write each clue in the box next to its task.",
    word: "My secret word", code: "My number code",
    solveWord: "Put the letters in the right order. Use each letter once.",
    solveCode: "Put the digits in the right order. Use each digit once.",
  },
  pt: {
    field: "Espaço para a resposta do enigma", solutionPage: "Página com a solução",
    separate: "A solução começa em uma nova página. Imprima-a separadamente para entregá-la depois.",
    sheet: "Página de pistas do enigma", key: "Gabarito do enigma",
    missing: "Enigma omitido. Faltam pistas das paradas {numbers}.", restore: "Incluir paradas que faltam",
    incomplete: "Enigma omitido. Complete-o em “Encerramento” antes de imprimir.",
    letters: "Reúna as letras", digits: "Reúna os dígitos",
    collect: "Resolva as atividades abaixo. Escreva a pista no quadrado ao lado da atividade.",
    word: "Minha palavra secreta", code: "Meu código numérico",
    solveWord: "Coloque as letras na ordem certa. Use cada letra uma vez.",
    solveCode: "Coloque os dígitos na ordem certa. Use cada dígito uma vez.",
  },
};

export function printRebusCopy(locale: string) {
  return locale === "nb" ? labels.nb : locale === "pt" ? labels.pt : labels.en;
}

export function WorkbookRebus({ page, title, language }: {
  page: RebusPage; title: PrintableTour["title"]; language: string;
}) {
  const locale = language.split("-")[0];
  const ui = printRebusCopy(locale);
  const common = outdoorCopy(locale);
  const word = page.kind === "word";
  return <section className="workbook-rebus" data-dense={page.stops.length > 8}>
    <div className="book-meta"><KeyRound size={18} aria-hidden /><bdi lang={title.language}>{title.text || ui.sheet}</bdi></div>
    <h2>{word ? ui.letters : ui.digits}</h2>
    <div className="sheet-person"><span>{common.name}</span><span>{common.date}</span></div>
    <p>{ui.collect}</p>
    <ul className="rebus-trail">
      {page.stops.map(stop => <li key={stop.id}>
        <strong>{stop.label}</strong>
        <bdi lang={stop.title.language}>{stop.title.text}</bdi>
        <i aria-hidden />
      </li>)}
    </ul>
    <RebusAnswer page={page} language={language} />
  </section>;
}

export function RebusAnswer({ page, language }: { page: RebusPage; language: string }) {
  const ui = printRebusCopy(language.split("-")[0]);
  const word = page.kind === "word";
  return <div className="rebus-solve">
    <h3><PencilLine size={21} aria-hidden />{word ? ui.word : ui.code}</h3>
    <p>{word ? ui.solveWord : ui.solveCode}</p>
    <div className="rebus-blanks" aria-hidden>
      {page.stops.map(stop => <i key={stop.id} />)}
    </div>
  </div>;
}

// Only the teacher's explicit print choice adds the solution and the unlocked ending.
export function BookSolution({ page, puzzle, title, language, original, pictures }: {
  page: RebusPage; puzzle: Rebus; title: PrintableTour["title"]; language: string; original: string; pictures: boolean;
}) {
  const locale = language.split("-")[0];
  const ui = printRebusCopy(locale);
  const { solution } = teacherRebusKey(puzzle, page);
  return <section className="book-solution" data-long={puzzle.text.length > 900}>
    <div className="book-meta"><KeyRound size={18} aria-hidden />{ui.key}</div>
    <h2 lang={title.language} dir="auto">{title.text || exploreCopy(locale).untitled}</h2>
    <div className="book-solution-key">
      <strong>{rebusEditorCopy(locale)[page.kind]}</strong>
      <bdi lang={original}>{solution}</bdi>
    </div>
    {pictures && puzzle.image && <img src={puzzle.image} alt="" loading="eager" />}
    {puzzle.text.trim() && <p lang={original} dir="auto">{puzzle.text.trim()}</p>}
  </section>;
}

export function TeacherRebus({ puzzle, page, locale }: { puzzle: Rebus; page: RebusPage; locale: string }) {
  const ui = rebusEditorCopy(locale);
  const key = teacherRebusKey(puzzle, page);
  return <section className="teacher-rebus">
    <h3><KeyRound size={18} aria-hidden />{printRebusCopy(locale).key}</h3>
    <div>{ui[page.kind]} <strong><bdi>{key.solution}</bdi></strong></div>
    <ul>
      {key.clues.map(clue => <li key={clue.label}>
        <div>{clue.label} → <bdi>{clue.symbol}</bdi></div>
        <small>{ui[clue.when]}</small>
      </li>)}
    </ul>
  </section>;
}
