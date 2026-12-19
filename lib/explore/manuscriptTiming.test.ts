import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide, emptyStop } from "./guide";
import { updatePostTranslation } from "./localization";
import { narrationSeconds, routeManuscriptStats, routeNarration } from "./manuscriptTiming";

test("estimates narration at 115 words per minute without a minimum for short stops", () => {
  assert.equal(narrationSeconds(0), 0);
  assert.equal(narrationSeconds(1), 1);
  assert.equal(narrationSeconds(115), 60);
  assert.equal(narrationSeconds(172), 90);
  assert.equal(narrationSeconds(1150), 600);
});

test("a ten-stop route counts its introduction once and rounds only the combined scripts", () => {
  const guide = emptyGuide("nb");
  guide.title = "Bytur i Molde";
  guide.description = "Se  mot\nfjorden.";
  guide.stops = Array.from({ length: 10 }, (_, i) => ({
    ...emptyStop(String(i)), title: "Sted " + i, text: "Lytt.", clue: "Hva hører du?",
  }));
  const stats = routeManuscriptStats(guide, "nb");
  assert.deepEqual(stats, { scripts: 10, scriptWords: 10, totalWords: 13 });
  assert.equal(narrationSeconds(stats.scriptWords), 5);
});

test("a partial translation excludes fallback scripts and recordings without text", () => {
  const guide = emptyGuide("nb");
  guide.description = "En lang innledning.";
  guide.stops = [{ ...emptyStop("a"), text: "En." }, { ...emptyStop("b"), text: "To." }, emptyStop("c")];
  assert.deepEqual(routeManuscriptStats(guide, "en"), { scripts: 0, scriptWords: 0, totalWords: 0 });
  const first = updatePostTranslation(guide, "a", "en", { text: "Look around." });
  const translated = updatePostTranslation(first, "c", "en", { text: "  \n", audio: "recording" });
  translated.translations!.en.description = "Welcome!";
  assert.deepEqual(routeManuscriptStats(translated, "en"), { scripts: 1, scriptWords: 2, totalWords: 3 });
  assert.deepEqual(routeManuscriptStats(translated, "nb"), { scripts: 2, scriptWords: 2, totalWords: 5 });
});

test("measured files replace estimates and count even without scripts", () => {
  const guide = emptyGuide("nb");
  const text = "lytt ".repeat(115);
  guide.description = text;
  guide.stops = [
    { ...emptyStop("one"), text, audio: "a", generatedAudio: true },
    { ...emptyStop("two"), audio: "b" },
    { ...emptyStop("three"), text },
    emptyStop("four"),
  ];
  const durations = new Map([["a", 2.4], ["b", 3.4]]);
  const mixed = routeNarration(guide, "nb", durations);
  assert.deepEqual(mixed, {
    recordedSeconds: 5.8, estimatedWords: 115, measured: 2, estimated: 1, pending: 0, unknown: 0, seconds: 65.8,
  });
  assert.equal(routeManuscriptStats(guide, "nb").scriptWords, 230);
  guide.stops[2].audio = "a";
  const measured = routeNarration(guide, "nb", durations);
  assert.equal(measured.measured, 3);
  assert.equal(measured.estimated, 0);
  assert.equal(Math.round(measured.seconds), 8);
});

test("duration follows the selected language and the current audio, including edits and removal", () => {
  const guide = emptyGuide("nb");
  guide.stops[0].audio = "source";
  const translated = updatePostTranslation(guide, "start", "en",
    { text: "listen ".repeat(115), audio: "en-track", generatedAudio: true });
  const durations = new Map([["source", 10], ["en-track", 37]]);
  assert.equal(routeNarration(translated, "nb", durations).seconds, 10);
  assert.equal(routeNarration(translated, "en", durations).seconds, 37);
  assert.equal(routeNarration(translated, "pt", durations).seconds, 0);
  const edited = updatePostTranslation(translated, "start", "en", { text: "listen ".repeat(230) });
  assert.equal(routeNarration(edited, "en", durations).seconds, 120);
  const replaced = updatePostTranslation(edited, "start", "en", { audio: "other" });
  assert.equal(routeNarration(replaced, "en", durations).pending, 1);
  durations.set("other", 12);
  assert.equal(routeNarration(replaced, "en", durations).seconds, 12);
});

test("failed audio measurements fall back to text and flag unknown durations", () => {
  const guide = emptyGuide("nb");
  guide.stops = [
    { ...emptyStop("a"), text: "Read ".repeat(115), audio: "broken" },
    { ...emptyStop("b"), audio: "private" },
    { ...emptyStop("c"), audio: "missing-metadata" },
  ];
  const durations = new Map([["broken", null], ["private", null], ["missing-metadata", Infinity]]);
  const stats = routeNarration(guide, "nb", durations);
  assert.equal(stats.unknown, 3);
  assert.equal(stats.estimated, 1);
  assert.equal(stats.measured, 0);
  assert.equal(stats.seconds, 60);
});
