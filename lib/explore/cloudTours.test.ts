import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide, orderedStopImages } from "./guide";
import { MAX_TOUR_BYTES, PART_BYTES, partCount, readTour, validTourId } from "./cloudTours";
import { DEFAULT_EXPLORE_PLAN } from "./generation";
import { EMPTY_POST_TRANSLATION, updatePostTranslation } from "./localization";
import { reviewKey } from "./reviews";
import { publicationDocument } from "./libraryTours";

function pack(value: unknown) {
  return new TextEncoder().encode(JSON.stringify(value));
}

test("private tour restores reviewed translations, original and translated audio, photo order and plan", () => {
  let guide = emptyGuide("nb");
  const stop = guide.stops[0];
  Object.assign(stop, {
    title: "Ålesund", text: "Lytt.", point: { lat: 62.47, lng: 6.15 }, radiusMeters: 45,
    image: "data:image/jpeg;base64,AAAA", imagePosition: 1, audio: "data:audio/wav;base64,AAAA",
    gallery: [{ id: crypto.randomUUID(), source: "data:image/png;base64,AAAB", alt: "Fjorden" }],
  });
  guide = updatePostTranslation(guide, stop.id, "en", {
    ...EMPTY_POST_TRANSLATION, title: "Ålesund", text: "Listen.", audio: "data:audio/mpeg;base64,SUQz", generatedAudio: true,
  });
  const key = reviewKey(stop, "en");
  const plan = { ...DEFAULT_EXPLORE_PLAN, place: "Ålesund", notes: "Byvandring" };
  const restored = readTour(pack({ guide, languages: ["nb", "en", "en", "it", "unknown"],
    plan, reviews: { [key]: "reviewed", other: "changed" }, owner: "other" }));
  assert.deepEqual(restored, { guide, languages: ["en", "it"], reviews: { [key]: "reviewed" }, plan });
  assert.equal(orderedStopImages(restored.guide.stops[0])[0].alt, "Fjorden");
});

test("the teacher's time budget survives saving but stays out of shared guides and library copies", () => {
  const guide = emptyGuide("nb");
  guide.title = "Tur";
  Object.assign(guide.stops[0], { title: "Post", text: "Se." });
  const timing = { walkingKmh: 3.5, taskMinutes: 20, breakMinutes: 10 };
  const restored = readTour(pack({ guide, languages: [], plan: { timing } }));
  assert.deepEqual(restored.plan.timing, timing);
  assert.equal("timing" in restored.guide, false);
  assert.equal(publicationDocument(restored).plan.timing, undefined);
  assert.equal(readTour(pack({ guide, languages: [], plan: { timing: { ...timing, walkingKmh: 0 } } })).plan.timing, undefined);
});

test("incomplete teacher tours can be saved but invalid and externally referenced media cannot", () => {
  const guide = emptyGuide("nb");
  const data = { guide, languages: [] };
  assert.deepEqual(readTour(pack(data)).guide, guide);
  for (const image of ["https://example.org/a.png", "/api/space-files/example", "data:image/svg+xml;base64,AAAA"]) {
    guide.stops[0].image = image;
    assert.throws(() => readTour(pack(data)));
  }
  assert.throws(() => readTour(pack({ guide: null })));
  assert.throws(() => readTour(new Uint8Array(MAX_TOUR_BYTES + 1)), /too_large/);
});

test("part count covers a full tour and only opaque tour IDs are valid", () => {
  assert.equal(partCount(PART_BYTES), 1);
  assert.equal(partCount(PART_BYTES + 1), 2);
  assert.equal(partCount(MAX_TOUR_BYTES), 9);
  const id = crypto.randomUUID();
  assert.ok(validTourId(id));
  for (const ref of ["", "../" + id, id + "/media", "owner", id + "?uid=other"]) assert.equal(validTourId(ref), false);
});
