import { orderedStopImages, type Guide } from "./guide";

export type PrintFormat = "book" | "workbook" | "poster";
type PrintOptions = { format: PrintFormat; includeText: boolean };

// Only shorten background information on a poster. The assignment must stay intact.
function excerpt(chars: string[]) {
  const start = chars.slice(0, 299).join("");
  const sentence = start.match(/^.{110,}[.!?](?=\s)/u);
  const space = start.lastIndexOf(" ");
  return sentence?.[0] ?? (space > 180 ? start.slice(0, space) : start) + "…";
}

// Explicit print fields only. Never forward answers, audio, coordinates or editor data.
export function tourBook(guide: Guide, selected: string,
  { format, includeText }: PrintOptions = { format: "book", includeText: true }) {
  const heading = guide.translations?.[selected];
  const language = heading ? selected : guide.language;
  let usesOriginal = false;
  const excerpts: number[] = [];

  function field(source: string, translation?: string) {
    const translated = translation?.trim();
    if (translated) return { text: translated, language };
    if (language !== guide.language && source.trim()) usesOriginal = true;
    return { text: source.trim(), language: guide.language };
  }

  const title = field(guide.title, heading?.title);
  const introduction = format === "poster" ? field("") : field(guide.description, heading?.description);
  const stops = guide.stops.map((stop, index) => {
    const variant = stop.translations?.[language];
    const images = orderedStopImages(stop, variant?.imageAlt.trim() || stop.imageAlt);
    const body = includeText || format === "book" ? field(stop.text, variant?.text) : field("");
    if (format === "poster") {
      const chars = Array.from(body.text.replace(/\s+/g, " "));
      if (chars.length > 300) excerpts.push(index + 1);
      body.text = chars.length > 300 ? excerpt(chars) : chars.join("");
    }
    const visible = format === "book" ? images : images.slice(0, 1);
    return {
      id: stop.id,
      title: field(stop.title, variant?.title),
      body,
      ...(format !== "book" && { task: field(stop.clue, variant?.clue) }),
      // Keep the last pair together instead of leaving one photo on its own.
      rows: visible.length > 3 ? [visible.slice(0, -2), visible.slice(-2)] : visible.length ? [visible] : [],
    };
  });

  return { title, introduction, stops, language, usesOriginal, excerpts };
}

export type PrintableTour = ReturnType<typeof tourBook>;
