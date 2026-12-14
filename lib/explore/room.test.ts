import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide } from "./guide";
import { readRoomGuide, reviewStatus } from "./room";

test("Space drafts may be incomplete; submitted guides need a name and content at every stop", () => {
  const guide = emptyGuide("nb");
  assert.deepEqual(readRoomGuide(guide, false), guide);
  assert.throws(() => readRoomGuide(guide, true), /guide_incomplete/);
  guide.title = "Natursti";
  guide.stops[0].title = "Ved treet";
  guide.stops[0].clue = "Se på barken.";
  assert.deepEqual(readRoomGuide(guide, true), guide);
  guide.stops[0].audio = "data:audio/mpeg;base64,SUQz";
  assert.throws(() => readRoomGuide(guide, true), /guide_media/);
  assert.deepEqual(readRoomGuide(guide, true, "inline"), guide);
  guide.stops[0].audio = "/api/space-files/own-recording";
  assert.deepEqual(readRoomGuide(guide, true), guide);
  assert.throws(() => readRoomGuide(guide, true, "inline"), /Invalid guide media/);
  guide.stops[0].image = "data:image/png;base64,AAAA";
  assert.deepEqual(readRoomGuide(guide, true, "mixed"), guide);
  guide.stops[0].audio = "https://example.org/audio.mp3";
  assert.throws(() => readRoomGuide(guide, true, "mixed"), /Invalid guide media/);
});

test("only submissions can be shared and sharing must be revoked before returning a guide", () => {
  assert.equal(reviewStatus("draft", "share"), null);
  assert.equal(reviewStatus("submitted", "share"), "shared");
  assert.equal(reviewStatus("shared", "return"), null);
  assert.equal(reviewStatus("shared", "unshare"), "submitted");
  assert.equal(reviewStatus("submitted", "return"), "draft");
});
