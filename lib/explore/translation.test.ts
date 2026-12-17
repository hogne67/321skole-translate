import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide, emptyStop, type GuideStop } from "./guide";
import { postText, updatePostTranslation } from "./localization";
import { applyGuideHeadingTranslation, applyGuideTranslation, applyPostTranslation, MAX_TRANSLATION_CHARS, MAX_TRANSLATION_STOPS, missingGuideHeading, missingPostText, pendingGuideTranslations, textLength } from "./translation";

test("post translation fills only pending fields and preserves other stops, languages and audio", () => {
  const original = emptyGuide("nb");
  const stop = original.stops[0];
  Object.assign(stop, { title: "Fyrlykta", text: "Lytt til havet", clue: "Se i nord" });
  original.stops.push({ ...emptyStop("other"), title: "Moloen" });
  const guide = updatePostTranslation(original, stop.id, "en", {
    title: "My lighthouse", audio: "data:audio/mpeg;base64,SUQz",
  });
  const requested = missingPostText(guide.stops[0], "en");
  assert.deepEqual(requested, { title: "", text: stop.text, clue: stop.clue, imageAlt: "", answer: "" });

  const edited = updatePostTranslation(guide, stop.id, "en", { clue: "My own clue" });
  const result = applyPostTranslation(edited, stop.id, "en", requested,
    { ...requested, text: "Listen to the sea", clue: "Look north" });
  assert.equal(result.stops[0].translations?.en.title, "My lighthouse");
  assert.equal(result.stops[0].translations?.en.text, "Listen to the sea");
  assert.equal(result.stops[0].translations?.en.clue, "My own clue");
  assert.equal(result.stops[0].translations?.en.audio, guide.stops[0].translations?.en.audio);
  assert.equal(result.stops[1], guide.stops[1]);
  assert.deepEqual(missingPostText(result.stops[0], "en"), postText(emptyStop("blank")));
  assert.equal(missingPostText(result.stops[0], "de").text, stop.text);
});

test("bulk translation batches a full guide in order, omits empty stops and sends heading fields once", () => {
  const guide = emptyGuide("nb");
  guide.title = "Byvandring";
  guide.description = "Lytt og se.";
  guide.stops = Array.from({ length: 19 }, (_, index) => ({
    ...emptyStop(`stop-${index}`), text: index < 13 ? "Lytt til elva." : "界".repeat(4000),
  }));
  guide.stops.splice(1, 0, emptyStop("blank"));
  const batches = pendingGuideTranslations(guide, "en");
  assert.ok(batches.length > 1);
  assert.deepEqual(batches[0].heading, { title: guide.title, description: guide.description });
  for (const [index, batch] of batches.entries()) {
    assert.ok(batch.stops.length <= MAX_TRANSLATION_STOPS);
    assert.ok(textLength(batch.heading) + batch.stops.reduce((sum, stop) => sum + textLength(stop.text), 0) <= MAX_TRANSLATION_CHARS);
    if (index > 0) assert.deepEqual(batch.heading, { title: "", description: "" });
  }
  assert.deepEqual(batches.flatMap(batch => batch.stops.map(stop => stop.id)),
    guide.stops.filter(stop => stop.id !== "blank").map(stop => stop.id));
});

test("bulk translation resumes only missing text and preserves edited posts and audio", () => {
  const guide = emptyGuide("nb");
  guide.title = "Byvandring";
  guide.description = "Slik går turen.";
  guide.translations = { en: { title: "My edited tour title", description: "" } };
  const edited = { ...postText(emptyStop("details")), text: "My edited script", audio: "data:audio/mpeg;base64,SUQz", generatedAudio: true as const };
  const existing: GuideStop = { ...emptyStop("edited"), text: "Lytt til elva", translations: { en: edited } };
  const untouched = { ...emptyStop("untouched"), text: "Se på brua", point: { lat: 62.47, lng: 6.16 } };
  guide.stops = [existing, untouched];
  const [batch] = pendingGuideTranslations(guide, "en");
  assert.deepEqual(batch.heading, { title: "", description: "Slik går turen." });
  assert.deepEqual(batch.stops.map(stop => stop.id), ["untouched"]);
  const translated = applyGuideTranslation(guide, "en", ["untouched"], {
    heading: { title: "", description: "How the walk goes." },
    stops: [{ ...postText(untouched), text: "Look at the bridge." }],
  });
  assert.deepEqual(translated.translations?.en, { title: "My edited tour title", description: "How the walk goes." });
  assert.equal(translated.stops[0], existing);
  assert.equal(translated.stops[1].translations?.en.audio, "");
  assert.equal(translated.stops[1].translations?.en.text, "Look at the bridge.");
  assert.equal(translated.stops[1].point, untouched.point);
  assert.deepEqual(pendingGuideTranslations(translated, "en"), []);
});

test("a manually uploaded translation track survives generating the script later", () => {
  const guide = emptyGuide("nb");
  const stop = guide.stops[0];
  stop.title = "Brua";
  stop.text = "Se på brua.";
  const audio = "data:audio/wav;base64,UklG";
  const withRecording = updatePostTranslation(guide, stop.id, "en", { audio });
  assert.deepEqual(pendingGuideTranslations(withRecording, "en")[0].stops.map(item => item.id), [stop.id]);
  const translated = applyGuideTranslation(withRecording, "en", [stop.id], {
    heading: { title: "", description: "" },
    stops: [{ ...postText(stop), title: "The bridge", text: "Look at the bridge." }],
  });
  assert.equal(translated.stops[0].translations?.en.audio, audio);
  assert.equal(translated.stops[0].translations?.en.text, "Look at the bridge.");
});

test("cover translation fills only pending heading fields and preserves post content and narration", () => {
  const guide = emptyGuide("nb");
  guide.title = "Til Avisgutten";
  guide.description = "Her møtes vi i Ålesund.";
  const audio = "data:audio/mpeg;base64,SUQz";
  const existing = updatePostTranslation(guide, guide.stops[0].id, "en", { text: "Listen here.", audio });
  existing.translations!.en.title = "My title";
  const source = missingGuideHeading(existing, "en");
  assert.deepEqual(source, { title: "", description: guide.description });
  const result = applyGuideHeadingTranslation(existing, "en", source, {
    title: "", description: "We meet here in Ålesund.",
  });
  assert.deepEqual(result.translations?.en, { title: "My title", description: "We meet here in Ålesund." });
  assert.equal(result.stops, existing.stops);
  const changed = { ...existing, description: "Endret innledning." };
  assert.equal(applyGuideHeadingTranslation(changed, "en", source, {
    title: "", description: "We meet here in Ålesund.",
  }), changed);
});

test("bulk translation can send a heading without exporting an empty stop", () => {
  const guide = emptyGuide("nb");
  assert.deepEqual(pendingGuideTranslations(guide, "fr"), []);
  guide.title = "Spor i sanden";
  assert.deepEqual(pendingGuideTranslations(guide, "fr"), [{ heading: { title: "Spor i sanden", description: "" }, stops: [] }]);
});
