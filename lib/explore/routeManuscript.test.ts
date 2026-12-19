import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide } from "./guide";
import { DEFAULT_EXPLORE_PLAN, parseExploreGeneration, readExploreGenerationResult, restoreExplorePlan } from "./generation";
import { exploreGenerationPrompt } from "./generationPrompt";
import { applyReviewedDraft, readManuscripts } from "./routeManuscript";
import { publicationDocument } from "./libraryTours";

const stops = Array.from({ length: 5 }, (_, i) => ({ id: "s-" + i, title: "Post " + i, facts: "Fakta " + i }));
const input = { mode: "manuscripts", topic: "Spor", place: "Ålesund", level: "A2", words: 80, notes: "",
  language: "nb", categories: ["nature"], stops, offset: 0 };
const drafts = stops.map(stop => ({ id: stop.id, kind: "draw" as const, text: "Se på sporet.", task: "Tegn sporet." }));

test("fixed stops supply route context to each batch and every result must match the requested IDs", () => {
  const first = parseExploreGeneration(input);
  assert(first?.mode === "manuscripts");
  const context = JSON.parse(exploreGenerationPrompt(first)[1].content);
  assert.deepEqual(context.route, stops);
  assert.deepEqual(context.requestedIds, stops.slice(0, 4).map(s => s.id));
  assert.deepEqual(readExploreGenerationResult({ stops: drafts.slice(0, 4).reverse() }, first), drafts.slice(0, 4));
  const last = parseExploreGeneration({ ...input, offset: 4 });
  assert(last?.mode === "manuscripts");
  assert.deepEqual(readExploreGenerationResult({ stops: [drafts[4]] }, last), [drafts[4]]);
  for (const output of [[drafts[0]], [drafts[4], ...drafts.slice(1,4)], [drafts[1], ...drafts.slice(1,4)]]) {
    assert.equal(readExploreGenerationResult({ stops: output }, first), null);
  }
  assert.equal(readManuscripts({ stops: [{ ...drafts[4], task: "" }] }, [stops[4]]), null);
  for (const invalid of [{ offset: 5 }, { stops: [] }, { stops: [stops[0], stops[0]] },
    { stops: [{ ...stops[0], title: " " }] }, { stops: [{ ...stops[0], facts: "x".repeat(651) }] }]) {
    assert.equal(parseExploreGeneration({ ...input, ...invalid }), null);
  }
});

test("reviewed suggestions preserve the chosen stop, legacy questions and recordings", () => {
  const stop = { ...emptyGuide("nb").stops[0], id: stops[0].id, title: "Avisgutten", text: "Mitt manus",
    audio: "data:audio/wav;base64,AAAA", point: { lat: 62, lng: 6 }, clue: "Min gåte", answer: "Mitt svar" };
  const item = { ...drafts[0], useText: false, useTask: true };
  const next = applyReviewedDraft(stop, item);
  assert.equal(next.title, stop.title);
  assert.deepEqual(next.point, stop.point);
  assert.equal(next.text, stop.text);
  assert.equal(next.audio, stop.audio);
  assert.deepEqual(next.tasks?.map(t => t.prompt), ["Min gåte", "Tegn sporet."]);
  assert.deepEqual(applyReviewedDraft(next, item), next);
  const edited = applyReviewedDraft({ ...next, generatedAudio: true }, { ...item, useText: true, useTask: false });
  assert.equal(edited.text, item.text);
  assert.equal(edited.audio, "");
  assert.deepEqual(edited.tasks, next.tasks);
  assert.equal(applyReviewedDraft(stop, { ...item, id: "other" }), stop);
});

test("per-stop facts survive private planning and stay out of library copies", () => {
  const plan = restoreExplorePlan({ stopFacts: { start: "To spor", empty: " ", "bad id": "X" } });
  assert.deepEqual(plan.stopFacts, { start: "To spor" });
  const guide = emptyGuide("nb"); guide.title = "Test"; guide.stops[0].title = "Start"; guide.stops[0].text = "Lytt.";
  assert.deepEqual(publicationDocument({ guide, plan, reviews: {}, languages: [] }).plan, DEFAULT_EXPLORE_PLAN);
});
