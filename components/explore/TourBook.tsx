"use client";

import { useRef, useState } from "react";
import { useLocale } from "next-intl";
import { ArrowLeft, BookOpen, NotebookPen, FileText, Printer, Route } from "lucide-react";
import type { Guide } from "@/lib/explore/guide";
import { guideLanguage } from "@/lib/explore/localization";
import TourSheets, { type AnswerSpace } from "./TourSheets";
import { tourBook, type PrintableTour, type PrintFormat } from "@/lib/explore/tourBook";
import { exploreCopy } from "./copy";
import { outdoorCopy } from "./outdoorCopy";
import "./tourBook.css";

export default function TourBook({ guide, language, onLanguage, onBack }: {
  guide: Guide; language: string; onLanguage: (code: string) => void; onBack: () => void;
}) {
  const locale = useLocale();
  const ui = outdoorCopy(locale);
  const copy = exploreCopy(locale);
  const [format, setFormat] = useState<PrintFormat>("book");
  const [space, setSpace] = useState<AnswerSpace>("both");
  const [showText, setShowText] = useState({ workbook: false, poster: true });
  const includeText = format === "book" || showText[format];
  const book = tourBook(guide, language, { format, includeText });
  const formats = [
    { key: "book", icon: BookOpen, hint: ui.bookHint },
    { key: "workbook", icon: NotebookPen, hint: ui.workbookHint },
    { key: "poster", icon: FileText, hint: ui.posterHint },
  ] as const;
  const languages = [guide.language, ...Object.keys(guide.translations ?? {})];
  const paper = useRef<HTMLElement>(null);
  const [pictures, setPictures] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState(false);
  const hasImages = book.stops.some(stop => stop.rows.length > 0);

  async function printBook() {
    const sheet = paper.current;
    if (!sheet || preparing) return;
    setPreparing(true);
    setError(false);
    try {
      await Promise.all([document.fonts.ready, ...Array.from(sheet.querySelectorAll("img"), img => img.decode())]);
      if (sheet.isConnected) window.print();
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
        <button type="button" className="book-print" disabled={preparing} onClick={printBook}>
          <Printer size={17} aria-hidden />{preparing ? ui.preparing : ui.printBook}
        </button>
      </div>
      <div className="print-formats" role="group" aria-label={ui.print}>
        {formats.map(({ key, icon: Icon }) => <button type="button" key={key}
          aria-pressed={format === key} disabled={preparing}
          onClick={() => { setFormat(key); setError(false); }}>
          <Icon size={19} aria-hidden />{ui[key]}
        </button>)}
      </div>
      <p className="print-hint">{formats.find(item => item.key === format)?.hint}</p>
      <div className="book-options">
        {languages.length > 1 && <label>{copy.language}
          <select value={book.language} onChange={e => onLanguage(e.target.value)} disabled={preparing}>
            {languages.map(code => <option key={code} value={code}>{guideLanguage(code)?.label ?? code}</option>)}
          </select>
        </label>}
        {hasImages && <label>
          <input type="checkbox" checked={pictures} disabled={preparing}
            onChange={e => { setPictures(e.target.checked); setError(false); }} />
          {ui.withPictures}
        </label>}
        {format !== "book" && <label>
          <input type="checkbox" checked={includeText} disabled={preparing}
            onChange={event => setShowText({ ...showText, [format]: event.target.checked })} />
          {ui.withText}
        </label>}
        {format === "workbook" && <label>{ui.space}
          <select value={space} disabled={preparing} onChange={event => setSpace(event.target.value as AnswerSpace)}>
            <option value="lines">{ui.lines}</option>
            <option value="drawing">{ui.drawing}</option>
            <option value="both">{ui.both}</option>
          </select>
        </label>}
      </div>
      {format !== "book" && book.stops.some(stop => !stop.task?.text) && <p role="status">{ui.missingTask}</p>}
      {book.excerpts.length > 0 && <p role="status">{ui.excerpt.replace("{numbers}", book.excerpts.join(", "))}</p>}
      {book.usesOriginal && <p role="status">{ui.partial}</p>}
      {error && <p role="alert">{ui.imageError}</p>}
    </header>
    <article ref={paper} className="book-paper" data-format={format} lang={book.language}>
      {format !== "book"
        ? <TourSheets tour={book} poster={format === "poster"} pictures={pictures} space={space} />
        : <BookPages book={book} level={guide.level} pictures={pictures} />}
    </article>
  </main>;
}

function BookPages({ book, level, pictures }: { book: PrintableTour; level: string; pictures: boolean }) {
  const labels = outdoorCopy(book.language.split("-")[0]);
  const copy = exploreCopy(book.language.split("-")[0]);
  return <>
    <header className="book-intro">
      <div className="book-meta">
        <Route size={19} aria-hidden />
        {book.stops.length} {book.stops.length === 1 ? labels.stop : labels.stops}
        <span aria-hidden>·</span> {level}
      </div>
      <h2 lang={book.title.language} dir="auto">{book.title.text || copy.untitled}</h2>
      {book.introduction.text && <p lang={book.introduction.language} dir="auto">{book.introduction.text}</p>}
    </header>
    {book.stops.map(({ id, title, body, rows }, index) => {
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
      </section>;
    })}
  </>;
}
