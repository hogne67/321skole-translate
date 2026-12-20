import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide, emptyStop } from "./guide";
import { updatePostTranslation } from "./localization";
import { narrationSeconds, routeManuscriptStats, routeNarration, tourTiming } from "./manuscriptTiming";
import { DEFAULT_TOUR_TIMING, isTourTimingOptions } from "./tourTimingOptions";
import { walkingMeters, walkingDistanceText } from "./walkingRoute";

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
    recordedSeconds: 5.8, estimatedWords: 115, measured: 2, estimated: 1, pending: 0, unknown: 0, unresolved: 0,
    fallbackCount: 0, seconds: 65.8,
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
  assert.equal(routeNarration(translated, "pt", durations).seconds, 10);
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
  assert.equal(stats.unresolved, 2);
  assert.equal(stats.estimated, 1);
  assert.equal(stats.measured, 0);
  assert.equal(stats.seconds, 60);
});

test("walking time uses the stored path and the player's fallback language without changing translated word counts", () => {
  const guide = emptyGuide("nb");
  guide.description = "intro ".repeat(115);
  guide.stops = [
    { ...emptyStop("a"), text: "ord ".repeat(115), audio: "a" },
    { ...emptyStop("b"), text: "ord ".repeat(115) },
    { ...emptyStop("c"), audio: "c" },
  ];
  const translated = updatePostTranslation(guide, "a", "en", { text: "word ".repeat(230) });
  const tracks = new Map([["a", 12.3], ["c", 3.2]]);
  const meters = walkingMeters(["ykdtvBahtsLov@??gsD", "icftvBi|ysLtJgw@zcAeoB"]);
  assert.equal(walkingDistanceText(meters, "nb"), "449 m");
  assert.equal(walkingDistanceText(3714, "nb"), "3,7 km");
  assert.equal(walkingDistanceText(3714, "en"), "3.7 km");
  const nb = tourTiming(meters, routeNarration(translated, "nb", tracks))!;
  const narration = routeNarration(translated, "en", tracks);
  const en = tourTiming(meters, narration)!;
  assert.equal(narration.fallbackCount, 2);
  assert.equal(narration.estimatedWords, 345);
  assert.equal(narration.recordedSeconds, 3.2);
  assert.equal(routeManuscriptStats(translated, "en").scriptWords, 230);
  assert.ok(Math.abs(nb.walkingSeconds - 403.97) < .01);
  assert.equal(en.walkingSeconds, nb.walkingSeconds);
  assert.equal(nb.totalSeconds, nb.walkingSeconds + 75.5);
  assert.equal(en.totalSeconds, en.walkingSeconds + 183.2);
});

test("a partial translation object never borrows individual fields from the original stop", () => {
  const guide = emptyGuide("nb");
  guide.stops[0].text = "ord ".repeat(115);
  guide.stops[0].audio = "norwegian";
  const translated = updatePostTranslation(guide, "start", "en", { title: "The harbour" });
  const narration = routeNarration(translated, "en", new Map());
  assert.equal(narration.fallbackCount, 0);
  assert.equal(narration.pending, 0);
  assert.equal(narration.seconds, 0);
});

test("custom walking speed and whole-route time allowances preserve fractional distances and durations", () => {
  const guide = emptyGuide("nb");
  guide.stops = [{ ...emptyStop("a"), audio: "recording" }, { ...emptyStop("b"), text: "Lytt" }];
  const timing = routeNarration(guide, "nb", new Map([["recording", 4.75]]));
  const options = { walkingKmh: 3.5, taskMinutes: 20, breakMinutes: 10 };
  const trip = tourTiming(3714.6, timing, options)!;
  const walk = 3714.6 * 3.6 / 3.5;
  assert.equal(trip.walkingSeconds, walk);
  assert.ok(Math.abs(trip.totalSeconds! - (walk + 4.75 + 60 / 115 + 1800)) < 1e-9);
  assert.equal(tourTiming(0, timing, options), null);
});

test("only whole minutes per allowance and half-step walking speeds within bounds are accepted", () => {
  const timing = routeNarration(emptyGuide("nb"), "nb", new Map());
  assert.deepEqual(tourTiming(1000, timing, { walkingKmh: 1, taskMinutes: 600, breakMinutes: 600 }),
    { walkingSeconds: 3600, totalSeconds: 75600 });
  assert.equal(tourTiming(1000, timing, { ...DEFAULT_TOUR_TIMING, walkingKmh: 8 })?.totalSeconds, 450);
  for (const speed of [0.5, 3.2, 8.5, NaN, Infinity]) {
    assert.equal(tourTiming(1000, timing, { ...DEFAULT_TOUR_TIMING, walkingKmh: speed }), null);
  }
  for (const minutes of [-1, 1.5, 601, NaN, Infinity]) {
    assert.equal(tourTiming(1000, timing, { ...DEFAULT_TOUR_TIMING, taskMinutes: minutes }), null);
    assert.equal(tourTiming(1000, timing, { ...DEFAULT_TOUR_TIMING, breakMinutes: minutes }), null);
  }
  for (const invalid of [null, {}, [], { ...DEFAULT_TOUR_TIMING, walkingKmh: "4" }, { ...DEFAULT_TOUR_TIMING, extra: 3 }]) {
    assert.equal(isTourTimingOptions(invalid), false);
  }
});

test("no route has no trip duration, and a walking-only tour still has a duration", () => {
  const timing = routeNarration(emptyGuide("nb"), "nb", new Map());
  assert.equal(tourTiming(0, timing), null);
  assert.equal(tourTiming(walkingMeters([]), timing), null);
  assert.deepEqual(tourTiming(4000, timing), { walkingSeconds: 3600, totalSeconds: 3600 });
});

test("a pending or unmeasurable recording cannot silently shorten the trip", () => {
  const guide = emptyGuide("nb");
  guide.stops[0].audio = "track";
  const unavailable = new Map([["track", null]]);
  const trip = (durations: Map<string, number | null>) => tourTiming(1000, routeNarration(guide, "nb", durations));
  assert.deepEqual(trip(new Map()), { walkingSeconds: 900, totalSeconds: null });
  assert.equal(trip(unavailable)?.totalSeconds, null);
  assert.equal(tourTiming(1000, routeNarration(guide, "en", unavailable),
    { walkingKmh: 5, taskMinutes: 10, breakMinutes: 5 })?.totalSeconds, null);
  guide.stops[0].text = "ord ".repeat(115);
  assert.equal(trip(unavailable)?.totalSeconds, 960);
  assert.equal(trip(new Map([["track", 37]]))?.totalSeconds, 937);
});
