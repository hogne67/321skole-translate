import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { publicLocales } from "./navigation";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
type Reading = { title: string; paragraphs: string[]; questions: string[] };
type Copy = { examples: Record<string, { short: Reading; long: Reading }> };
const dictionaries = publicLocales.map(locale => ({
  locale: locale.code,
  copy: JSON.parse(readFileSync(path.join(root, "messages", locale.code, "parentsLanding.json"), "utf8")).parentsLanding as Copy,
}));

function stringPaths(value: unknown, prefix = ""): string[] {
  if (typeof value === "string") {
    assert.ok(value.trim(), `Empty translation at ${prefix}`);
    return [prefix];
  }
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => stringPaths(child, `${prefix}.${key}`));
}

test("the complete Parents page and its demos are translated in every public locale", () => {
  const expected = stringPaths(dictionaries[0].copy).sort();
  for (const { locale, copy } of dictionaries) assert.deepEqual(stringPaths(copy).sort(), expected, locale);
});

for (const { locale, copy } of dictionaries) {
  test(`${locale}: every interest has complete examples and a genuinely longer reading option`, () => {
    assert.equal(Object.keys(copy.examples).length, 3);
    for (const [topic, examples] of Object.entries(copy.examples)) {
      for (const example of [examples.short, examples.long]) {
        assert.ok(example.title.trim(), topic);
        assert.ok(example.paragraphs.length >= 2, topic);
        assert.equal(example.questions.length, 3, topic);
        assert.equal(new Set(example.questions).size, 3, topic);
      }
      assert.ok(examples.long.paragraphs.join(" ").length > examples.short.paragraphs.join(" ").length, topic);
      assert.notEqual(examples.long.title, examples.short.title, topic);
    }
  });
}
