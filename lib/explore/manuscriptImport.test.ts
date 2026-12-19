import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide, emptyStop, MAX_STOPS } from "./guide";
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
  assert.equal(importIssue("new", draft, 20), "fields");
  assert.equal(draft.stops[0].text.length, 4001);
  const guide = emptyGuide("nb");
  guide.stops = Array.from({ length: MAX_STOPS }, (_, i) => emptyStop("s-" + i));
  assert.throws(() => applyManuscript(guide, "append", draft), /capacity/);
  assert.equal(guide.stops.length, MAX_STOPS);
  assert.equal(importIssue("append", { ...draft, stops: [] }, 2), "none");
});
