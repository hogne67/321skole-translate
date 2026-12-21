import { completeTask, localizedTask, stopTasks, taskLabel, type ResponseType, type TaskType } from "./tasks";
import { orderedStopImages, type Guide } from "./guide";

export type PrintFormat = "book" | "workbook" | "poster" | "cards" | "collection" | "solution" | "teacher";

export function isRebusSheet(format: PrintFormat) {
  return format === "collection" || format === "solution";
}

export type CardsPerSheet = 4 | 8;
type PrintOptions = {
  format: PrintFormat; includeText: boolean; includeTasks?: boolean; selectedStopIds?: ReadonlySet<string>;
};
export type PrintedTask = {
  label: string; language: string; text: string; options: string[]; kind: TaskType; response: ResponseType;
};

// Never split a prompt from its alternatives. Preserve the original label on every sheet.
export function posterGroups(tasks: PrintedTask[]) {
  const groups: PrintedTask[][] = [[]];
  let size = 0;
  for (const task of tasks) {
    const cost = task.text.length + task.options.reduce((sum, option) => sum + option.length + 36, 0);
    const current = groups[groups.length - 1];
    if (current.length && (current.length >= 3 || size + cost > 400)) {
      groups.push([]);
      size = 0;
    }
    groups[groups.length - 1].push(task);
    size += cost;
  }
  return groups;
}

// Only shorten background information on a poster. The assignment must stay intact.
function excerpt(chars: string[]) {
  const start = chars.slice(0, 299).join("");
  const sentence = start.match(/^.{110,}[.!?](?=\s)/u);
  const space = start.lastIndexOf(" ");
  return sentence?.[0] ?? (space > 180 ? start.slice(0, space) : start) + "…";
}

// Explicit print fields only. Never forward answers, audio, coordinates or editor data.
export function tourBook(guide: Guide, selected: string,
  { format, includeText, includeTasks = false, selectedStopIds }: PrintOptions = { format: "book", includeText: true }) {
  const heading = guide.translations?.[selected];
  const language = heading ? selected : guide.language;
  let usesOriginal = false;
  let incompleteTasks = false;
  const excerpts: number[] = [];

  function field(source: string, translation?: string) {
    const translated = translation?.trim();
    if (translated) return { text: translated, language };
    if (language !== guide.language && source.trim()) usesOriginal = true;
    return { text: source.trim(), language: guide.language };
  }

  const title = format === "cards" ? field("") : field(guide.title, heading?.title);
  const introduction = format === "book" || format === "workbook" ? field(guide.description, heading?.description) : field("");
  // Number before filtering. Print labels, QR destinations and the live guide must agree.
  const selection = guide.stops.map((stop, index) => ({ stop, number: index + 1 }))
    .filter(({ stop }) => {
      // Standalone sheets need every clue even when reprinting a subset of QR cards.
      if (isRebusSheet(format)) return guide.rebus?.clues.some(clue => clue.stopId === stop.id);
      return format === "book" || !selectedStopIds || selectedStopIds.has(stop.id);
    });
  const stops = selection.map(({ stop, number }) => {
    const variant = stop.translations?.[language];
    if (format === "cards" || isRebusSheet(format)) {
      // The solution only needs stop IDs and numbers to validate the puzzle.
      const stopTitle = format === "solution" ? field("") : field(stop.title, variant?.title);
      return { id: stop.id, number, title: stopTitle, body: field(""), rows: [], tasks: [] };
    }
    const images = format === "teacher" ? [] : orderedStopImages(stop, variant?.imageAlt.trim() || stop.imageAlt);
    const body = format === "book" || (includeText && format !== "teacher") ? field(stop.text, variant?.text) : field("");
    if (format === "poster") {
      const chars = Array.from(body.text.replace(/\s+/g, " "));
      if (chars.length > 300) excerpts.push(number);
      body.text = chars.length > 300 ? excerpt(chars) : chars.join("");
    }
    const tasks: PrintedTask[] = [];
    if (format !== "book" || includeTasks) {
      stopTasks(stop).forEach((source, taskIndex) => {
        const content = localizedTask(source, language, guide.language);
        if (!completeTask(content)) {
          incompleteTasks = true;
          return;
        }
        if (content.language !== language) usesOriginal = true;
        tasks.push({ label: taskLabel(number, taskIndex), kind: source.kind, response: source.response,
          text: content.prompt, language: content.language, options: content.options });
      });
    }
    const visible = format === "book" ? images : images.slice(0, 1);
    return {
      id: stop.id, number,
      title: field(stop.title, variant?.title),
      body,
      ...((format !== "book" || includeTasks) && { tasks }),
      // Keep the last pair together instead of leaving one photo on its own.
      rows: visible.length > 3 ? [visible.slice(0, -2), visible.slice(-2)] : visible.length ? [visible] : [],
    };
  });

  const coverPhoto = format === "book"
    ? guide.coverImage ? { source: guide.coverImage, alt: "" } : stops.find(stop => stop.rows.length)?.rows[0][0]
    : undefined;
  return { format, title, introduction, coverPhoto, stops, language, usesOriginal, excerpts, incompleteTasks };
}

export type PrintableTour = ReturnType<typeof tourBook>;

// A stop always occupies exactly one slot, even if its tasks fill several posters.
export function qrCardSheets(stops: PrintableTour["stops"], perSheet: CardsPerSheet) {
  const cards = stops.map(({ id, title, number }) => ({ id, title, number }));
  return Array.from({ length: Math.ceil(cards.length / perSheet) }, (_, page) =>
    cards.slice(page * perSheet, (page + 1) * perSheet));
}
