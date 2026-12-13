import assert from "node:assert/strict";
import test from "node:test";
import { checkedPoint, decodeGuide, emptyGuide, emptyStop, encodeGuide } from "./guide";

test("teacher and viewer can reopen ordered posts with optional coordinates and challenges", () => {
  const guide = emptyGuide("nb");
  guide.stops = [
    { ...emptyStop("one"), point: checkedPoint(59.91, 10.75), clue: "Finn et tre", answer: "Bjørk" },
    emptyStop("two"),
    { ...emptyStop("three"), point: checkedPoint(59.92, 10.76), audio: "data:audio/mpeg;base64,SUQz" },
  ];
  assert.deepEqual(decodeGuide(encodeGuide(guide)), guide);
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
