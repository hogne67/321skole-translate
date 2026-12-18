import { orderedStopImages, type Guide } from "./guide";

// Only the reading material belongs on paper. Never forward the whole stop
// (audio, answers, position and private editor data) to the print view.
export function tourBook(guide: Guide, selected: string) {
  const heading = guide.translations?.[selected];
  const language = heading ? selected : guide.language;
  let usesOriginal = false;

  function field(source: string, translation?: string) {
    const translated = translation?.trim();
    if (translated) return { text: translated, language };
    if (language !== guide.language && source.trim()) usesOriginal = true;
    return { text: source.trim(), language: guide.language };
  }

  const title = field(guide.title, heading?.title);
  const introduction = field(guide.description, heading?.description);
  const stops = guide.stops.map(stop => {
    const variant = stop.translations?.[language];
    const images = orderedStopImages(stop, variant?.imageAlt.trim() || stop.imageAlt);
    return {
      id: stop.id,
      title: field(stop.title, variant?.title),
      body: field(stop.text, variant?.text),
      // Keep the last pair together instead of leaving one photo on its own.
      rows: images.length > 3 ? [images.slice(0, -2), images.slice(-2)] : images.length ? [images] : [],
    };
  });

  return { title, introduction, stops, language, usesOriginal };
}
