import assert from "node:assert/strict";
import test from "node:test";
import {
  checkedPoint, decodeGuide, emptyGuide, emptyStop, encodeGuide, moveGuideStop, orderedStopImages,
  MAX_WAYPOINTS, MAX_WAYPOINT_NOTE, WAYPOINT_KINDS,
} from "./guide";
import { arrivalRing, distanceMeters, nearestEnteredStop, radiusRing, stopRadius, waypointEntries } from "./arrival";
import { readTour } from "./cloudTours";
import { placeLibraryCopy, publicationDocument } from "./libraryTours";
import { exploreGallerySegment, exploreMediaReference, guideMedia } from "./media";
import { readRoomGuide } from "./room";
import { reconcileRouteLine, routeSegments } from "./routeMap";

test("walking paths survive tour files, Spaces and ordinary edits but never follow a changed pin or order", () => {
  const guide = emptyGuide("nb");
  guide.showRouteLine = true;
  guide.stops = [
    { ...emptyStop("one"), point: { lat: 62.737101, lng: 7.154321 } },
    { ...emptyStop("two"), point: { lat: 62.737989, lng: 7.157205 } },
    { ...emptyStop("three"), point: { lat: 62.7367, lng: 7.1599 } },
  ];
  guide.walkingRoute = ["ykdtvBahtsLov@??gsD", "icftvBi|ysLtJgw@zcAeoB"];
  for (const spaces of [true, false]) assert.deepEqual(decodeGuide(encodeGuide(guide), spaces), guide);
  assert.deepEqual(routeSegments(guide.stops, guide.walkingRoute)[0],
    [[7.154321, 62.737101], [7.154321, 62.737989], [7.157205, 62.737989]]);
  const edited = { ...guide, stops: guide.stops.map(s => ({ ...s, title: "New", radiusMeters: 50 })) };
  assert.equal(reconcileRouteLine(guide, edited), edited);
  for (const next of [
    moveGuideStop(guide, "two", 0), { ...guide, stops: guide.stops.slice(1) },
    { ...guide, stops: [...guide.stops, emptyStop("four")] },
    { ...guide, stops: guide.stops.map(s => ({ ...s, point: null })) },
    { ...guide, stops: guide.stops.map(s => ({ ...s, point: { lat: 62.74, lng: 7.16 } })) },
  ]) {
    const changed = reconcileRouteLine(guide, next);
    assert.deepEqual(changed.walkingRoute, []);
    assert.deepEqual(routeSegments(changed.stops, changed.walkingRoute), []);
    assert.deepEqual(decodeGuide(encodeGuide(changed)), changed);
  }
  assert.throws(() => encodeGuide({ ...guide, showRouteLine: undefined }), /walking/);
  assert.throws(() => encodeGuide({ ...guide, walkingRoute: ["bad"] }), /walking/);
});

test("moving a stop inserts it, keeps its media and changes the saved route line in list order", () => {
  const guide = emptyGuide("nb");
  guide.showRouteLine = true;
  guide.stops = [1, 2, 3, 4].map(n => ({ ...emptyStop("id" + n), point: { lat: 62, lng: n } }));
  guide.stops[0].audio = "data:audio/mpeg;base64,SUQz";
  guide.stops[0].radiusMeters = 60;
  const moved = moveGuideStop(guide, "id1", 3);
  assert.equal(moved.stops[3], guide.stops[0]);
  assert.deepEqual(guide.stops.map(stop => stop.id), ["id1", "id2", "id3", "id4"]);
  const reopened = decodeGuide(encodeGuide(moved));
  assert.deepEqual(reopened.stops.map(stop => stop.id), ["id2", "id3", "id4", "id1"]);
  assert.deepEqual(reopened.stops[3], guide.stops[0]);
  assert.equal(reopened.showRouteLine, true);
  assert.deepEqual(routeSegments(reopened.stops), [
    [[2, 62], [3, 62]], [[3, 62], [4, 62]], [[4, 62], [1, 62]],
  ]);
  assert.deepEqual(moveGuideStop(reopened, "id1", 0), guide);
});

test("invalid or unchanged destinations leave the tour alone and moving never enables the line", () => {
  const guide = emptyGuide("nb");
  guide.stops.push(emptyStop("second"));
  for (const destination of [-1, 0, 0.5, 2, NaN]) assert.equal(moveGuideStop(guide, "start", destination), guide);
  assert.equal(moveGuideStop(guide, "missing", 1), guide);
  assert.equal(moveGuideStop(guide, "start", 1).showRouteLine, undefined);
});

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
  for (const radiusMeters of [5, 14, 75, 200]) {
    guide.stops[0].radiusMeters = radiusMeters;
    assert.equal(decodeGuide(encodeGuide(guide)).stops[0].radiusMeters, radiusMeters);
    assert.equal(decodeGuide(JSON.stringify(guide), true).stops[0].radiusMeters, radiusMeters);
  }
  for (const radiusMeters of [0, 4, 201, 30.5, null, "30"]) {
    assert.throws(() => decodeGuide(JSON.stringify({ ...guide, stops: [{ ...guide.stops[0], radiusMeters }] })), /Invalid stop radius/);
  }
});

test("waypoints survive tour files, private saves, Spaces and library copies that keep locations", () => {
  const guide = emptyGuide("nb");
  guide.title = "Tur";
  const point = { lat: 62.47, lng: 6.16 };
  Object.assign(guide.stops[0], { title: "Fjorden", text: "Se.", point, radiusMeters: 5 });
  guide.stops.push({ ...emptyStop("end"), title: "Havna", text: "Lytt.", point: { ...point, lng: 6.17 } });
  guide.showRouteLine = true;
  const withPins = { ...guide, waypoints: WAYPOINT_KINDS.map((kind, i) => ({
    id: "way-" + i, kind, point: { ...point, lng: 6.161 }, radiusMeters: 5, note: i ? "" : "Se etter gangfeltet.",
  })) };
  const saved = readTour(new TextEncoder().encode(JSON.stringify({ guide: withPins, languages: [] })));
  const published = publicationDocument(saved);
  for (const restored of [decodeGuide(encodeGuide(withPins)), saved.guide, readRoomGuide(withPins, true),
    placeLibraryCopy(published, "keep").guide]) {
    assert.deepEqual(restored, withPins);
    assert.deepEqual(routeSegments(restored.stops), routeSegments(guide.stops));
  }
  assert.equal(placeLibraryCopy(published, "local").guide.waypoints, undefined);
  assert.deepEqual(published.guide.waypoints, withPins.waypoints);
  assert.deepEqual(moveGuideStop(withPins, "end", 0).waypoints, withPins.waypoints);
});

test("waypoints are optional, bounded and validated on import", () => {
  const guide = emptyGuide("nb");
  const pin = { id: "bus-1", kind: "bus", point: { lat: 62.47, lng: 6.16 }, radiusMeters: 200, note: "a".repeat(MAX_WAYPOINT_NOTE) };
  const read = (waypoints: unknown) => decodeGuide(JSON.stringify({ ...guide, waypoints }));
  assert.deepEqual(read([]), guide);
  assert.equal(encodeGuide({ ...guide, waypoints: [] }), encodeGuide(guide));
  const full = Array.from({ length: MAX_WAYPOINTS }, (_, i) => ({ ...pin, id: String(i) }));
  assert.deepEqual(read(full).waypoints, full);
  for (const invalid of [null, pin, [null], [pin, pin], [...full, pin]]) assert.throws(() => read(invalid));
  for (const patch of [
    { id: "" }, { id: "start" }, { id: "bad/id" }, { kind: "unknown" }, { note: null }, { note: pin.note + "a" },
    { point: null }, { point: { lat: 86, lng: 6 } }, { point: { lat: 60, lng: "6" } },
    { radiusMeters: 4 }, { radiusMeters: 201 }, { radiusMeters: 10.5 }, { radiusMeters: undefined },
  ]) assert.throws(() => read([{ ...pin, ...patch }]));
});

test("waypoint notices handle overlapping zones, GPS uncertainty and re-entry independently of stops", () => {
  const point = { lat: 62.47, lng: 6.16 };
  const waypoints = WAYPOINT_KINDS.map(kind => ({ id: kind, kind, point, radiusMeters: 5, note: "" }));
  const inside = new Set<string>();
  const visit = (accuracy: number, lat = point.lat) => waypointEntries(waypoints, { ...point, lat, accuracy }, inside);
  for (const poor of [-1, NaN, 6]) assert.deepEqual(visit(poor), []);
  assert.deepEqual(visit(5), WAYPOINT_KINDS);
  assert.deepEqual(visit(0), []);
  assert.deepEqual(visit(20, 62.47008), []);
  assert.deepEqual(visit(4), []);
  assert.deepEqual(visit(12, 62.471), []);
  assert.deepEqual(visit(0), WAYPOINT_KINDS);
  assert.deepEqual(visit(0, 62.47005), []);
  assert.deepEqual(visit(0), WAYPOINT_KINDS);
});

test("arrival uses the radius in meters, GPS accuracy and the closest overlapping stop", () => {
  const point = { lat: 62.47, lng: 6.16 };
  const close = { ...emptyStop("close"), point };
  const small = { ...close, radiusMeters: 5 };
  assert.equal(nearestEnteredStop([small], { ...point, accuracy: 5 }), small);
  assert.equal(nearestEnteredStop([small], { ...point, accuracy: 6 }), null);
  assert.equal(nearestEnteredStop([small], { ...point, lat: 62.47005, accuracy: 1 }), null);
  const wide = { ...emptyStop("wide"), point: { lat: point.lat + 0.0005, lng: point.lng }, radiusMeters: 100 };
  assert.equal(nearestEnteredStop([wide, close], { ...point, accuracy: 8 })?.id, "close");
  assert.equal(nearestEnteredStop([wide, close], { ...point, accuracy: 40 })?.id, "wide");
  assert.equal(nearestEnteredStop([close], { lat: point.lat - 0.0005, lng: point.lng, accuracy: 5 }), null);
  assert.equal(nearestEnteredStop([close], { ...point, accuracy: Infinity }), null);
  const ring = radiusRing(point, 75);
  assert.deepEqual(ring[0], ring.at(-1));
  for (const [lng, lat] of ring) assert.ok(Math.abs(distanceMeters(point, { lat, lng }) - 75) < 0.01);
});

test("polygon zones round trip in tour files and Spaces and require a valid boundary", () => {
  const guide = emptyGuide("nb");
  const stop = guide.stops[0];
  stop.point = { lat: 62.47, lng: 6.16 };
  const sw = { lat: 62.469, lng: 6.159 };
  const nw = { lat: 62.471, lng: 6.159 };
  const ne = { lat: 62.471, lng: 6.161 };
  const se = { lat: 62.469, lng: 6.161 };
  const valid = [sw, nw, ne, se];
  stop.arrivalPolygon = valid;

  assert.deepEqual(decodeGuide(encodeGuide(guide)), guide);
  assert.deepEqual(decodeGuide(JSON.stringify(guide), true), guide);
  assert.deepEqual(arrivalRing(stop)[0], arrivalRing(stop).at(-1));
  assert.equal(nearestEnteredStop([stop], { lat: 62.4705, lng: 6.16, accuracy: 7 })?.id, stop.id);
  assert.equal(nearestEnteredStop([stop], { lat: 62.4705, lng: 6.16, accuracy: 100 }), null);
  assert.equal(nearestEnteredStop([stop], { lat: 62.47, lng: 6.1611, accuracy: 1 }), null);
  assert.equal(nearestEnteredStop([stop], { lat: 62.47, lng: -173.84, accuracy: 1 }), null);

  for (const arrivalPolygon of [[sw, ne], [sw, ne, se, nw], [sw, nw, nw, se], [...valid, { lat: 86, lng: 6.16 }],
    [sw, { lat: 62.47, lng: 6.159 }, nw]]) {
    assert.throws(() => encodeGuide({ ...guide, stops: [{ ...stop, arrivalPolygon }] }), /polygon/i);
  }
  assert.throws(() => encodeGuide({ ...guide, stops: [{ ...stop, point: null }] }), /polygon/i);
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

test("a stop gallery preserves five images and binds each private file to its own segment", () => {
  const guide = emptyGuide("nb");
  const stop = guide.stops[0];
  const inline = "data:image/webp;base64,UklGRg==";
  stop.image = inline;
  stop.imageAlt = "Original photo";
  const images = Array.from({ length: 5 }, (_, index) => ({
    id: `0000000${index}-0000-4000-8000-000000000000`,
    source: inline,
    alt: `Photo ${index}`,
  }));
  stop.gallery = images.slice(0, 4);
  assert.deepEqual(decodeGuide(encodeGuide(guide)), guide);
  assert.throws(() => encodeGuide({ ...guide, stops: [{ ...stop, gallery: images }] }), /Invalid stop gallery/);
  assert.throws(() => encodeGuide({ ...guide, stops: [{ ...stop, gallery: [images[0], images[0]] }] }), /Invalid image identifier/);
  assert.throws(() => encodeGuide({ ...guide, stops: [{ ...stop, gallery: [{ ...images[0], source: "" }] }] }), /Missing gallery image/);
  assert.throws(() => encodeGuide({ ...guide, stops: [{ ...stop, gallery: [{ ...images[0], source: "https://example.org/image.png" }] }] }), /Invalid guide media/);

  stop.image = "";
  stop.gallery = images;
  assert.deepEqual(decodeGuide(encodeGuide(guide)), guide);
  stop.gallery = images.map(({ id, alt }, index) => ({ id, alt, source: `/api/space-files/photo-${index}` }));
  const privateGuide = decodeGuide(JSON.stringify(guide), true);
  assert.deepEqual(privateGuide, guide);
  assert.throws(() => encodeGuide(guide), /Invalid guide media/);
  const refs = guideMedia(privateGuide);
  assert.equal(refs.length, 5);
  refs.forEach((file, index) => {
    const segment = exploreGallerySegment(stop.id, images[index].id);
    assert.equal(file.segmentId, segment);
    assert.equal(exploreMediaReference(privateGuide, segment, "image"), stop.gallery?.[index].source);
    assert.equal(exploreMediaReference(privateGuide, segment, "audio"), undefined);
    assert.equal(exploreMediaReference(privateGuide, segment + "_", "image"), undefined);
  });
  assert.equal(exploreMediaReference(privateGuide, stop.id, "image"), "");
});

test("reordered images keep their descriptions and private file scopes", () => {
  const guide = emptyGuide("nb");
  const stop = guide.stops[0];
  stop.image = "data:image/png;base64,cG5n";
  stop.imageAlt = "Original";
  const additional = { id: "00000001-0000-4000-8000-000000000000", source: "data:image/webp;base64,UklGRg==", alt: "Gallery" };
  stop.gallery = [additional];
  assert.deepEqual(orderedStopImages(stop, "Translated").map(image => image.alt), ["Translated", "Gallery"]);

  stop.imagePosition = 1;
  const restored = decodeGuide(encodeGuide(guide)).stops[0];
  assert.deepEqual(orderedStopImages(restored, "Translated").map(image => image.alt), ["Gallery", "Translated"]);
  for (const imagePosition of [-1, 1.5, 2, "1", null]) {
    assert.throws(() => decodeGuide(JSON.stringify({ ...guide, stops: [{ ...stop, imagePosition }] })), /Invalid image position/);
  }
  assert.throws(() => decodeGuide(JSON.stringify({ ...guide, stops: [{ ...stop, image: "" }] })), /Invalid image position/);

  stop.image = "/api/space-files/original";
  stop.gallery = [{ ...additional, source: "/api/space-files/gallery" }];
  const shared = decodeGuide(JSON.stringify(guide), true);
  assert.equal(orderedStopImages(shared.stops[0])[0].source, "/api/space-files/gallery");
  assert.equal(exploreMediaReference(shared, "start", "image"), stop.image);
  assert.equal(exploreMediaReference(shared, exploreGallerySegment("start", additional.id), "image"), stop.gallery[0].source);
});

test("the optional route line follows post order and leaves gaps where a post has no position", () => {
  const guide = emptyGuide("nb");
  const first = { ...emptyStop("first"), point: { lat: 62.47, lng: 6.15 } };
  const second = { ...emptyStop("second"), point: { lat: 62.47, lng: 6.16 } };
  const third = { ...emptyStop("third"), point: { lat: 62.48, lng: 6.16 } };
  guide.stops = [first, second, third];

  assert.equal(decodeGuide(encodeGuide(guide)).showRouteLine, undefined);
  guide.showRouteLine = true;
  assert.equal(decodeGuide(encodeGuide(guide)).showRouteLine, true);
  assert.equal(decodeGuide(JSON.stringify(guide), true).showRouteLine, true);
  assert.equal(decodeGuide(JSON.stringify({ ...guide, showRouteLine: false })).showRouteLine, undefined);
  assert.throws(() => decodeGuide(JSON.stringify({ ...guide, showRouteLine: "false" })), /Invalid route line/);
  assert.deepEqual(routeSegments(guide.stops), [
    [[6.15, 62.47], [6.16, 62.47]], [[6.16, 62.47], [6.16, 62.48]],
  ]);
  assert.deepEqual(routeSegments([third, second, first]), [
    [[6.16, 62.48], [6.16, 62.47]], [[6.16, 62.47], [6.15, 62.47]],
  ]);
  assert.deepEqual(routeSegments([first, emptyStop("unplaced"), third]), []);
  assert.deepEqual(routeSegments([
    { ...first, point: { lat: 52, lng: 179 } },
    { ...second, point: { lat: 52, lng: -179 } },
  ]), [[[179, 52], [181, 52]]]);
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

test("legacy tours and bounded covers round-trip in tur files and private room examples", () => {
  const legacy = emptyGuide("nb");
  assert.deepEqual(decodeGuide(encodeGuide(legacy)), legacy);
  const coverImage = "data:image/jpeg;base64,AAAA";
  const guide = { ...legacy, coverImage };
  assert.deepEqual(decodeGuide(encodeGuide(guide)), guide);
  for (const invalid of ["https://example.org/photo.jpg", "data:image/svg+xml;base64,AAAA",
    "data:image/png;base64," + Buffer.alloc(48 * 1024 + 1).toString("base64")]) {
    assert.throws(() => encodeGuide({ ...guide, coverImage: invalid }));
  }
  const example = { ...legacy, coverImage: "/api/space-files/demo-cover" };
  assert.throws(() => encodeGuide(example));
  assert.deepEqual(decodeGuide(JSON.stringify(example), true), example);
  assert.deepEqual(guideMedia(example), [{ kind: "image", id: "demo-cover", url: example.coverImage, segmentId: "_cover" }]);
  assert.equal(exploreMediaReference(example, "_cover", "image"), example.coverImage);
  assert.equal(exploreMediaReference(example, "_cover", "audio"), undefined);
  assert.throws(() => decodeGuide(JSON.stringify(guide), true));
});
