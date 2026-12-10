import assert from "node:assert/strict";
import test from "node:test";
import { completeSort, exampleSortResponses, prepareSortActivity, sortDistribution } from "./sortTogether";

const draft = { title: "  Hva tenker dere?  ", groups: ["Fakta", "Mening"], cards: "Sola er en stjerne.\nSommeren er best.\n\nVann fryser.\nJobb sammen." };
const activity = prepareSortActivity(draft).activity!;

test("teacher input trims whitespace and gives duplicate card labels distinct identities", () => {
  const result = prepareSortActivity({ ...draft, cards: " et kort \r\net kort" });
  assert.equal(result.activity?.title, "Hva tenker dere?");
  assert.equal(result.activity?.cards.length, 2);
  assert.notEqual(result.activity?.cards[0].id, result.activity?.cards[1].id);
});

test("empty, oversized or ambiguous group configurations are rejected", () => {
  for (const groups of [["Fakta"], ["Fakta", " fakta "], ["A", ""], ["A", "B", "C", "D", "E"]]) assert.equal(prepareSortActivity({ ...draft, groups }).error, "groups");
  assert.equal(prepareSortActivity({ ...draft, title: " " }).error, "title");
  assert.equal(prepareSortActivity({ ...draft, cards: "bare ett" }).error, "cards");
  assert.equal(prepareSortActivity({ ...draft, cards: Array(13).fill("kort").join("\n") }).error, "cards");
});

test("submission requires every card in one of the current groups", () => {
  const answers = Object.fromEntries(activity.cards.map(card => [card.id, activity.groups[0].id]));
  assert.equal(completeSort(activity, answers), true);
  assert.equal(completeSort(activity, { ...answers, "card-0": "removed-group" }), false);
  delete answers["card-1"];
  assert.equal(completeSort(activity, answers), false);
});

test("class distribution ignores missing or unknown placements and handles an empty round", () => {
  const response = [{ id: "one", answers: { "card-0": "group-0" } }, { id: "two", answers: { "card-0": "unknown" } }];
  assert.deepEqual(sortDistribution(activity, response, "card-0").groups.map(group => [group.count, group.percent]), [[1, 100], [0, 0]]);
  assert.equal(sortDistribution(activity, [], "card-0").total, 0);
});

test("preview answers are complete for two to four groups and retain both rounds for comparison", () => {
  for (const groups of [["A", "B"], ["A", "B", "C"], ["A", "B", "C", "D"]]) {
    const current = prepareSortActivity({ ...draft, groups }).activity!;
    const first = exampleSortResponses(current, 1);
    const snapshot = JSON.stringify(first);
    const second = exampleSortResponses(current, 2);
    assert.equal(first.length, 12);
    assert.ok([...first, ...second].every(response => completeSort(current, response.answers)));
    assert.equal(sortDistribution(current, first, "card-3").groups[0].count, 6);
    assert.equal(Math.max(...sortDistribution(current, second, "card-3").groups.map(group => group.count)), 11);
    assert.equal(JSON.stringify(first), snapshot);
  }
});
