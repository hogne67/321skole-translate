import { posterGroups, type PrintableTour, type PrintedTask } from "@/lib/explore/tourBook";
import type { ResponseType } from "@/lib/explore/tasks";
import { outdoorCopy } from "./outdoorCopy";
import { exploreCopy } from "./copy";
import { taskCopy } from "./taskCopy";
import { posterQrCopy } from "./usePosterQr";
import { tourSharingCopy } from "./tourSharingCopy";

export type AnswerSpace = "auto" | "lines" | "drawing" | "both";
type Stop = PrintableTour["stops"][number];

export function PrintedStopHeading({ stop, locale, code }: { stop: Stop; locale: string; code?: string }) {
  return <div className="book-stop-heading">
    {code && <img className="book-stop-qr" src={code} loading="eager"
      alt={tourSharingCopy(locale).openStop + " " + stop.number} />}
    <h3><span>{stop.number}</span>
      <b lang={stop.title.language} dir="auto">{stop.title.text || exploreCopy(locale).stop}</b>
    </h3>
  </div>;
}

function AnswerArea({ space, language }: { space: ResponseType; language: string }) {
  if (space === "none") return null;
  if (space === "check") return <div className="sheet-check">{taskCopy(language).completed}</div>;
  if (space === "grid") return <div className="sheet-grid" aria-hidden />;
  return <div className="sheet-space" aria-hidden>
    {space !== "lines" && <div className="sheet-drawing" />}
    {space !== "drawing" && <div className="sheet-lines"><i /><i /><i /><i /></div>}
  </div>;
}

function StopPhoto({ stop }: { stop: Stop }) {
  const image = stop.rows[0]?.[0];
  if (!image) return null;
  return <img className="sheet-image" src={image.source} alt={image.alt} loading="eager" />;
}

export function PrintedQuestion({ task, space }: { task: PrintedTask; space?: AnswerSpace }) {
  const ui = taskCopy(task.language);
  const response = !space || space === "auto" || task.response === "check" || task.response === "none"
    ? task.response : space;
  return <div className="sheet-task" lang={task.language}>
    <strong>{task.label} · {ui.kinds[task.kind]}</strong>
    <p dir="auto">{task.text}</p>
    {task.options.length > 0 ? <ol className="sheet-choices">
      {task.options.map((option, i) => <li className="sheet-check" key={i}>
        <span>{String.fromCharCode(65 + i)}. <bdi>{option}</bdi></span>
      </li>)}
    </ol> : space && <AnswerArea space={response} language={task.language} />}
  </div>;
}

export default function TourSheets({ tour, poster, pictures, space, excluded, codes }: {
  tour: PrintableTour; poster: boolean; pictures: boolean; space: AnswerSpace; excluded: string[];
  codes?: ReadonlyMap<string, string>;
}) {
  const locale = tour.language.split("-")[0];
  const ui = outdoorCopy(locale);
  const copy = exploreCopy(locale);
  const title = <bdi lang={tour.title.language}>{tour.title.text || copy.untitled}</bdi>;

  return <>
    {!poster && <header className="sheet-intro" data-long={tour.introduction.text.length > 1000}>
      <div className="book-meta">{ui.workbook} · {tour.stops.length} {tour.stops.length === 1 ? ui.stop : ui.stops}</div>
      <h2>{title}</h2>
      {tour.introduction.text && <p lang={tour.introduction.language} dir="auto">{tour.introduction.text}</p>}
      <div className="sheet-person"><span>{ui.name}</span><span>{ui.date}</span></div>
    </header>}
    {tour.stops.map(stop => {
      const available = stop.tasks ?? [];
      const selection = poster ? available.filter(task => !excluded.includes(task.label)) : available;
      const tasks: PrintedTask[] = selection.length ? selection : available.length ? available : [{
        label: stop.number + "A", kind: "observe", language: locale,
        response: "both", text: ui.observation, options: [],
      }];
      const groups = poster ? posterGroups(tasks) : [tasks];
      const code = codes?.get(stop.id);
      const heading = <h2>
        <span>{stop.number}</span>
        <b lang={stop.title.language} dir="auto">{stop.title.text || copy.stop}</b>
      </h2>;
      return groups.map((group, page) => {
        const size = group.reduce((n, t) => n + t.text.length + t.options.join("").length, 0);
        const compact = group.length > 1 || group[0].options.length > 0 || size > 175 ||
          size + stop.body.text.length > 400 || stop.title.text.length > 32 || tour.title.text.length > 60;
        const long = group.length > 1 || stop.body.text.length > 1000 || stop.body.text.split("\n").length > 10;
        return <section key={stop.id + "-" + page} className={poster ? "sheet-poster" : "sheet-entry"}
          data-compact={poster && compact} data-long={!poster && long} data-dense={poster && size > 520}>
          {poster && <div className="sheet-route">{title}{groups.length > 1 && <span>{page + 1} / {groups.length}</span>}</div>}
          {!poster ? <PrintedStopHeading stop={stop} locale={locale} code={code} /> : code ? <div className="sheet-qr-heading">
            {heading}
            <figure>
              <img src={code} alt={stop.title.text || copy.stop} loading="eager" />
              <figcaption>{posterQrCopy(locale).caption}</figcaption>
            </figure>
          </div> : heading}
          {poster && pictures && <StopPhoto stop={stop} />}
          {stop.body.text && <p className="sheet-text" lang={stop.body.language} dir="auto">{stop.body.text}</p>}
          {group.map((task, i) => <div key={task.label} className="sheet-activity">
            {!poster && i === 0 && pictures && <StopPhoto stop={stop} />}
            <PrintedQuestion task={task} space={poster ? undefined : space} />
          </div>)}
        </section>;
      });
    })}
    {!poster && <section className="sheet-reflect">
      <h3>{ui.afterTour}</h3>
      <p>{ui.reflect}</p>
      <AnswerArea space="lines" language={locale} />
    </section>}
  </>;
}
