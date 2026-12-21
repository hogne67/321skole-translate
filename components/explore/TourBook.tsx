"use client";

import { useRef, useState } from "react";
import { useLocale } from "next-intl";
import { ArrowLeft, BookOpen, ChevronDown, ClipboardCheck, KeyRound, Layers, NotebookPen, FileText, Printer, QrCode, Trophy } from "lucide-react";
import type { Guide } from "@/lib/explore/guide";
import type { TourTimingOptions } from "@/lib/explore/tourTimingOptions";
import { routeNarration, tourTiming } from "@/lib/explore/manuscriptTiming";
import { walkingMeters } from "@/lib/explore/walkingRoute";
import AudioTiming, { useAudioDurations } from "./AudioTiming";
import { durationText } from "./ManuscriptField";
import { manuscriptCopy } from "./manuscriptCopy";
import TeacherSheet from "./TeacherSheet";
import { BookCover, bookCoverCopy } from "./BookCover";
import { printRebus, type RebusPage } from "@/lib/explore/printRebus";
import { BookSolution, printRebusCopy, RebusAnswer, WorkbookRebus } from "./PrintRebus";
import { guideLanguage } from "@/lib/explore/localization";
import { taskCopy } from "./taskCopy";
import TourSheets, { PrintedQuestion, PrintedStopHeading, type AnswerSpace } from "./TourSheets";
import { isRebusSheet, posterGroups, qrCardSheets, tourBook, type CardsPerSheet, type PrintableTour, type PrintFormat } from "@/lib/explore/tourBook";
import { exploreCopy } from "./copy";
import { outdoorCopy } from "./outdoorCopy";
import { tourSharingCopy } from "./tourSharingCopy";
import { usePosterQr, type PosterSharing } from "./usePosterQr";
import "./tourBook.css";

type PrintChoice = PrintFormat | "bundle";
const bundleParts = ["cards", "collection", "solution"] as const;
const maxCollectionCopies = 100;

export default function TourBook({ guide, language, onLanguage, onBack, sharing, timing }: {
  guide: Guide; language: string; onLanguage: (code: string) => void; onBack: () => void;
  sharing?: PosterSharing;
  timing?: TourTimingOptions;
}) {
  const locale = useLocale();
  const ui = outdoorCopy(locale);
  const tasksUI = taskCopy(locale);
  const copy = exploreCopy(locale);
  const [format, setFormat] = useState<PrintChoice>(sharing?.initialPosterQr ? "poster" : "book");
  const [parts, setParts] = useState({ cards: true, collection: true, solution: true });
  const [collectionCount, setCollectionCount] = useState("1");
  const [perSheet, setPerSheet] = useState<CardsPerSheet>(4);
  const [space, setSpace] = useState<AnswerSpace>("auto");
  const [includeTasks, setIncludeTasks] = useState(false);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set(guide.stops.map(stop => stop.id)));
  const [notes, setNotes] = useState("");
  const [showText, setShowText] = useState({ workbook: false, poster: true });
  const [showRebus, setShowRebus] = useState({ workbook: true, teacher: true });
  const [bookAnswer, setBookAnswer] = useState(true);
  const [bookSolution, setBookSolution] = useState(false);
  const bundle = format === "bundle";
  const cards = format === "cards" || (bundle && parts.cards);
  const collection = format === "collection" || (bundle && parts.collection);
  const quantity = bundle && collection ? collectionCount : "1";
  const copies = /^\d+$/.test(quantity) ? Number(quantity) : 0;
  const validCopies = copies >= 1 && copies <= maxCollectionCopies;
  const emptyBundle = bundle && !bundleParts.some(part => parts[part]);
  // Only the cards follow the stop picker. Both puzzle sheets always need all the clues.
  const pageFormat = format === "bundle" ? (collection ? "collection" : "solution") : format;
  const standalone = isRebusSheet(pageFormat);
  const sheets = format === "workbook" || format === "poster";
  const includeText = format === "book" || (sheets && showText[format]);
  const book = tourBook(guide, language, { format: pageFormat, includeText, includeTasks, selectedStopIds: selected });
  const cardBook = bundle && cards
    ? tourBook(guide, language, { format: "cards", includeText: false, selectedStopIds: selected }) : book;
  const rebusFormat = format === "workbook" || format === "teacher" ? format : null;
  const rebus = standalone || rebusFormat || format === "book" ? printRebus(guide, book) : null;
  const rebusUI = printRebusCopy(locale);
  const rebusPage = rebus?.state === "ready" && (format === "book" || standalone || (rebusFormat && showRebus[rebusFormat]))
    ? rebus.page : undefined;
  const showSolution = format === "solution" || (bundle && parts.solution) || (format === "book" && bookSolution);
  const solution = showSolution && rebusPage && sharing ? guide.rebus : undefined;
  const multipleCopies = validCopies && copies > 1;
  const solutionLast = bundle && solution && (cards || collection);
  const pages = cards ? qrCardSheets(cardBook.stops, perSheet) : [];
  const multi = book.stops.filter(stop => (stop.tasks?.length ?? 0) > 1);
  const split = format === "poster" && multi.some(stop =>
    posterGroups((stop.tasks ?? []).filter(task => !excluded.includes(task.label))).length > 1);
  const formats = [
    { key: "book", icon: BookOpen, hint: ui.bookHint },
    { key: "workbook", icon: NotebookPen, hint: ui.workbookHint },
    { key: "poster", icon: FileText, hint: ui.posterHint },
    { key: "cards", icon: QrCode, hint: ui.cardsHint },
    { key: "collection", icon: KeyRound, hint: ui.collectionHint },
    { key: "solution", icon: Trophy, hint: ui.solutionHint },
    { key: "bundle", icon: Layers, hint: ui.bundleHint },
    { key: "teacher", icon: ClipboardCheck, hint: ui.teacherHint },
  ] as const;
  const languages = [guide.language, ...Object.keys(guide.translations ?? {})];
  const paper = useRef<HTMLElement>(null);
  const [tourPictures, setTourPictures] = useState(true);
  const [solutionPicture, setSolutionPicture] = useState(true);
  const pictures = standalone ? solutionPicture : tourPictures;
  const [showCover, setShowCover] = useState(true);
  const [coverQr, setCoverQr] = useState(true);
  const [stopQr, setStopQr] = useState({ book: false, workbook: false });
  const reading = format === "book" || format === "workbook";
  const [posterQr, setPosterQr] = useState(!!sharing?.initialPosterQr);
  const [producer, setProducer] = useState("");
  const cover = format === "book" && showCover;
  const coverUI = bookCoverCopy(locale);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState(false);
  const hasImages = (cover && !!book.coverPhoto) || !!solution?.image || book.stops.some(stop => stop.rows.length > 0);
  const qr = usePosterQr(sharing, guide.stops, locale, {
    cover: cover && coverQr,
    posts: cards || (format === "poster" && posterQr) || (reading && stopQr[format]),
    optional: reading,
  });
  const unavailable = qr.enabled && qr.withoutCode;
  const canPrint = book.stops.length > 0 && !preparing && qr.canPrint && (!cards || (!!qr.codes && pages.length > 0))
    && (!standalone || !!rebusPage) && (!showSolution || !!solution) && !emptyBundle && validCopies;

  function selectFormat(key: PrintChoice) {
    if (key === format) return;
    setBookSolution(false);
    setPosterQr(false);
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
        {formats.filter(({ key }) => {
          if (key === "collection") return !!guide.rebus;
          if (key === "solution" || key === "bundle") return !!guide.rebus && !!sharing;
          if (key === "cards" || key === "teacher") return !!sharing;
          return true;
        }).map(({ key, icon: Icon }) => <button type="button" key={key}
          aria-pressed={format === key} disabled={preparing}
          onClick={() => selectFormat(key)}>
          <Icon size={19} aria-hidden />{ui[key]}
        </button>)}
      </div>
      <p className="print-hint">{formats.find(item => item.key === format)?.hint}</p>
      {bundle && <div className="book-options bundle-parts" role="group" aria-label={ui.bundle}>
        {bundleParts.map(part => <label key={part}>
          <input type="checkbox" checked={parts[part]} disabled={preparing} onChange={event => {
            setParts({ ...parts, [part]: event.target.checked });
            setError(false);
          }} />
          {ui[part]}
        </label>)}
      </div>}
      {emptyBundle && <p role="status">{ui.bundleEmpty}</p>}
      {format !== "book" && (!standalone || cards) && <StopPicker guide={guide} language={book.language} disabled={preparing}
        cardsOnly={bundle}
        selected={selected} onChange={setSelected} />}
      <div className="book-options">
        {cards && <div className="card-count" role="group" aria-label={ui.perSheet}>
          <span>{ui.perSheet}</span>
          <div>
            {([4, 8] as const).map(n => <button key={n} type="button" disabled={preparing}
              aria-pressed={n === perSheet} onClick={() => setPerSheet(n)}>{n}</button>)}
          </div>
          <output>{bundle && ui.cards + " · "}{pages.length} {pages.length === 1 ? ui.sheet : ui.sheets}</output>
        </div>}
        {bundle && collection && <label className="collection-copies">
          {ui.bundleCopies}
          <input type="number" inputMode="numeric" min={1} max={maxCollectionCopies} step={1} required
            value={collectionCount} disabled={preparing} onChange={event => setCollectionCount(event.target.value)}
            aria-invalid={!validCopies} aria-describedby={!validCopies ? "collection-count-error" : undefined} />
        </label>}
        {languages.length > 1 && <label>{copy.language}
          <select value={book.language} onChange={e => { setExcluded([]); onLanguage(e.target.value); }} disabled={preparing}>
            {languages.map(code => <option key={code} value={code}>{guideLanguage(code)?.label ?? code}</option>)}
          </select>
        </label>}
        {format === "book" && <label>
          <input type="checkbox" checked={showCover} disabled={preparing} onChange={event => {
            setShowCover(event.target.checked);
            setError(false);
          }} />
          {coverUI.cover}
        </label>}
        {hasImages && <label>
          <input type="checkbox" checked={pictures} disabled={preparing}
            onChange={e => {
              if (standalone) setSolutionPicture(e.target.checked);
              else setTourPictures(e.target.checked);
              setError(false);
            }} />
          {bundle ? ui.bundlePicture : ui.withPictures}
        </label>}
        {format === "book" && <label>
          <input type="checkbox" checked={includeTasks} disabled={preparing} onChange={e => setIncludeTasks(e.target.checked)} />
          {tasksUI.printTasks}
        </label>}
        {format === "book" && rebusPage && <label>
          <input type="checkbox" checked={bookAnswer} disabled={preparing}
            onChange={event => setBookAnswer(event.target.checked)} />
          {rebusUI.field}
        </label>}
        {format === "book" && rebusPage && sharing && <label>
          <input type="checkbox" checked={bookSolution} disabled={preparing}
            onChange={event => { setBookSolution(event.target.checked); setError(false); }} />
          {rebusUI.solutionPage}
        </label>}
        {cover && sharing && <label>
          <input type="checkbox" checked={coverQr && !unavailable} disabled={preparing || unavailable}
            onChange={event => {
              setCoverQr(event.target.checked);
              setError(false);
            }} />
          {coverUI.qr}
        </label>}
        {reading && sharing && <label>
          <input type="checkbox" checked={stopQr[format] && !unavailable} disabled={preparing || unavailable}
            onChange={event => { setStopQr({ ...stopQr, [format]: event.target.checked }); setError(false); }} />
          {coverUI.stopQr}
        </label>}
        {format === "book" && <label className="book-producer">
          {coverUI.producer}
          <input type="text" maxLength={80} autoComplete="off" dir="auto" disabled={preparing}
            placeholder={coverUI.optional} value={producer} onChange={event => setProducer(event.target.value)} />
        </label>}
        {sheets && <label>
          <input type="checkbox" checked={includeText} disabled={preparing}
            onChange={event => setShowText({ ...showText, [format]: event.target.checked })} />
          {ui.withText}
        </label>}
        {rebusFormat && rebus?.state === "ready" && <label className="rebus-print-toggle">
          <input type="checkbox" checked={showRebus[rebusFormat]} disabled={preparing}
            onChange={event => setShowRebus({ ...showRebus, [rebusFormat]: event.target.checked })} />
          {rebusFormat === "workbook" ? rebusUI.sheet : rebusUI.key}
        </label>}
        {format === "poster" && sharing && <label>
          <input type="checkbox" checked={posterQr} disabled={preparing}
            onChange={event => { setError(false); setPosterQr(event.target.checked); }} />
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
      {format === "book" && solution && <p role="status">{rebusUI.separate}</p>}
      {!validCopies && <p id="collection-count-error" role="alert">
        {ui.bundleCopiesError.replace("{max}", String(maxCollectionCopies))}
      </p>}
      {(multipleCopies || solutionLast) && <p role="status" className="bundle-note">
        {solutionLast && ui.bundleLast} {multipleCopies ? ui.bundleCopiesHint : ui.bundleSingleSided}
      </p>}
      {rebus?.state === "incomplete" && <p role="status">{rebusUI.incomplete}</p>}
      {rebus?.state === "missing" && <div className="sheet-qr-notice rebus-print-missing" role="status">
        <span>{rebusUI.missing.replace("{numbers}", rebus.stops.map(stop => stop.number).join(", "))}</span>
        <button type="button" disabled={preparing} onClick={() => {
          setSelected(new Set([...selected, ...rebus.stops.map(stop => stop.id)]));
          if (rebusFormat) setShowRebus({ ...showRebus, [rebusFormat]: true });
        }}>{rebusUI.restore}</button>
      </div>}
      {format === "teacher" && <label className="print-teacher-notes">
        <span>{ui.teacherNotes}</span>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} disabled={preparing} dir="auto" />
        <small>{ui.printOnly}</small>
      </label>}
      {sharing && qr.enabled && <div className="sheet-qr-notice" role="status">
        <span>{format === "book" && (qr.coverCode || qr.codes) ? tourSharingCopy(locale).access : qr.message}</span>
        {bundle && (qr.manage || qr.retry) && <span>{ui.bundleNoQr}</span>}
        {qr.manage && <button type="button" onClick={sharing.open}>{tourSharingCopy(locale).tab}</button>}
        {qr.retry && <button type="button" onClick={qr.retry}>{ui.retry}</button>}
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
      {(!standalone || cards) && !cardBook.stops.length && <p role="status">{ui.noStops}</p>}
      {split && <p role="status">{tasksUI.split}</p>}
      {book.incompleteTasks && <p role="alert">{tasksUI.skipped}</p>}
      {sheets && book.stops.some(stop => !stop.tasks?.length) && <p role="status">{ui.missingTask}</p>}
      {book.excerpts.length > 0 && <p role="status">{ui.excerpt.replace("{numbers}", book.excerpts.join(", "))}</p>}
      {(((!bundle || collection || solution) && book.usesOriginal) || (cards && cardBook.usesOriginal)
        || (solution?.text.trim() && book.language !== guide.language)) && <p role="status">{ui.partial}</p>}
      {error && <p role="alert">{cards ? ui.cardError : ui.imageError}</p>}
    </header>
    <article ref={paper} className="book-paper" data-format={format} lang={book.language}>
      {cards && qr.codes && <QrCardPages pages={pages} perSheet={perSheet} codes={qr.codes} />}
      {format === "teacher" && sharing && book.stops.length > 0 && (
        <AudioTiming stops={guide.stops}>
          <TeacherPrint guide={guide} tour={book} notes={notes} selected={selected} options={timing} rebusPage={rebusPage} />
        </AudioTiming>
      )}
      {sheets && book.stops.length > 0 && <TourSheets tour={book} poster={format === "poster"} pictures={pictures}
        space={space} excluded={excluded} codes={qr.codes} />}
      {(collection || format === "workbook") && rebusPage && Array.from({ length: validCopies ? copies : 1 }, (_, index) =>
        <WorkbookRebus key={index} page={rebusPage} title={book.title} language={book.language} />)}
      {format === "book" && <BookPages book={book} level={guide.level} pictures={pictures} cover={cover}
        producer={producer.trim()} qr={qr.coverCode} codes={qr.codes} />}
      {format === "book" && bookAnswer && rebusPage && <RebusAnswer page={rebusPage} language={book.language} />}
      {solution && rebusPage && <BookSolution page={rebusPage} puzzle={solution} title={book.title}
        language={book.language} original={guide.language} pictures={pictures} />}
    </article>
  </main>;
}

function StopPicker({ guide, language, selected, onChange, disabled, cardsOnly }: {
  guide: Guide; language: string; selected: ReadonlySet<string>; onChange: (ids: Set<string>) => void; disabled: boolean; cardsOnly: boolean;
}) {
  const locale = useLocale();
  const ui = outdoorCopy(locale);
  const fallback = exploreCopy(locale).stop;
  const count = ui.stopCount.replace("{count}", String(selected.size)).replace("{total}", String(guide.stops.length));
  return <details className="print-stops">
    <summary>
      {cardsOnly ? ui.bundleStops : ui.selectStops}
      <span role="status">{count}</span>
      <ChevronDown size={18} aria-hidden />
    </summary>
    <div className="print-stops-actions">
      <button type="button" disabled={disabled || selected.size === guide.stops.length}
        onClick={() => onChange(new Set(guide.stops.map(stop => stop.id)))}>{ui.selectAll}</button>
      <button type="button" disabled={disabled || !selected.size} onClick={() => onChange(new Set())}>{ui.selectNone}</button>
    </div>
    <div className="print-stops-list">
      {guide.stops.map((stop, i) => {
        const translated = stop.translations?.[language]?.title.trim();
        const checked = selected.has(stop.id);
        return <label key={stop.id}>
          <input type="checkbox" checked={checked} disabled={disabled} onChange={event => {
            const next = new Set(selected);
            if (event.target.checked) next.add(stop.id);
            else next.delete(stop.id);
            onChange(next);
          }} />
          <span>{i + 1}</span>
          <bdi lang={translated ? language : guide.language}>{translated || stop.title.trim() || fallback}</bdi>
        </label>;
      })}
    </div>
    <p>{ui.orderHint}</p>
  </details>;
}

function TeacherPrint({ guide, tour, notes, selected, options, rebusPage }: {
  guide: Guide; tour: PrintableTour; notes: string; selected: ReadonlySet<string>; options?: TourTimingOptions;
  rebusPage?: RebusPage;
}) {
  const locale = useLocale();
  const ui = outdoorCopy(locale);
  const durations = useAudioDurations();
  const stops = guide.stops.filter(stop => selected.has(stop.id));
  const narration = routeNarration({ ...guide, stops }, tour.language, durations);
  // A subset has no known walking route. Breaks and task time belong to the whole tour.
  const trip = guide.walkingRoute?.length && stops.length === guide.stops.length
    ? tourTiming(walkingMeters(guide.walkingRoute), narration, options) : null;
  let timing: string | undefined;
  if (trip?.totalSeconds) {
    timing = ui.tourTime + " · " + durationText(trip.totalSeconds, locale);
  } else if (narration.seconds && !narration.pending && !narration.unresolved) {
    const prefix = narration.estimated ? manuscriptCopy(locale).approx + " " : "";
    timing = ui.readingTime + " · " + prefix + durationText(narration.seconds, locale);
  }
  return <TeacherSheet guide={guide} tour={tour} notes={notes.trim()} timing={timing} rebusPage={rebusPage} />;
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

function BookPages({ book, level, pictures, cover, producer, qr, codes }: {
  book: PrintableTour; level: string; pictures: boolean; cover: boolean; producer: string;
  qr?: string; codes?: ReadonlyMap<string, string>;
}) {
  const locale = book.language.split("-")[0];
  return <>
    <BookCover book={book} level={level} pictures={pictures} qr={qr} separate={cover} producer={producer} />
    {book.stops.map(stop => {
      const { id, body, rows, tasks } = stop;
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
        <PrintedStopHeading stop={stop} locale={locale} code={codes?.get(id)} />
        {single && gallery}
        {body.text && <p lang={body.language} dir="auto">{body.text}</p>}
        {!single && gallery}
        {tasks?.map(task => <PrintedQuestion key={task.label} task={task} />)}
      </section>;
    })}
  </>;
}
