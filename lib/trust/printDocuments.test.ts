import assert from "node:assert/strict";
import test from "node:test";
import { europeanAiProfile } from "./europeanAiProfile";
import { trustOverviewContent } from "./overviewContent";
import { translated } from "./schoolFacts";
import { generalPrivacyContent, schoolAiContent, schoolDataRightsContent, schoolDpaContent, schoolPrivacyContent, schoolSubprocessorsContent } from "./schoolContent";
import { trustDocumentUrl, trustPrintDocuments, trustReportSummaries } from "./printDocuments";

for (const locale of ["nb", "en", "pt"]) {
  test(`${locale}: the proposed Azure profile belongs to Annex C and the audio lifecycle to Annex D`, () => {
    const sections = schoolDpaContent(locale).sections;
    const annexC = sections.find(section => section.id === "annex-c")!;
    const annexD = sections.find(section => section.id === "annex-d")!;
    const localize = (value: Parameters<typeof translated>[1]) => translated(locale, value);
    const {
      agreement, speech, speechGeography, speechRetention, speechSupport,
      speechTrial, text, textTrial, approval, retentionReference, retention,
    } = europeanAiProfile;

    for (const point of [
      agreement, speech, speechGeography, speechRetention, speechSupport,
      speechTrial, text, textTrial, approval, retentionReference,
    ]) {
      assert.ok(annexC.points.includes(localize(point)));
    }
    assert.ok(annexD.points.includes(localize(retention)));
    assert.match(trustOverviewContent(locale).ai.regionalProfile, /Pernille.*Azure Speech S0.*Spaces/);

    const vendors = schoolSubprocessorsContent(locale);
    assert.ok(vendors.notes.includes(localize(agreement)));
    assert.ok(vendors.vendors.some(vendor => vendor.location === localize(speech) && vendor.status === localize(speechTrial)));
    assert.ok(vendors.vendors.some(vendor => vendor.location === localize(text) && vendor.status === localize(textTrial)));
  });
  test(`${locale}: complete package retains seven document areas and all four DPA annexes`, () => {
    const documents = trustPrintDocuments(locale);
    assert.deepEqual(documents.map(item => item.id), ["school-privacy", "dpa", "providers", "rights", "ai", "privacy", "features"]);
    assert.deepEqual(documents.find(item => item.id === "dpa")!.sections.filter(item => item.id?.startsWith("annex-")).map(item => item.id), ["annex-a", "annex-b", "annex-c", "annex-d"]);
  });
  test(`${locale}: full text preserves source paragraphs and points rather than summaries alone`, () => {
    const documents = trustPrintDocuments(locale);
    const factories = { "school-privacy": schoolPrivacyContent(locale), dpa: schoolDpaContent(locale), rights: schoolDataRightsContent(locale), ai: schoolAiContent(locale) };
    for (const [id, source] of Object.entries(factories)) {
      const doc = documents.find(item => item.id === id)!;
      const text = doc.sections.flatMap(item => [...item.paragraphs, ...item.points]);
      for (const section of source.sections) for (const value of [section.body, ...section.points]) assert.ok(text.includes(value), `${id} omitted source text`);
    }
    const general = documents.find(item => item.id === "privacy")!.sections.flatMap(item => [...item.paragraphs, ...item.points]);
    for (const section of generalPrivacyContent(locale).sections) for (const value of [section.text, ...section.points]) assert.ok(general.includes(value), "General privacy omitted source text");
    const vendors = documents.find(item => item.id === "providers")!.sections;
    for (const source of schoolSubprocessorsContent(locale).vendors) {
      const text = vendors.find(item => item.title === source.name)!.paragraphs.join("\n");
      for (const value of [source.purpose, source.data, source.location, source.status]) assert.ok(text.includes(value), `Missing vendor field: ${source.name}`);
    }
  });
  test(`${locale}: short report retains the six required topics with at most two supporting points`, () => {
    const summaries = trustReportSummaries(locale);
    assert.deepEqual(summaries.map(item => item.id), ["privacy", "dpa", "data", "storage", "purpose", "feide"]);
    for (const summary of summaries) assert.ok(summary.summary && summary.points.length >= 1 && summary.points.length <= 2 && summary.links.length > 0);
    assert.ok(summaries.find(item => item.id === "purpose")!.points.includes(schoolAiContent(locale).noticeText));
  });
  test(`${locale}: document links use the public origin and preserve document fragments`, () => {
    assert.equal(trustDocumentUrl(locale, "/school/dpa#annex-c"), `https://321school.com/${locale}/school/dpa#annex-c`);
    for (const doc of trustPrintDocuments(locale)) assert.ok(trustDocumentUrl(locale, doc.path).startsWith(`https://321school.com/${locale}/`));
  });
}
test("Print links reject external and protocol-relative input", () => {
  for (const path of ["https://example.invalid", "//example.invalid", "javascript:alert(1)"]) assert.throws(() => trustDocumentUrl("nb", path));
});
