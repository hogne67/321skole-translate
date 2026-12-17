import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide, emptyStop, encodeGuide } from "./guide";
import { updatePostTranslation } from "./localization";
import { applyNarration, pendingNarrations } from "./narration";
import { canReview, markReviews, reconcileReviews, reviewKey } from "./reviews";
import { applyPostTranslation, pendingGuideTranslations } from "./translation";

function fixture() {
  const guide = emptyGuide("nb");
  guide.title = "Unrelated cover";
  guide.description = "Keep this out of post translations";
  guide.stops = [
    { ...emptyStop("one"), title: "Avisgutten", text: "Se på figuren." },
    { ...emptyStop("two"), title: "Ålesund", text: "Se på husene." },
    emptyStop("blank"),
  ];
  return updatePostTranslation(guide, "one", "en", { title: "Edited title", audio: "data:audio/mpeg;base64,SUQz" });
}

test("stop batches omit the cover, skip blank stops and fill only missing fields per language", () => {
  const guide = fixture();
  assert.deepEqual(pendingGuideTranslations(guide, "nb", "posts"), []);
  const [batch] = pendingGuideTranslations(guide, "en", "posts");
  assert.deepEqual(batch.heading, { title: "", description: "" });
  assert.deepEqual(batch.stops.map(item => item.id), ["one", "two"]);
  assert.equal(batch.stops[0].text.title, "");
  assert.equal(pendingGuideTranslations(guide, "it", "posts")[0].stops[0].text.title, "Avisgutten");
  const after = applyPostTranslation(guide, "one", "en", batch.stops[0].text, { ...batch.stops[0].text, text: "Look." });
  assert.equal(after.stops[0].translations?.en.title, "Edited title");
  assert.equal(after.stops[0].translations?.en.audio, guide.stops[0].translations?.en.audio);
  assert.deepEqual(pendingGuideTranslations(after, "en", "posts")[0].stops.map(item => item.id), ["two"]);
  assert.deepEqual(after.translations?.en, { title: "", description: "" });
});

test("reviews follow stable IDs, ignore blank or incomplete translations and stay out of the export", () => {
  const guide = fixture();
  assert.equal(canReview(guide.stops[0], "en"), false);
  const filled = updatePostTranslation(guide, "one", "en", { text: "Look." });
  const marked = markReviews({}, filled.stops, "en", true);
  const key = reviewKey(filled.stops[0], "en");
  assert.deepEqual(marked, { [key]: "reviewed" });
  const moved = { ...filled, stops: [...filled.stops].reverse() };
  assert.deepEqual(reconcileReviews(filled, moved, marked), marked);
  assert.deepEqual(reconcileReviews(moved, { ...moved, stops: moved.stops.slice(0, 2) }, marked), {});
  assert.deepEqual(markReviews(marked, moved.stops, "en", false), {});
  assert.ok(!encodeGuide(filled).includes("reviewed"));
});

test("editing an original flags all its translations until checked again", () => {
  const guide = updatePostTranslation(fixture(), "one", "en", { text: "Look." });
  const before = updatePostTranslation(guide, "one", "it", { title: "Avisgutten", text: "Guarda." });
  const marked = markReviews({}, before.stops, "en", true);
  const after = { ...before, stops: before.stops.map(stop => ({ ...stop, text: "Ny tekst" })) };
  const changed = reconcileReviews(before, after, marked);
  assert.equal(changed[reviewKey(after.stops[0], "it")], "changed");
  assert.equal(changed[reviewKey(after.stops[0], "en")], "changed");
  assert.equal(markReviews(changed, after.stops, "en", true)[reviewKey(after.stops[0], "en")], "reviewed");
});

test("only edited AI scripts lose their track, title edits preserve it and recordings survive", () => {
  let guide = updatePostTranslation(fixture(), "one", "en", { text: "Look." });
  guide = updatePostTranslation(guide, "two", "en", { title: "Ålesund", text: "Houses." });
  const pending = pendingNarrations(guide, "en");
  assert.deepEqual(pending, [{ stopId: "two", text: "Houses." }]);
  const marked = markReviews({}, guide.stops, "en", true);
  const narrated = applyNarration(guide, "en", pending[0], "data:audio/mpeg;base64,SUQz");
  assert.deepEqual(reconcileReviews(guide, narrated, marked), marked);
  const retitled = updatePostTranslation(narrated, "two", "en", { title: "Houses" });
  assert.equal(pendingNarrations(retitled, "en").length, 0);
  const edited = updatePostTranslation(retitled, "two", "en", { text: "Houses here." });
  const final = updatePostTranslation(edited, "one", "en", { text: "Look again." });
  assert.deepEqual(pendingNarrations(final, "en"), [{ stopId: "two", text: "Houses here." }]);
  assert.deepEqual(reconcileReviews(narrated, final, marked), {});
  assert.equal(final.stops[0].translations?.en.audio, guide.stops[0].translations?.en.audio);
});
