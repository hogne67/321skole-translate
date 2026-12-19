import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide, emptyStop } from "./guide";
import { updatePostTranslation } from "./localization";
import { narrationSeconds, routeManuscriptStats } from "./manuscriptTiming";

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
