import assert from "node:assert/strict";
import { test } from "node:test";
import { cloudRectsOverlap, layoutWordCloud, wordCloudTone, type CloudLayout } from "./wordCloudLayout";

const measure = (word: string, size: number) => [...word].length * size * .54;
function assertReadableLayout(layout: CloudLayout) {
  for (const item of layout.items) {
    assert.ok(item.x - item.width / 2 >= 9.99, "word exceeds the left edge");
    assert.ok(item.y - item.height / 2 >= 9.99, "word exceeds the top edge");
    assert.ok(item.x + item.width / 2 <= layout.width - 9.99, "word exceeds the right edge");
    assert.ok(item.y + item.height / 2 <= layout.height - 9.99, "word exceeds the bottom edge");
    assert.ok(Number.isFinite(item.fontSize) && item.fontSize >= 8);
    for (const other of layout.items) if (item.word !== other.word) assert.equal(cloudRectsOverlap(item, other, 5.99), false, "words overlap");
  }
}

test("a full classroom cloud fits without overlapping and emphasises frequent responses", () => {
  const words = Array.from({length: 40}, (_, i) => ({ word: "Tanke" + i, count: 40 - i }));
  const layout = layoutWordCloud(words, 1200, 660, measure);
  assert.equal(layout.items.length, 40);
  assertReadableLayout(layout);
  const largest = layout.items.find(item => item.word === "Tanke0")!;
  const smallest = layout.items.find(item => item.word === "Tanke39")!;
  assert.ok(largest.fontSize > smallest.fontSize * 2);
});

test("long words and different writing systems stay inside a narrow display", () => {
  const words = [{ word: "Kunnskapsutviklingsmuligheter", count: 20 }, { word: "التعاون", count: 12 }, { word: "创造力", count: 8 }, { word: "Possibilidades", count: 4 }, { word: "idé", count: 2 }];
  const layout = layoutWordCloud(words, 280, 360, measure);
  assert.equal(layout.items.length, words.length);
  assertReadableLayout(layout);
});

test("unchanged words keep their positions when one new response is added", () => {
  const words = [{ word: "Fantasi", count: 18 }, { word: "Lære", count: 7 }, { word: "Sammen", count: 4 }];
  const first = layoutWordCloud(words, 1000, 600, measure);
  const anchors = Object.fromEntries(first.items.map(item => [item.word, { x: item.x / first.width, y: item.y / first.height }]));
  const next = layoutWordCloud([...words, {word:"Leke", count:4}], 1000, 600, measure, anchors);
  assertReadableLayout(next);
  for (const item of first.items) {
    const retained = next.items.find(other => other.word === item.word)!;
    assert.ok(Math.abs(retained.x - item.x) < 0.001);
    assert.ok(Math.abs(retained.y - item.y) < 0.001);
  }
});

test("equal response counts do not invent differences in emphasis", () => {
  const layout = layoutWordCloud([{word:"One",count:1},{word:"Two",count:1},{word:"Six",count:1}], 900, 500, measure);
  assert.equal(new Set(layout.items.map(item => item.fontSize)).size, 1);
  assertReadableLayout(layout);
});

test("a crowded small screen reports unplaced words instead of clipping or overlapping them", () => {
  const words = Array.from({length:42}, (_, i) => ({word:"Et veldig langt svar nummer " + i,count:1}));
  const layout = layoutWordCloud(words, 240, 220, measure);
  assertReadableLayout(layout);
  assert.equal(layout.items.length + layout.omitted, words.length);
  assert.ok(layout.items.length > 0);
});

test("unmeasured viewports, invalid responses and colours are deterministic", () => {
  assert.deepEqual(layoutWordCloud([{word:"Ready",count:1}],0,0,measure).items,[]);
  const layout = layoutWordCloud([{word:"",count:2},{word:"Bad",count:NaN},{word:"Good",count:1}],600,400,measure);
  assert.equal(layout.items.length,1);
  assert.equal(layout.items[0].word,"Good");
  assert.equal(wordCloudTone("Fantasi"),wordCloudTone("Fantasi"));
  assert.ok(wordCloudTone("Fantasi") >= 0 && wordCloudTone("Fantasi") < 6);
});
