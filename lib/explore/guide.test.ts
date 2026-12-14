import assert from "node:assert/strict";
import test from "node:test";
import { checkedPoint, decodeGuide, emptyGuide, emptyStop, encodeGuide } from "./guide";
import { exploreMediaReference, guideMedia } from "./media";

test("teacher and viewer can reopen ordered posts with optional coordinates and challenges", () => {
  const guide = emptyGuide("nb");
  guide.stops = [
    { ...emptyStop("one"), point: checkedPoint(59.91, 10.75), clue: "Finn et tre", answer: "Bjørk" },
    emptyStop("two"),
    { ...emptyStop("three"), point: checkedPoint(59.92, 10.76), audio: "data:audio/mpeg;base64,SUQz" },
  ];
  assert.deepEqual(decodeGuide(encodeGuide(guide)), guide);
});

test("translations round trip with separate audio and reject invalid language references", () => {
  const guide = emptyGuide("nb");
  guide.title = "Fjorden";
  const heading = { title: "The fjord", description: "" };
  guide.translations = { en: heading };
  const audio = "data:audio/mpeg;base64,SUQz";
  const stop = guide.stops[0];
  stop.audio = audio;
  stop.generatedAudio = true;
  stop.translations = { en: { title: "The waves", text: "Listen.", audio, generatedAudio: true, imageAlt: "", clue: "", answer: "" } };
  assert.deepEqual(decodeGuide(encodeGuide(guide)), guide);
  assert.throws(() => decodeGuide(JSON.stringify(guide), true), /guide_media/);

  stop.audio = "/api/space-files/original";
  stop.translations.en.audio = "/api/space-files/english";
  const privateGuide = decodeGuide(JSON.stringify(guide), true);
  assert.deepEqual(guideMedia(privateGuide).map(file => file.segmentId), ["start", "start_en"]);
  assert.equal(exploreMediaReference(privateGuide, "start", "audio"), stop.audio);
  assert.equal(exploreMediaReference(privateGuide, "start_en", "audio"), stop.translations.en.audio);
  assert.equal(exploreMediaReference(privateGuide, "start_en", "image"), undefined);
  assert.equal(exploreMediaReference(privateGuide, "start_fr", "audio"), undefined);
  assert.equal(exploreMediaReference(privateGuide, "start_en_", "audio"), undefined);
  assert.throws(() => decodeGuide(JSON.stringify({ ...guide, translations: {} }), true), /Missing guide translation/);
  assert.throws(() => decodeGuide(JSON.stringify({ ...guide, translations: { nb: heading } }), true), /Invalid translation language/);
  stop.translations.en.audio = "https://example.org/audio.mp3";
  assert.throws(() => decodeGuide(JSON.stringify(guide), true), /guide_media/);
});

test("import rejects duplicate stops, invalid coordinates, remote media and executable media", () => {
  const guide = emptyGuide("nb");
  const invalid = [
    [emptyStop("same"), emptyStop("same")],
    [{ ...emptyStop("start"), point: { lat: 100, lng: 10 } }],
    [{ ...emptyStop("start"), audio: "https://example.org/recording.mp3" }],
    [{ ...emptyStop("start"), image: "data:image/svg+xml;base64,PHN2Zz4=" }],
  ];
  for (const stops of invalid) assert.throws(() => decodeGuide(JSON.stringify({ ...guide, stops })));
});
