import assert from "node:assert/strict";
import test from "node:test";
import { decodeGuide, emptyGuide, emptyStop, encodeGuide, MAX_STOPS } from "./guide";
import { applyManuscript, divideManuscript, importIssue } from "./manuscriptImport";

test("keeps introduction, wording and order across explicit and formatted headings", () => {
  const draft = divideManuscript("# Ålesund\r\nEn tur i byen.\r\n\r\n## Post 1 – Kirka\r\nBygd i stein.\r\n\r\nAndre avsnitt.\r\nPost 2: Torget\r\nLytt.");
  assert.deepEqual(draft, { title: "Ålesund", introduction: "En tur i byen.", stops: [
    { title: "Kirka", text: "Bygd i stein.\n\nAndre avsnitt." }, { title: "Torget", text: "Lytt." }] });
  assert.equal(divideManuscript("# Post 1 – Første\nLytt.\n## Andre\nSe.").stops.length, 2);
  assert.equal(divideManuscript("Havnen\nSe på vannet.").stops[0].text, "Se på vannet.");
  const plain = divideManuscript("Bytur\nInnledning\nVi skal ut.\nAvisgutten\nLytt til byen.\nKirka\nSe på tårnet.");
  assert.equal(plain.introduction, "Vi skal ut.");
  assert.deepEqual(plain.stops.map(s => s.title), ["Avisgutten", "Kirka"]);
  assert.equal(divideManuscript("# Bytur\n## Innledning\nVi skal ut.\n## Torget\nLytt.").introduction, "Vi skal ut.");
  assert.throws(() => divideManuscript("  "));
});

test("starting a tour replaces the placeholder, appending preserves existing stops and media", () => {
  const guide = emptyGuide("nb");
  const draft = divideManuscript("Ålesund\nInnledning.\nPost 1 - Kirka\nTekst.");
  const created = applyManuscript(guide, "new", draft);
  assert.equal(created.stops.length, 1);
  assert.equal(created.description, "Innledning.");
  const marker = { lat: 62, lng: 6 };
  created.stops[0] = { ...created.stops[0], point: marker, audio: "recording", image: "photo", clue: "Min gåte" };
  const next = applyManuscript(created, "append", { ...draft, title: "Annen tittel", introduction: "Annen innledning" });
  assert.equal(next.title, "Ålesund");
  assert.equal(next.description, "Innledning.");
  assert.equal(next.stops[0], created.stops[0]);
  assert.equal(next.stops[1].point, null);
  assert.notEqual(next.stops[0].id, next.stops[1].id);
  assert.equal(created.stops.length, 1);
});

test("limits reject the selection atomically without truncation", () => {
  const draft = divideManuscript("Tur\nPost 1: Kirka\n" + "a".repeat(4001));
  assert.deepEqual(importIssue("new", draft, 20), { kind: "text", index: 0, excess: 1 });
  assert.equal(draft.stops[0].text.length, 4001);
  const guide = emptyGuide("nb");
  guide.stops = Array.from({ length: MAX_STOPS }, (_, i) => emptyStop("s-" + i));
  assert.throws(() => applyManuscript(guide, "append", draft), /capacity/);
  assert.equal(guide.stops.length, MAX_STOPS);
  assert.deepEqual(importIssue("append", { ...draft, stops: [] }, 2), { kind: "none" });
});

test("long introductions survive a ten-stop import and file roundtrip, with precise limits", () => {
  const stops = Array.from({ length: 10 }, (_, index) => ({ title: "Post " + (index + 1), text: "Lytt." }));
  const draft = { title: "Velkommen til Molde", introduction: "ø".repeat(4000), stops };
  const tour = applyManuscript(emptyGuide("nb"), "new", draft);
  assert.equal(tour.stops.length, 10);
  assert.equal(decodeGuide(encodeGuide(tour)).description, draft.introduction);
  const tooLong = { ...draft, introduction: draft.introduction + "123" };
  assert.deepEqual(importIssue("new", tooLong, 20), { kind: "intro", excess: 3 });
  assert.equal(importIssue("append", tooLong, 20), null);
  assert.deepEqual(importIssue("new", { ...draft, title: " " }, 20), { kind: "title", excess: 0 });
  assert.deepEqual(importIssue("new", { ...draft, title: "x".repeat(122) }, 20), { kind: "title", excess: 2 });
  draft.stops[8].title = "";
  assert.deepEqual(importIssue("new", draft, 20), { kind: "name", index: 8, excess: 0 });
});
