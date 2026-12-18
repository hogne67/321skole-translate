import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide, emptyStop } from "./guide";
import { updatePostTranslation } from "./localization";
import { tourBook } from "./tourBook";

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
  assert.deepEqual(Object.keys(book.stops[0]).sort(), ["body", "id", "rows", "title"]);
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
