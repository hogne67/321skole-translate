import type { PrintableTour } from "@/lib/explore/tourBook";
import { outdoorCopy } from "./outdoorCopy";
import { exploreCopy } from "./copy";

export type AnswerSpace = "lines" | "drawing" | "both";
type Stop = PrintableTour["stops"][number];

function AnswerArea({ space }: { space: AnswerSpace }) {
  return <div className="sheet-space" aria-hidden>
    {space !== "lines" && <div className="sheet-drawing" />}
    {space !== "drawing" && <div className="sheet-lines"><i /><i /><i /><i /></div>}
  </div>;
}

function StopPhoto({ stop }: { stop: Stop }) {
  const image = stop.rows[0]?.[0];
  if (!image) return null;
  // The same first image, including its description, as in the guide.
  return <img className="sheet-image" src={image.source} alt={image.alt} loading="eager" />;
}

export default function TourSheets({ tour, poster, pictures, space }: {
  tour: PrintableTour; poster: boolean; pictures: boolean; space: AnswerSpace;
}) {
  const locale = tour.language.split("-")[0];
  const ui = outdoorCopy(locale);
  const copy = exploreCopy(locale);
  const title = <bdi lang={tour.title.language}>{tour.title.text || copy.untitled}</bdi>;

  return <>
    {!poster && <header className="sheet-intro">
      <div className="book-meta">{ui.workbook} · {tour.stops.length} {tour.stops.length === 1 ? ui.stop : ui.stops}</div>
      <h2>{title}</h2>
      {tour.introduction.text && <p lang={tour.introduction.language} dir="auto">{tour.introduction.text}</p>}
      <div className="sheet-person"><span>{ui.name}</span><span>{ui.date}</span></div>
    </header>}
    {tour.stops.map((stop, index) => {
      const task = stop.task?.text ? stop.task : { text: ui.observation, language: locale };
      // Leave room for the first photo even with long titles or wide glyphs.
      const compact = task.text.length > 175 || task.text.length + stop.body.text.length > 400
        || stop.title.text.length > 32 || tour.title.text.length > 60;
      const long = stop.body.text.length > 1000 || stop.body.text.split("\n").length > 10;
      const Heading = poster ? "h2" : "h3";
      return <section key={stop.id} className={poster ? "sheet-poster" : "sheet-entry"}
        data-compact={poster && compact} data-long={!poster && long}>
        {poster && <div className="sheet-route">{title}</div>}
        <Heading>
          <span>{index + 1}</span>
          <b lang={stop.title.language} dir="auto">{stop.title.text || copy.stop}</b>
        </Heading>
        {poster && pictures && <StopPhoto stop={stop} />}
        {stop.body.text && <p className="sheet-text" lang={stop.body.language} dir="auto">{stop.body.text}</p>}
        <div className="sheet-activity">
          {!poster && pictures && <StopPhoto stop={stop} />}
          <div className="sheet-task">
            <strong>{ui.task}</strong>
            <p lang={task.language} dir="auto">{task.text}</p>
          </div>
          {!poster && <AnswerArea space={space} />}
        </div>
      </section>;
    })}
    {!poster && <section className="sheet-reflect">
      <h3>{ui.afterTour}</h3>
      <p>{ui.reflect}</p>
      <AnswerArea space="lines" />
    </section>}
  </>;
}
