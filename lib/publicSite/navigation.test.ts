import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { isPublicNavigationCurrent, publicLocales, publicNavigation, publicPath } from "./navigation";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const site = path.join(root, "app/[locale]/(site)");

test("existing public URLs remain available under the shared site layout", () => {
  const routes = ["", "for/parents", "for/students", "skoler", "skoler/bestilling", "pricing", "about", "contact", "privacy", "terms", "sales-terms", "courses", "courses/[slug]", "apply/321school-partner", "school/trust", "school/privacy", "school/dpa", "school/feide", "school/data-rights", "school/subprocessors", "school/ai-guidelines"];
  for (const route of routes) assert.ok(existsSync(path.join(site, route, "page.tsx")), route || "/");
  for (const route of ["student", "parent", "teacher", "join", "school/accept", "child", "login", "share"]) {
    assert.equal(existsSync(path.join(site, route)), false, `Application/session flow stays outside public layout: ${route}`);
  }
});

test("all menu destinations resolve to existing public pages and sections", () => {
  for (const item of publicNavigation) {
    const [route, anchor] = item.path.split("#");
    const page = path.join(site, route.replace(/^\//, ""), "page.tsx");
    assert.ok(existsSync(page), item.path);
    if (anchor) assert.ok(readFileSync(page, "utf8").includes(`id="${anchor}"`), item.path);
  }
});

test("every locale supplies the same complete public navigation vocabulary", () => {
  const messages = publicLocales.map(locale => JSON.parse(readFileSync(path.join(root, "messages", locale.code, "publicSite.json"), "utf8")).publicSite as Record<string, string>);
  for (const dictionary of messages) {
    assert.deepEqual(Object.keys(dictionary).sort(), Object.keys(messages[0]).sort());
    for (const key of [...publicNavigation.map(item => item.key), "login", "openPlatform", "openMenu", "closeMenu", "skipToContent", "language"]) {
      assert.ok(dictionary[key]?.trim(), key);
    }
  }
});

test("language switching preserves the complete nested public route", () => {
  for (const locale of publicLocales) {
    assert.equal(publicPath(`/${locale.code}`, locale.code), "/");
    assert.equal(publicPath(`/${locale.code}/school/data-rights`, locale.code), "/school/data-rights");
    assert.equal(publicPath(`/${locale.code}/skoler/bestilling`, locale.code), "/skoler/bestilling");
  }
  assert.equal(publicPath("/nb-other/privacy", "nb"), "/nb-other/privacy");
});

test("nested school and Trust pages keep their relevant navigation section", () => {
  assert.equal(isPublicNavigationCurrent("parents", "/for/parents"), true);
  assert.equal(isPublicNavigationCurrent("students", "/for/students"), true);
  assert.equal(isPublicNavigationCurrent("students", "/student"), false);
  assert.equal(isPublicNavigationCurrent("parents", "/parent"), false);
  assert.equal(isPublicNavigationCurrent("schools", "/skoler/bestilling"), true);
  assert.equal(isPublicNavigationCurrent("trust", "/school/dpa"), true);
  assert.equal(isPublicNavigationCurrent("trust", "/privacy"), true);
  assert.equal(isPublicNavigationCurrent("schools", "/school/trust"), false);
  for (const item of publicNavigation) assert.equal(isPublicNavigationCurrent(item.key, "/"), false);
});
