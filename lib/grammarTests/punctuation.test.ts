import assert from "node:assert/strict";
import test from "node:test";
import {acceptedReviewFixture,languageDraftFixture} from "./fixtures";
import {parseGenerated,reviewAccepted,reviewSchema} from "./generation";
import {grammarLanguageIssues} from "./languageQuality";
import {parseGrammarTest} from "./types";

function worksheet(prompt:string){const set=parseGenerated(languageDraftFixture(),"B1","verb","Skole",12)!;set.tasks[5].prompt=prompt;return set;}
const defective="Vi må ___ til timen nå ellers blir vi forsinket.";
const corrected="Vi må ___ til timen nå, ellers blir vi forsinket.";

test("the actual missing-comma regression is rejected even if the reviewer overlooks punctuation",()=>{
  const set=worksheet(defective),audit=acceptedReviewFixture(set.tasks);
  assert.equal(audit.items[5].punctuationCorrect,true);
  const issues=grammarLanguageIssues(set.tasks);assert.deepEqual(issues.map(({taskId,code})=>({taskId,code})),[{taskId:"grammar-6",code:"punctuation"}]);assert.match(issues[0].reason,/komma foran «ellers»/u);
  assert.equal(reviewAccepted(audit,set.tasks),false);
});
test("the exact corrected sentence passes the local gate and a complete positive audit",()=>{
  const set=worksheet(corrected);assert.deepEqual(grammarLanguageIssues(set.tasks),[]);assert.equal(reviewAccepted(acceptedReviewFixture(set.tasks),set.tasks),true);
});
test("ordinary ellers and explicit clause boundaries do not trigger the narrow rule",()=>{
  for(const prompt of [
    "Vi må ___ nå, og det går ellers bra.",
    "Hvis vi må ___ nå, blir vi ellers forsinket.",
    "Vi må ___ til timen nå. Ellers blir vi forsinket.",
    "Vi må ___ til timen nå; ellers blir vi forsinket.",
    "Ellers blir vi forsinket, så vi må ___ nå.",
  ]){const set=worksheet(prompt);assert.deepEqual(grammarLanguageIssues(set.tasks),[],prompt);assert.equal(reviewAccepted(acceptedReviewFixture(set.tasks),set.tasks),true,prompt);}
  const set=worksheet("Det går ellers bra.");assert.deepEqual(grammarLanguageIssues(set.tasks),[]);
});
test("the local regression guard tolerates case/whitespace changes without requiring commas before every ellers",()=>{
  const set=worksheet("Vi må ___ nå\nellers blir vi forsinket.");assert.equal(grammarLanguageIssues(set.tasks)[0]?.code,"punctuation");
  set.tasks[5].prompt="Vi må ___ nå ellers blir dere forsinkede.";assert.equal(grammarLanguageIssues(set.tasks)[0]?.code,"punctuation");
  set.tasks[5].prompt="Vi må ___ nå, ellers blir dere forsinkede.";assert.deepEqual(grammarLanguageIssues(set.tasks),[]);
});
test("direct and quoted questions are not mistaken for declarative consequence clauses",()=>{
  for(const prompt of [
    "Hvor ellers blir vi forsinket?",
    "Læreren spør: «Hvor ellers blir vi forsinket?»",
    "Vi må svare på spørsmålet «Hvor ellers blir vi forsinket?»",
    "Vi må vite hvor ellers blir vi forsinket?",
    "Vi må vurdere hvem som ellers blir forsinket.",
  ])assert.deepEqual(grammarLanguageIssues(worksheet(prompt).tasks),[],prompt);
});
test("punctuation is independently mandatory, and a silently added comma cannot approve the old prompt",()=>{
  const set=worksheet(corrected),missing=acceptedReviewFixture(set.tasks);delete (missing.items[5] as Record<string,unknown>).punctuationCorrect;assert.equal(reviewAccepted(missing,set.tasks),false);
  const failed=acceptedReviewFixture(set.tasks);failed.items[5].punctuationCorrect=false;assert.equal(reviewAccepted(failed,set.tasks),false);
  const bad=worksheet(defective),rewritten=acceptedReviewFixture(bad.tasks);rewritten.items[5].completedSentence=corrected.replace("___","gå");assert.equal(reviewAccepted(rewritten,bad.tasks),false);
  assert.ok(reviewSchema(12).properties.items.items.required.includes("punctuationCorrect"));
});
test("existing saved/manual worksheet parsing remains unchanged despite the generation-only gate",()=>{
  const set=worksheet(defective);assert.deepEqual(parseGrammarTest(set),set);assert.equal(reviewAccepted(acceptedReviewFixture(set.tasks),set.tasks),false);
});
