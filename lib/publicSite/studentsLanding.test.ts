import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { publicLocales } from "./navigation";
import { studentEntryLinks } from "./studentEntryLinks";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
type Copy = { practice: { passage: string; choices: string[]; words: { word: string; meaning: string }[] }; session: { steps: { title: string; text: string }[] } };
const dictionaries = publicLocales.map(locale => ({ locale: locale.code, copy: JSON.parse(readFileSync(path.join(root, "messages", locale.code, "studentsLanding.json"), "utf8")).studentsLanding as Copy }));
function paths(value: unknown, prefix = ""): string[] {
  if (typeof value === "string") { assert.ok(value.trim(), prefix); return [prefix]; }
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => paths(child, `${prefix}.${key}`));
}

test("the complete public Student page is translated in every supported locale", () => {
  for (const { locale, copy } of dictionaries) assert.deepEqual(paths(copy).sort(), paths(dictionaries[0].copy).sort(), locale);
});

for (const { locale, copy } of dictionaries) test(`${locale}: the demo answer and word help are grounded in the visible passage`, () => {
  assert.equal(copy.practice.choices.length, 3);
  assert.equal(new Set(copy.practice.choices).size, 3);
  assert.ok(copy.practice.passage.toLocaleLowerCase(locale).includes(copy.practice.choices[0].toLocaleLowerCase(locale)));
  for (const item of copy.practice.words) assert.ok(copy.practice.passage.toLocaleLowerCase(locale).includes(item.word.toLocaleLowerCase(locale)), item.word);
  assert.equal(copy.session.steps.length, 3);
});

test("public start links reuse the existing student entry points without activating or assigning access", () => {
  for (const { code } of publicLocales) {
    const links = studentEntryLinks(code);
    const room = new URL(links.code, "https://example.test");
    assert.equal(room.pathname, `/${code}/join`);
    assert.equal(room.search, "?method=code");
    for (const [key, href] of Object.entries({ account: links.account, selfStudy: links.selfStudy })) {
      const url = new URL(href, "https://example.test");
      assert.equal(url.pathname, `/${code}/login`);
      assert.equal(url.searchParams.get("next"), `/${code}/student`);
      assert.equal(url.searchParams.get("mode"), key === "selfStudy" ? "signup" : null);
      assert.deepEqual([...url.searchParams.keys()].sort(), key === "selfStudy" ? ["mode", "next"] : ["next"]);
    }
  }
});
