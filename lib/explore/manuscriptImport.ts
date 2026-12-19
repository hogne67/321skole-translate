import { emptyStop, MAX_GUIDE_FILE, MAX_STOPS, type Guide } from "./guide";
import { HEADING_FIELDS, POST_FIELDS } from "./localization";

export const MAX_SOURCE_TEXT = 160_000;
export const MAX_SOURCE_BYTES = 10 * 1024 * 1024;
export type ImportMode = "new" | "append";
export type ManuscriptPart = { title: string; text: string };
export type Manuscript = { title: string; introduction: string; stops: ManuscriptPart[] };

const numberedStop = /^(?:(?:post|stopp?|station|parada|ponto|estação)\s+(?:nr\.?\s*)?\d+\b[\s.:)–—-]*|\d{1,2}[.)]\s+)(.*)$/iu;
const markdownHeading = /^#{1,6}\s+(.+)$/;
const introductionHeading = /^(?:innledning|introduksjon|introduction|introdução):?$/iu;
const shortHeading = (line: string) => !!line && line.length <= 80 && line.split(/\s+/).length <= 10 && !/[.!?;,:…]$/.test(line);

export function divideManuscript(source: string): Manuscript {
  if (source.length > MAX_SOURCE_TEXT) throw new Error("tooLarge");
  const lines = source.replace(/\r\n?/g, "\n").trim().split("\n").map(line => line.trim());
  if (!lines[0]) throw new Error("empty");
  const numberedFirst = numberedStop.test(lines[0].replace(markdownHeading, "$1"));
  const firstIsStop = numberedFirst || /^#{2,6}\s/.test(lines[0]);
  const title = firstIsStop ? "" : lines.shift()!.replace(/^#\s+/, "");
  const marked = lines.some(line => numberedStop.test(line) || markdownHeading.test(line));
  const intro: string[] = [];
  const stops: ManuscriptPart[] = [];
  let body = intro;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const heading = markdownHeading.exec(line);
    const numbered = numberedStop.exec(heading?.[1] ?? line);
    if (!stops.length && !numbered && introductionHeading.test(heading?.[1] ?? line)) continue;
    const previous = lines[i - 1] || "";
    const next = lines[i + 1] || lines[i + 2] || "";
    const inferred = !marked && shortHeading(line) && !!next
      && (!previous || (/[.!?…]$/.test(previous) && !shortHeading(next)));
    if (numbered || heading || inferred) {
      if (stops.length >= 100) throw new Error("tooMany");
      if (stops.length) stops[stops.length - 1].text = body.join("\n").trim();
      stops.push({ title: numbered?.[1] || heading?.[1] || line, text: "" });
      body = [];
    } else body.push(line);
  }
  if (stops.length) {
    stops[stops.length - 1].text = body.join("\n").trim();
    return { title, introduction: intro.join("\n").trim(), stops };
  }
  return { title, introduction: "", stops: [{ title, text: intro.join("\n").trim() }] };
}

export function importIssue(mode: ImportMode, draft: Manuscript, capacity: number) {
  if (!draft.stops.length) return "none";
  if (draft.stops.length > capacity) return "capacity";
  if (mode === "new" && (!draft.title.trim() || draft.title.length > HEADING_FIELDS.title
    || draft.introduction.length > HEADING_FIELDS.description)) return "heading";
  if (draft.stops.some(s => !s.title.trim() || s.title.length > POST_FIELDS.title || s.text.length > POST_FIELDS.text)) return "fields";
  return null;
}

export function applyManuscript(guide: Guide, mode: ImportMode, draft: Manuscript): Guide {
  const existing = mode === "append" ? guide.stops : [];
  const issue = importIssue(mode, draft, MAX_STOPS - existing.length);
  if (issue) throw new Error(issue);
  const imported = draft.stops.map(s => ({
    ...emptyStop(crypto.randomUUID()), title: s.title.trim(), text: s.text.trim(),
  }));
  const next = { ...guide, stops: [...existing, ...imported] };
  if (mode === "new") {
    next.title = draft.title.trim();
    next.description = draft.introduction.trim();
  }
  if (new Blob([JSON.stringify(next)]).size > MAX_GUIDE_FILE) throw new Error("guideSize");
  return next;
}
