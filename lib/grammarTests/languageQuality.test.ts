import assert from "node:assert/strict";
import test from "node:test";
import {acceptedReviewFixture,languageDraftFixture} from "./fixtures";
import {parseGenerated,reviewAccepted,reviewSchema} from "./generation";
import {grammarLanguageIssues} from "./languageQuality";
import {createPracticeWorksheet} from "./practice";
import {DEFAULT_PRACTICE_SELECTION,PRACTICE_TOPICS} from "./catalog";

const corrected=()=>parseGenerated(languageDraftFixture(),"B1","verb","Skole",12)!;

test("FØr is rejected in context and explanations even when a model marks everything correct",()=>{
  for(const field of ["prompt","explanation"] as const){
    const set=corrected();set.tasks[4][field]="FØr timen begynte, hadde Nina allerede ___ juice.";
    assert.deepEqual(grammarLanguageIssues(set.tasks).map(issue=>issue.code),["capitalization"]);
    assert.equal(reviewAccepted(acceptedReviewFixture(set.tasks),set.tasks),false);
  }
});
test("the repeated sett from the actual generated draft cannot leak the missing verb form",()=>{
  const set=corrected();set.tasks[6].prompt="Vi har aldri før sett noen så engasjert i prosjektet, men i dag har vi ___ noe spesielt.";
  assert.deepEqual(grammarLanguageIssues(set.tasks).map(issue=>issue.code),["answer_revealed"]);
  assert.equal(reviewAccepted(acceptedReviewFixture(set.tasks),set.tasks),false);
});
test("repeated noun answers are rejected as complete words, not as parts of other words",()=>{
  const set=createPracticeWorksheet({...DEFAULT_PRACTICE_SELECTION,area:"grammar",focus:"noun"})!;
  set.tasks[0].prompt="Utenfor står biler, og vi ser to ___.";assert.equal(grammarLanguageIssues(set.tasks)[0]?.code,"answer_revealed");
  set.tasks[0].prompt="Det står to ___ utenfor bilverkstedet.";assert.deepEqual(grammarLanguageIssues(set.tasks),[]);
});
test("natural word order is independent of a unique correct verb form",()=>{
  const set=corrected();set.tasks[0].prompt="I kantina har Maria ___ allerede lunsj.";
  const review=acceptedReviewFixture(set.tasks);review.items[0].naturalWordOrder=false;review.items[0].reason="Allerede står unaturlig mellom partisippet og objektet.";
  assert.equal(review.items[0].uniqueAnswer,true);assert.equal(review.items[0].correctKey,true);assert.equal(reviewAccepted(review,set.tasks),false);
});
test("a reviewer cannot approve its own silently repaired version of a defective sentence",()=>{
  const set=corrected();set.tasks[0].prompt="I kantina har Maria ___ allerede lunsj.";
  const review=acceptedReviewFixture(set.tasks);review.items[0].completedSentence="I kantina har Maria allerede spist lunsj.";
  assert.equal(reviewAccepted(review,set.tasks),false);
});
test("missing language flags, exact sentence evidence or a false spelling check reject the draft",()=>{
  const tasks=corrected().tasks;
  for(const key of ["spellingCorrect","naturalWordOrder","punctuationCorrect","answerNotRevealed","completedSentence"]){
    const review=acceptedReviewFixture(tasks);delete (review.items[0] as Record<string,unknown>)[key];assert.equal(reviewAccepted(review,tasks),false);
  }
  const review=acceptedReviewFixture(tasks);review.items[0].spellingCorrect=false;assert.equal(reviewAccepted(review,tasks),false);
  const schema=reviewSchema(12).properties.items.items;for(const key of ["naturalWordOrder","spellingCorrect","punctuationCorrect","answerNotRevealed","completedSentence"])assert.ok(schema.required.includes(key));
});
test("ordinary case, legitimate brands and acronyms, recurring function words and repaired sentences pass",()=>{
  const tasks=corrected().tasks;tasks[2].prompt="Ved NTNU kan vi ___ med en iPad.";
  assert.deepEqual(grammarLanguageIssues(tasks),[]);assert.equal(reviewAccepted(acceptedReviewFixture(tasks),tasks),true);
  tasks[0].prompt="Maria har ___ lunsj allerede.";assert.equal(reviewAccepted(acceptedReviewFixture(tasks),tasks),true);
  for(const topic of PRACTICE_TOPICS){const set=createPracticeWorksheet({...DEFAULT_PRACTICE_SELECTION,area:topic.area,focus:topic.id})!;assert.deepEqual(grammarLanguageIssues(set.tasks),[]);}
  const set=createPracticeWorksheet({...DEFAULT_PRACTICE_SELECTION,focus:"og_aa"})!;set.tasks[0].prompt="Jeg liker ___ lese og drikke te.";assert.deepEqual(grammarLanguageIssues(set.tasks),[]);
});
