import assert from "node:assert/strict";
import test from "node:test";
import { checkedPoint, decodeGuide, emptyGuide, emptyStop, encodeGuide } from "./guide";
import { distanceMeters, nearestEnteredStop, radiusRing, stopRadius } from "./arrival";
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

test("radius defaults on older guides and persists with a stop in files and Spaces", () => {
  const guide = emptyGuide("nb");
  guide.stops[0].point = checkedPoint(62.47, 6.16);
  assert.equal(stopRadius(decodeGuide(encodeGuide(guide)).stops[0]), 30);
  guide.stops[0].radiusMeters = 75;
  assert.equal(decodeGuide(encodeGuide(guide)).stops[0].radiusMeters, 75);
  assert.equal(decodeGuide(JSON.stringify(guide), true).stops[0].radiusMeters, 75);
  for (const radiusMeters of [0, 201, 30.5, null, "30"]) {
    assert.throws(() => decodeGuide(JSON.stringify({ ...guide, stops: [{ ...guide.stops[0], radiusMeters }] })), /Invalid stop radius/);
  }
});

test("arrival uses the radius in meters, GPS accuracy and the closest overlapping stop", () => {
  const point = { lat: 62.47, lng: 6.16 };
  const close = { ...emptyStop("close"), point };
  const wide = { ...emptyStop("wide"), point: { lat: point.lat + 0.0005, lng: point.lng }, radiusMeters: 100 };
  assert.equal(nearestEnteredStop([wide, close], { ...point, accuracy: 8 })?.id, "close");
  assert.equal(nearestEnteredStop([wide, close], { ...point, accuracy: 40 })?.id, "wide");
  assert.equal(nearestEnteredStop([close], { lat: point.lat - 0.0005, lng: point.lng, accuracy: 5 }), null);
  assert.equal(nearestEnteredStop([close], { ...point, accuracy: Infinity }), null);
  const ring = radiusRing(point, 75);
  assert.deepEqual(ring[0], ring.at(-1));
  for (const [lng, lat] of ring) assert.ok(Math.abs(distanceMeters(point, { lat, lng }) - 75) < 0.01);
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
