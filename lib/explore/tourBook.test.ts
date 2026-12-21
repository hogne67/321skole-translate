import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide, emptyStop } from "./guide";
import { updatePostTranslation } from "./localization";
import { qrCardSheets, tourBook } from "./tourBook";

test("the same selection keeps route order and numbering on every handout but leaves the book intact", () => {
  const guide = emptyGuide("nb");
  guide.stops = Array.from({ length: 10 }, (_, i) => ({
    ...emptyStop("s" + (i + 1)), title: "Sted " + (i + 1), text: "Lang tekst. ".repeat(30),
    clue: "Hva ser du?", answer: "Privat fasit",
  }));
  const selectedStopIds = new Set(["s7", "s3", "removed"]);
  const selection = { selectedStopIds, includeText: true };
  for (const format of ["workbook", "poster", "cards", "teacher"] as const) {
    const sheet = tourBook(guide, "nb", { format, ...selection });
    assert.deepEqual(sheet.stops.map(s => s.number), [3, 7]);
    assert.deepEqual(sheet.excerpts, format === "poster" ? [3, 7] : []);
    assert.doesNotMatch(JSON.stringify(sheet), /Privat fasit|Sted 8/);
    if (format === "cards") {
      for (const size of [4, 8] as const) {
        assert.deepEqual(qrCardSheets(sheet.stops, size).flat().map(s => [s.number, s.id]), [[3, "s3"], [7, "s7"]]);
      }
    } else {
      assert.deepEqual(sheet.stops.map(s => s.tasks?.[0].label), ["3A", "7A"]);
    }
    const empty = tourBook(guide, "nb", { format, includeText: true, selectedStopIds: new Set() });
    assert.equal(empty.stops.length, 0);
    assert.deepEqual(empty.excerpts, []);
  }
  assert.equal(tourBook(guide, "nb", { format: "book", ...selection }).stops.length, 10);
});

test("QR cards fit 4 or 8 stops per page and keep numbering on partial and full final sheets", () => {
  for (const count of [1, 4, 8, 10, 16, 20]) {
    const guide = emptyGuide("nb");
    guide.stops = Array.from({ length: count }, (_, index) => ({
      ...emptyStop("s" + (count - index)), title: "Ved sjøen " + index,
    }));
    const cards = tourBook(guide, "nb", { format: "cards", includeText: false });
    for (const n of [4, 8] as const) {
      const pages = qrCardSheets(cards.stops, n);
      assert.equal(pages.length, Math.ceil(count / n));
      assert.ok(pages.every((page, i) => page.length === Math.min(n, count - i * n)));
      assert.deepEqual(pages.flat(), guide.stops.map((stop, i) => ({
        id: stop.id, number: i + 1, title: { text: stop.title, language: "nb" },
      })));
    }
  }
});

test("QR cards use only titles in the chosen language, falling back per stop", () => {
  const guide = emptyGuide("nb");
  guide.title = "Private route title";
  guide.description = "Hidden introduction";
  guide.translations = { en: { title: "", description: "" } };
  guide.stops = [{ ...emptyStop("a"), title: "Torget", text: "Hidden text", image: "photo",
    audio: "sound", point: { lat: 62, lng: 7 }, clue: "Question", answer: "Solution" }];
  const translated = updatePostTranslation(guide, "a", "en", { title: "The square" });
  const options = { format: "cards", includeText: true, includeTasks: true } as const;
  const book = tourBook(translated, "en", options);
  assert.equal(book.usesOriginal, false);
  assert.doesNotMatch(JSON.stringify(book), /Private|Hidden|photo|sound|Question|Solution|lat"|lng"/);
  translated.stops.push({ ...emptyStop("b"), title: "Havna" });
  const mixed = tourBook(translated, "en", options);
  assert.equal(mixed.usesOriginal, true);
  assert.equal(tourBook(translated, "en", { ...options, selectedStopIds: new Set(["a"]) }).usesOriginal, false);
  assert.deepEqual(mixed.stops.map(stop => stop.title), [
    { text: "The square", language: "en" }, { text: "Havna", language: "nb" },
  ]);
});

test("only book format uses the dedicated cover photo, even without stop images", () => {
  const guide = emptyGuide("nb");
  guide.coverImage = "route-cover";
  assert.deepEqual(tourBook(guide, "nb").coverPhoto, { source: "route-cover", alt: "" });
  guide.stops[0].image = "stop-image";
  assert.equal(tourBook(guide, "nb").coverPhoto?.source, "route-cover");
  for (const format of ["cards", "teacher", "workbook", "poster", "collection"] as const) {
    const sheet = tourBook(guide, "nb", { format, includeText: true });
    assert.doesNotMatch(JSON.stringify(sheet), /route-cover/);
  }
});

test("a missing cover uses the first visible photo in route and gallery order", () => {
  const guide = emptyGuide("nb");
  assert.equal(tourBook(guide, "nb").coverPhoto, undefined);
  guide.stops.push({ ...emptyStop("a"), image: "primary", imageAlt: "Havna", imagePosition: 1,
    gallery: [{ id: "photo", source: "moved", alt: "Brygga" }] }, { ...emptyStop("b"), image: "later" });
  assert.equal(tourBook(guide, "nb").coverPhoto?.source, "moved");
  guide.stops[1].imagePosition = 0;
  const translated = updatePostTranslation(guide, "a", "en", { imageAlt: "Harbour" });
  assert.equal(tourBook(translated, "en").coverPhoto?.source, "primary");
  assert.equal(tourBook(translated, "en").coverPhoto?.alt, "Harbour");
});

test("book follows route order, includes the introduction and excludes player and quiz data", () => {
  const guide = emptyGuide("nb");
  guide.title = "Byvandring";
  guide.description = "Før vi går.\nSe opp!";
  guide.stops = [
    { ...emptyStop("b"), title: "Brygga", text: "Lytt.", audio: "sound", clue: "hidden", answer: "secret",
      point: { lat: 63, lng: 6 }, radiusMeters: 37 },
    emptyStop("a"),
  ];
  const book = tourBook(guide, "nb");
  assert.equal(book.title.text, guide.title);
  assert.equal(book.introduction.text, guide.description);
  assert.deepEqual(book.stops.map(s => s.id), ["b", "a"]);
  assert.deepEqual(Object.keys(book.stops[0]).sort(), ["body", "id", "number", "rows", "title"]);
  assert.equal(book.usesOriginal, false);
});

test("from zero to five images in display order, including a moved primary image", () => {
  const guide = emptyGuide("nb");
  const stop = guide.stops[0];
  for (const [count, lengths] of [[], [1], [2], [3], [2, 2], [3, 2]].entries()) {
    stop.image = count ? "original" : "";
    stop.imagePosition = Math.max(count - 1, 0);
    stop.gallery = Array.from({ length: count - 1 }, (_, i) => ({ source: String(i), id: String(i), alt: "" }));
    const { rows } = tourBook(guide, "nb").stops[0];
    assert.deepEqual(rows.map(row => row.length), lengths);
    if (count) assert.equal(rows.flat().at(-1)?.source, "original");
  }
});

test("translates the cover and each field independently, reporting missing text without mutating the tour", () => {
  const guide = emptyGuide("nb");
  guide.description = "Norsk innledning";
  guide.stops[0] = { ...emptyStop("x"), title: "Havna", image: "primary", text: "Original" };
  guide.translations = { en: { title: "Harbour", description: "English introduction" } };
  const draft = updatePostTranslation(guide, "x", "en", { title: "The quay", text: "  ", imageAlt: "Boat" });
  const book = tourBook(draft, "en");
  assert.deepEqual(book.introduction, { text: "English introduction", language: "en" });
  assert.equal(book.stops[0].title.text, "The quay");
  assert.equal(book.stops[0].rows[0][0].alt, "Boat");
  assert.deepEqual(book.stops[0].body, { text: "Original", language: "nb" });
  assert.equal(book.usesOriginal, true);
  assert.equal(tourBook(draft, "unknown").language, "nb");
  assert.equal(draft.stops[0].translations?.en.text, "  ");
  const complete = updatePostTranslation(draft, "x", "en", { text: "Edited" });
  assert.equal(tourBook(complete, "en").usesOriginal, false);
});

test("student sheets print only the task, in the right language and display order", () => {
  const guide = emptyGuide("nb");
  guide.title = "Tur";
  guide.description = "Innledning";
  guide.translations = { en: { title: "Trip", description: "Intro" } };
  guide.stops[0] = { ...emptyStop("x"), title: "Havna", image: "primary", imagePosition: 1,
    gallery: [{ id: "moved", source: "first", alt: "Sjø" }], text: "Manus", audio: "private",
    clue: "Hva ser du?", answer: "secret", point: { lat: 62, lng: 6 } };
  const draft = updatePostTranslation(guide, "x", "en", {
    title: "The harbour", clue: "What do you see?", answer: "key", audio: "recording",
  });
  const student = tourBook(draft, "en", { format: "workbook", includeText: false });
  assert.equal(student.introduction.text, "Intro");
  assert.equal(student.usesOriginal, false);
  assert.equal(student.stops[0].body.text, "");
  assert.equal(student.stops[0].tasks?.[0].text, "What do you see?");
  assert.equal(student.stops[0].tasks?.[0].language, "en");
  assert.deepEqual(student.stops[0].rows.flat().map(x => x.source), ["first"]);
  for (const format of ["workbook", "poster"] as const) {
    const printed = tourBook(draft, "en", { format, includeText: true });
    assert.equal(printed.usesOriginal, true);
    assert.equal(printed.stops[0].body.text, "Manus");
    assert.doesNotMatch(JSON.stringify(printed), /secret|answer|private|point|audio|recording|key/);
    const fallback = tourBook(guide, "en", { format, includeText: false });
    assert.equal(fallback.stops[0].tasks?.[0].text, "Hva ser du?");
    assert.equal(fallback.stops[0].tasks?.[0].language, "nb");
    assert.equal(fallback.usesOriginal, true);
  }
});

test("each stop keeps its number even without a task, and only poster scripts are shortened", () => {
  const guide = emptyGuide("nb");
  const script = "Her er historien. ".repeat(150);
  const task = "Hva ser du? ".repeat(50).trim();
  guide.stops = [emptyStop("a"), { ...emptyStop("b"), text: script, clue: task, answer: "fasit" }];
  const poster = tourBook(guide, "nb", { format: "poster", includeText: true });
  assert.deepEqual(poster.excerpts, [2]);
  assert.deepEqual(poster.stops.map(s => s.id), ["a", "b"]);
  assert.deepEqual(poster.stops[0].tasks, []);
  assert.ok(poster.stops[1].body.text.length <= 300);
  assert.ok(poster.stops[1].body.text.endsWith("."));
  assert.equal(poster.stops[1].tasks?.[0].text, task);
  assert.deepEqual(tourBook(guide, "nb", { format: "poster", includeText: false }).excerpts, []);
  assert.equal(tourBook(guide, "nb", { format: "workbook", includeText: true }).stops[1].body.text, script.trim());
  assert.equal(guide.stops[1].text, script);
});
