import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../../../app/api/generate-probability-worksheet/route";
import { DEFAULT_PROBABILITY_SETTINGS, sanitizeProbabilityWorksheet } from "./worksheet";
test("generation API returns a validated sheet and rejects invalid input", async () => {
  const request = (body: string) => new Request("http://localhost/api/generate-probability-worksheet", { method: "POST", headers: { "Content-Type": "application/json" }, body });
  const response = await POST(request(JSON.stringify({ settings: DEFAULT_PROBABILITY_SETTINGS, language: "nb", showAnswerKey: false })));
  assert.equal(response.status, 200);
  const data = await response.json(); const sheet = sanitizeProbabilityWorksheet(data.worksheet);
  assert.ok(sheet); assert.equal(sheet.tasks.length, 6); assert.equal(sheet.showAnswerKey, false);
  for (const body of ["{", "null", "[]", "{}", JSON.stringify({ settings: { ...DEFAULT_PROBABILITY_SETTINGS, taskCount: 100000 } })]) assert.equal((await POST(request(body))).status, 400);
});
