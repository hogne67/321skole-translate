import assert from "node:assert/strict";
import test from "node:test";
import { decodeGuide, emptyGuide, emptyStop, encodeGuide } from "./guide";
import { postText } from "./localization";
import { applyNarration, pendingNarrations } from "./narration";

const mp3 = "data:audio/mpeg;base64,SUQz";

test("only reviewed scripts without recording are queued for the selected language", () => {
  const guide = emptyGuide("nb");
  const start = { ...emptyStop("start"), text: "Se på brua.", audio: mp3 };
  const end = { ...emptyStop("end"), text: "Stans ved furua." };
  guide.stops = [start, emptyStop("blank"), end];
  guide.translations = { en: { title: "A walk", description: "" } };
  start.translations = { en: { ...postText(start), text: "My edited bridge script.", audio: "" } };
  assert.deepEqual(pendingNarrations(guide, "nb"), [{ stopId: "end", text: end.text }]);
  assert.deepEqual(pendingNarrations(guide, "en"), [{ stopId: "start", text: "My edited bridge script." }]);
  assert.deepEqual(pendingNarrations(guide, "es"), []);
});

test("completed tracks round trip and retry queues only the remaining stops", () => {
  const guide = emptyGuide("nb");
  guide.translations = { en: { title: "A walk", description: "" } };
  guide.stops = ["one", "two"].map(id => {
    const stop = { ...emptyStop(id), text: "Lytt til elva." };
    return { ...stop, translations: { en: { ...postText(stop), text: "Edited " + id, audio: "" } } };
  });
  const [one, two] = pendingNarrations(guide, "en");
  const localized = applyNarration(guide, "en", one, mp3);
  assert.equal(localized.stops[0].audio, "");
  assert.equal(localized.stops[0].translations?.en.generatedAudio, true);
  assert.equal(localized.stops[0].translations?.en.audio, mp3);
  assert.deepEqual(pendingNarrations(localized, "en"), [two]);

  const original = applyNarration(localized, "nb", pendingNarrations(localized, "nb")[0], mp3);
  assert.equal(original.stops[0].generatedAudio, true);
  assert.deepEqual(original.stops[0].translations, localized.stops[0].translations);
  assert.deepEqual(decodeGuide(encodeGuide(original)), original);
  assert.equal(applyNarration(original, "en", one, "different audio"), original);
  assert.equal(applyNarration(original, "nb", { stopId: "two", text: "An older script" }, mp3), original);
  assert.equal(applyNarration(original, "en", { stopId: "removed", text: one.text }, mp3), original);
});
