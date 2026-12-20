"use client";

import { useRef, useState } from "react";
import { useLocale } from "next-intl";
import { ArrowLeft, BookOpen, NotebookPen, FileText, Printer, QrCode, Route } from "lucide-react";
import type { Guide } from "@/lib/explore/guide";
import { guideLanguage } from "@/lib/explore/localization";
import { taskCopy } from "./taskCopy";
import TourSheets, { PrintedQuestion, type AnswerSpace } from "./TourSheets";
import { posterGroups, qrCardSheets, tourBook, type CardsPerSheet, type PrintableTour, type PrintFormat } from "@/lib/explore/tourBook";
import { exploreCopy } from "./copy";
import { outdoorCopy } from "./outdoorCopy";
import { tourSharingCopy } from "./tourSharingCopy";
import { usePosterQr, type PosterSharing } from "./usePosterQr";
import "./tourBook.css";

export default function TourBook({ guide, language, onLanguage, onBack, sharing }: {
  guide: Guide; language: string; onLanguage: (code: string) => void; onBack: () => void;
  sharing?: PosterSharing;
}) {
  const locale = useLocale();
  const ui = outdoorCopy(locale);
  const tasksUI = taskCopy(locale);
  const copy = exploreCopy(locale);
  const [format, setFormat] = useState<PrintFormat>(sharing?.initialPosterQr ? "poster" : "book");
  const [perSheet, setPerSheet] = useState<CardsPerSheet>(4);
  const [space, setSpace] = useState<AnswerSpace>("auto");
  const [includeTasks, setIncludeTasks] = useState(false);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [showText, setShowText] = useState({ workbook: false, poster: true });
  const cards = format === "cards";
  const includeText = format === "book" || (format !== "cards" && showText[format]);
  const book = tourBook(guide, language, { format, includeText, includeTasks });
  const pages = cards ? qrCardSheets(book.stops, perSheet) : [];
  const multi = book.stops.filter(stop => (stop.tasks?.length ?? 0) > 1);
  const split = format === "poster" && multi.some(stop =>
    posterGroups((stop.tasks ?? []).filter(task => !excluded.includes(task.label))).length > 1);
  const formats = [
    { key: "book", icon: BookOpen, hint: ui.bookHint },
    { key: "workbook", icon: NotebookPen, hint: ui.workbookHint },
    { key: "poster", icon: FileText, hint: ui.posterHint },
    { key: "cards", icon: QrCode, hint: ui.cardsHint },
  ] as const;
  const languages = [guide.language, ...Object.keys(guide.translations ?? {})];
  const paper = useRef<HTMLElement>(null);
  const [pictures, setPictures] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState(false);
  const hasImages = book.stops.some(stop => stop.rows.length > 0);
  const qr = usePosterQr(sharing, guide.stops, locale);
  const canPrint = !preparing && qr.canPrint && (!cards || !!qr.codes);

  function selectFormat(key: PrintFormat) {
    if (key === format) return;
    qr.toggle(key === "cards");
    setFormat(key);
    setError(false);
  }

  async function printBook() {
    const sheet = paper.current;
    if (!sheet || !canPrint) return;
    setPreparing(true);
    setError(false);
    try {
      await Promise.all([document.fonts.ready, ...Array.from(sheet.querySelectorAll("img"), img => img.decode())]);
      if (await qr.verify() && sheet.isConnected) window.print();
    } catch {
      setError(true);
    } finally {
      setPreparing(false);
    }
  }

  return <main className="tour-book">
    <header className="book-controls">
      <button type="button" className="book-back" onClick={onBack}><ArrowLeft size={17} aria-hidden />{ui.backToTour}</button>
      <div className="print-header">
        <h1>{ui.print}</h1>
        <button type="button" className="book-print" disabled={!canPrint} onClick={printBook}>
          <Printer size={17} aria-hidden />{preparing ? ui.preparing : ui.printBook}
        </button>
      </div>
      <div className="print-formats" role="group" aria-label={ui.print}>
        {formats.map(({ key, icon: Icon }) => key === "cards" && !sharing ? null : <button type="button" key={key}
          aria-pressed={format === key} disabled={preparing}
          onClick={() => selectFormat(key)}>
          <Icon size={19} aria-hidden />{ui[key]}
        </button>)}
      </div>
      <p className="print-hint">{formats.find(item => item.key === format)?.hint}</p>
      <div className="book-options">
        {cards && <div className="card-count" role="group" aria-label={ui.perSheet}>
          <span>{ui.perSheet}</span>
          <div>
            {([4, 8] as const).map(n => <button key={n} type="button" disabled={preparing}
              aria-pressed={n === perSheet} onClick={() => setPerSheet(n)}>{n}</button>)}
          </div>
          <output>{pages.length} {pages.length === 1 ? ui.sheet : ui.sheets}</output>
        </div>}
        {languages.length > 1 && <label>{copy.language}
          <select value={book.language} onChange={e => { setExcluded([]); onLanguage(e.target.value); }} disabled={preparing}>
            {languages.map(code => <option key={code} value={code}>{guideLanguage(code)?.label ?? code}</option>)}
          </select>
        </label>}
        {hasImages && <label>
          <input type="checkbox" checked={pictures} disabled={preparing}
            onChange={e => { setPictures(e.target.checked); setError(false); }} />
          {ui.withPictures}
        </label>}
        {format === "book" && <label>
          <input type="checkbox" checked={includeTasks} disabled={preparing} onChange={e => setIncludeTasks(e.target.checked)} />
          {tasksUI.printTasks}
        </label>}
        {(format === "poster" || format === "workbook") && <label>
          <input type="checkbox" checked={includeText} disabled={preparing}
            onChange={event => setShowText({ ...showText, [format]: event.target.checked })} />
          {ui.withText}
        </label>}
        {format === "poster" && sharing && <label>
          <input type="checkbox" checked={qr.enabled} disabled={preparing}
            onChange={event => { setError(false); qr.toggle(event.target.checked); }} />
          {qr.labels.label}
        </label>}
        {format === "workbook" && <label>{ui.space}
          <select value={space} disabled={preparing} onChange={event => setSpace(event.target.value as AnswerSpace)}>
            <option value="auto">{tasksUI.auto}</option>
            <option value="lines">{ui.lines}</option>
            <option value="drawing">{ui.drawing}</option>
            <option value="both">{ui.both}</option>
          </select>
        </label>}
      </div>
      {(cards || format === "poster") && sharing && qr.enabled && <div className="sheet-qr-notice" role="status">
        <span>{qr.message}</span>
        {qr.manage && <button type="button" onClick={sharing.open}>{tourSharingCopy(locale).tab}</button>}
        {qr.retry && <button type="button" onClick={() => qr.toggle(true)}>{ui.retry}</button>}
      </div>}
      {format === "poster" && multi.length > 0 && <details className="sheet-picker">
        <summary>{tasksUI.pick}</summary>
        {multi.map(stop => {
          const tasks = stop.tasks ?? [];
          const remaining = tasks.filter(task => !excluded.includes(task.label)).length;
          return <fieldset key={stop.id} disabled={preparing}>
            <legend>{stop.title.text || copy.stop}</legend>
            {tasks.map(task => {
              const checked = !excluded.includes(task.label);
              return <label key={task.label}>
                <input type="checkbox" checked={checked} disabled={checked && remaining === 1}
                  onChange={() => setExcluded(current => checked ? [...current, task.label] : current.filter(id => id !== task.label))} />
                <span>{task.label} · <bdi>{task.text}</bdi></span>
              </label>;
            })}
          </fieldset>;
        })}
      </details>}
      {split && <p role="status">{tasksUI.split}</p>}
      {book.incompleteTasks && <p role="alert">{tasksUI.skipped}</p>}
      {(format === "poster" || format === "workbook") && book.stops.some(stop => !stop.tasks?.length) && <p role="status">{ui.missingTask}</p>}
      {book.excerpts.length > 0 && <p role="status">{ui.excerpt.replace("{numbers}", book.excerpts.join(", "))}</p>}
      {book.usesOriginal && <p role="status">{ui.partial}</p>}
      {error && <p role="alert">{cards ? ui.cardError : ui.imageError}</p>}
    </header>
    <article ref={paper} className="book-paper" data-format={format} lang={book.language}>
      {cards ? qr.codes && <QrCardPages pages={pages} perSheet={perSheet} codes={qr.codes} />
        : format !== "book"
        ? <TourSheets tour={book} poster={format === "poster"} pictures={pictures} space={space} excluded={excluded}
            codes={qr.codes} />
        : <BookPages book={book} level={guide.level} pictures={pictures} />}
    </article>
  </main>;
}

function QrCardPages({ pages, perSheet, codes }: {
  pages: ReturnType<typeof qrCardSheets>; perSheet: CardsPerSheet; codes: ReadonlyMap<string, string>;
}) {
  return pages.map(page => <section className="qr-card-page" key={page[0].id} data-count={perSheet}>
    {page.map(({ number, title, id }) => (
      <div className="qr-card" key={id}>
        <div className="qr-card-content">
          <h2 lang={title.language} data-length={title.text.length > 72 ? "long" : title.text.length > 32 ? "medium" : "short"}>
            <span>{number}</span>
            <bdi>{title.text}</bdi>
          </h2>
          <img loading="eager" src={codes.get(id)} alt={title.text} />
        </div>
      </div>
    ))}
  </section>);
}

function BookPages({ book, level, pictures }: { book: PrintableTour; level: string; pictures: boolean }) {
  const labels = outdoorCopy(book.language.split("-")[0]);
  const copy = exploreCopy(book.language.split("-")[0]);
  return <>
    <header className="book-intro" data-long={book.introduction.text.length > 1000}>
      <div className="book-meta">
        <Route size={19} aria-hidden />
        {book.stops.length} {book.stops.length === 1 ? labels.stop : labels.stops}
        <span aria-hidden>·</span> {level}
      </div>
      <h2 lang={book.title.language} dir="auto">{book.title.text || copy.untitled}</h2>
      {book.introduction.text && <p lang={book.introduction.language} dir="auto">{book.introduction.text}</p>}
    </header>
    {book.stops.map(({ id, title, body, rows, tasks }, index) => {
      const single = rows[0]?.length === 1;
      const gallery = pictures && rows.length > 0 && (
        <div className={single && body.text ? "book-single" : "book-photos"} data-rows={rows.length}>
          {rows.map(row => <div className="book-row" key={row[0].id} data-count={row.length}>
            {row.map(image => (
              // Embedded tour photos must all load before the print dialog opens.
              <img key={image.id} src={image.source} alt={image.alt} loading="eager" />
            ))}
          </div>)}
        </div>
      );
      // Allow long scripts to start below the introduction and flow across pages.
      const long = body.text.length > 1000 || body.text.split("\n").length > 10;
      return <section key={id} className={long ? "book-stop book-flow" : "book-stop"}>
        <h3><span>{index + 1}</span><b lang={title.language} dir="auto">{title.text || copy.stop}</b></h3>
        {single && gallery}
        {body.text && <p lang={body.language} dir="auto">{body.text}</p>}
        {!single && gallery}
        {tasks?.map(task => <PrintedQuestion key={task.label} task={task} />)}
      </section>;
    })}
  </>;
}
