import assert from "node:assert/strict";
import test from "node:test";
import { readTour } from "./cloudTours";
import { decodeGuide, emptyGuide, emptyStop, encodeGuide, MAX_COVER_IMAGE, moveGuideStop } from "./guide";
import { placeLibraryCopy, publicationDocument } from "./libraryTours";
import { exploreMediaReference, guideMedia, REBUS_SEGMENT } from "./media";
import { MAX_REBUS_SOLUTION, MAX_REBUS_SYMBOL, MAX_REBUS_TEXT, type Rebus } from "./rebus";
import { readRoomGuide } from "./room";
import { blankTaskText } from "./tasks";

function sample() {
  const guide = emptyGuide("nb");
  guide.title = "Sporet";
  guide.stops = ["park", "skog"].map(id => ({
    ...emptyStop(id), title: id, point: { lat: 60, lng: 10 },
    tasks: [{ ...blankTaskText(), id: "a", kind: "action", response: "check", prompt: "Gå ti steg." }],
  }));
  const rebus: Rebus = {
    kind: "word", solution: "ÅS", text: "Du fant veien!", image: "data:image/jpeg;base64,AAAA",
    clues: guide.stops.map((stop, index) => ({ stopId: stop.id, taskId: "a", symbol: "ÅS"[index], when: "answered" })),
  };
  return { ...guide, rebus };
}

const reopen = (guide: unknown) => readTour(new TextEncoder().encode(JSON.stringify({ guide, languages: [] })));

test("rebus stays with stable stop and task IDs through reordering, file, account and library copies", () => {
  const guide = sample();
  const moved = moveGuideStop(guide, "park", 1);
  assert.deepEqual(decodeGuide(encodeGuide(moved)).rebus, guide.rebus);
  const document = reopen({ ...moved, rebus: { ...guide.rebus, attempts: ["wrong"], unlocked: true } });
  assert.deepEqual(document.guide.rebus, guide.rebus);
  const published = publicationDocument(document);
  assert.deepEqual(placeLibraryCopy(published, "local").guide.rebus, guide.rebus);
  assert.deepEqual(readRoomGuide(moved, true, "inline", "walk").rebus, guide.rebus);
});

test("incomplete clues can be drafted but cannot be published or sent to a classroom", () => {
  const guide = sample();
  const [first, second] = guide.rebus.clues;
  for (const fields of [
    { solution: "", clues: [] }, { solution: "ØY" },
    { clues: [{ ...first, taskId: "" }, second] },
    { clues: [first, { ...second, symbol: "" }] },
  ]) {
    const draft = { ...guide, rebus: { ...guide.rebus, ...fields } };
    assert.deepEqual(decodeGuide(encodeGuide(draft)), draft);
    const document = reopen(draft);
    assert.deepEqual(document.guide, draft);
    assert.throws(() => publicationDocument(document), /incomplete/);
    assert.throws(() => readRoomGuide(draft, true, "inline", "walk"), /guide_incomplete/);
  }
  guide.rebus.clues[1].taskId = "deleted";
  assert.equal(decodeGuide(encodeGuide(guide)).rebus?.clues[1].taskId, "");
});

test("malformed and duplicate rebus clues, unknown stops and oversized fields are rejected", () => {
  const guide = sample();
  const [clue] = guide.rebus.clues;
  for (const fields of [
    { kind: "other" }, { solution: 7 }, { solution: "1".repeat(MAX_REBUS_SOLUTION + 1) },
    { text: "a".repeat(MAX_REBUS_TEXT + 1) }, { clues: {} }, { clues: [null] }, { clues: [clue, clue] },
    { clues: [{ ...clue, symbol: "1".repeat(MAX_REBUS_SYMBOL + 1) }] },
    { clues: [{ ...clue, taskId: "bad key" }] }, { clues: [{ ...clue, when: "visited" }] },
    { clues: [{ ...clue, stopId: "unknown" }] },
  ]) {
    assert.throws(() => decodeGuide(JSON.stringify({ ...guide, rebus: { ...guide.rebus, ...fields } })), /rebus/);
  }
});

test("ending image uses its own image segment and the same limits as the cover", () => {
  const guide = sample();
  for (const image of ["https://example.test/picture", "data:image/svg+xml;base64,AAAA", "data:audio/mpeg;base64,AAAA",
    "data:image/png;base64," + "AAAA".repeat(MAX_COVER_IMAGE / 3 + 1)]) {
    assert.throws(() => encodeGuide({ ...guide, rebus: { ...guide.rebus, image } }));
  }
  assert.throws(() => readRoomGuide(guide, true), /guide_media/);
  const image = "/api/space-files/rebus";
  guide.rebus.image = image;
  assert.throws(() => encodeGuide(guide));
  assert.throws(() => reopen(guide));
  assert.deepEqual(readRoomGuide(guide, true), guide);
  assert.deepEqual(guideMedia(guide), [{ id: "rebus", url: image, segmentId: REBUS_SEGMENT, kind: "image" }]);
  assert.equal(exploreMediaReference(guide, REBUS_SEGMENT, "image"), image);
  assert.equal(exploreMediaReference(guide, REBUS_SEGMENT, "audio"), undefined);
  assert.equal(exploreMediaReference(guide, "_cover", "image"), undefined);
});
