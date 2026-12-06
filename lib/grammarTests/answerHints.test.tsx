import assert from "node:assert/strict";
import test from "node:test";
import {renderToStaticMarkup} from "react-dom/server";
import {acceptedReviewFixture,languageDraftFixture,grammarFixture} from "./fixtures";
import {grammarReviewInput,parseGenerated,reviewAccepted,reviewSchema,visibleHintFeedback} from "./generation";
import {grammarLanguageIssues} from "./languageQuality";
import GrammarTestPlayer from "../../components/assessments/GrammarTestPlayer";
import ReadingTestWorksheet from "../../components/assessments/ReadingTestWorksheet";

// Exact first-item prompt/explanation from the rejected real e6c37e3 trial.
function regression(){
  const draft=languageDraftFixture();
  draft.tasks[0]={prompt:"I kantina har Maria ___ lunsj, ellers blir hun sulten i timen.",explanation:"Perfektum: 'har' krever perfektum partisipp (spist)."};
  return parseGenerated(draft,"B1","verb","Skole",12)!;
}

test("the actual explanation-only false rejection passes a scoped no-hint review",()=>{
  const set=regression(),projection=grammarReviewInput(set),item=projection.items[0];
  assert.equal(item.studentVisible.prompt,set.tasks[0].prompt);
  assert.deepEqual(item.studentVisible.options,["spist","spise","spiser"]);
  assert.deepEqual(Object.keys(item.studentVisible).sort(),["instruction","options","prompt"]);
  assert.equal(item.answerMaterial.explanation,set.tasks[0].explanation);
  assert.equal(item.answerMaterial.correctAnswer,"spist");
  assert.equal(item.studentVisible.prompt.includes("spist"),false);
  assert.equal(item.studentVisible.options.includes("spist"),true); // expected option, not a giveaway
  assert.deepEqual(grammarLanguageIssues(set.tasks),[]);
  assert.equal(reviewAccepted(acceptedReviewFixture(set.tasks),set.tasks),true);
});

test("every hint finding needs an exact quote in the pre-submission prompt",()=>{
  const set=regression();set.tasks[0].prompt+=" Tips: Velg formen som slutter på -t.";
  const audit=acceptedReviewFixture(set.tasks);
  audit.items[0].visiblePromptHint={quote:"Velg formen som slutter på -t",reason:"Bare spist blant alternativene slutter på -t."};
  assert.equal(reviewAccepted(audit,set.tasks),false);
  assert.match(visibleHintFeedback(audit,set.tasks),/visible answer hint.*Velg formen som slutter på -t/u);
  // Unknown evidence or a silently completed sentence is an invalid audit;
  // it cannot be silently reinterpreted as a clear task.
  for(const quote of ["Dette sitatet finnes ikke",audit.items[0].completedSentence,""]){
    audit.items[0].visiblePromptHint={quote,reason:"Påstått hint."};
    assert.equal(reviewAccepted(audit,set.tasks),false); // malformed audit fails closed
    assert.match(visibleHintFeedback(audit,set.tasks),/invalid visible-hint audit/u);
    assert.doesNotMatch(visibleHintFeedback(audit,set.tasks),/visible answer hint/u);
  }
});

test("an erroneous hint claim quoting only feedback or an ordinary option is disregarded",()=>{
  const set=regression();
  for(const quote of [set.tasks[0].explanation,"spist","perfektum partisipp"]){
    const audit=acceptedReviewFixture(set.tasks);
    audit.items[0].visiblePromptHint={quote,reason:"Feilaktig påstand om at fasiten er synlig."};
    assert.equal(reviewAccepted(audit,set.tasks),true);
    assert.equal(visibleHintFeedback(audit,set.tasks),"");
    audit.items[0].explanationCorrect=false;
    assert.equal(reviewAccepted(audit,set.tasks),false); // no exemption for a bad explanation
  }
});

test("bounded literal quotes do not match short answers inside other words",()=>{
  const set=regression();set.tasks[0].prompt="I kantina har Maria ___ lunsj ved spisestedet.";
  const audit=acceptedReviewFixture(set.tasks);audit.items[0].visiblePromptHint={quote:"spise",reason:"Alternativet påstås røpet."};
  assert.equal(reviewAccepted(audit,set.tasks),true); // spise is an option, not a quote from spisestedet
  const words=grammarFixture("og_aa");words.tasks[0].prompt="Jeg liker ___ lese på kvelden.";
  const wordAudit=acceptedReviewFixture(words.tasks);wordAudit.items[0].visiblePromptHint={quote:"å",reason:"Fasit påstås røpet."};
  assert.equal(reviewAccepted(wordAudit,words.tasks),true);
  words.tasks[0].prompt+=" Tips: Svaret er å.";
  wordAudit.items[0].completedSentence=words.tasks[0].prompt.replace("___","å");
  assert.equal(reviewAccepted(wordAudit,words.tasks),false); // now actually in the visible prompt
});

test("missing, malformed or punctuation-only evidence cannot approve an audit",()=>{
  const set=regression();
  for(const hint of [undefined,{},false,{quote:"spist"},{quote:"spist",reason:""},{quote:".",reason:"Hint"},{quote:"pis",reason:"Midt i ordet spist"}]){
    const audit=acceptedReviewFixture(set.tasks);Object.assign(audit.items[0],{visiblePromptHint:hint});
    assert.equal(reviewAccepted(audit,set.tasks),false);
  }
});

test("the new scoped hint field is mandatory; a legacy broad boolean cannot approve a set",()=>{
  const set=regression(),audit=acceptedReviewFixture(set.tasks);
  delete (audit.items[0] as Record<string,unknown>).visiblePromptHint;
  Object.assign(audit.items[0],{answerNotRevealed:true});
  assert.equal(reviewAccepted(audit,set.tasks),false);
  const schema=reviewSchema(12).properties.items.items;
  assert.ok(schema.required.includes("visiblePromptHint"));
  assert.ok(!schema.required.includes("answerNotRevealed"));
});

test("allowed answer mentions in feedback do not exempt factual or language defects",()=>{
  const set=regression();
  for(const key of ["explanationCorrect","spellingCorrect","punctuationCorrect","naturalWordOrder"] as const){
    const audit=acceptedReviewFixture(set.tasks);audit.items[0][key]=false;
    assert.equal(reviewAccepted(audit,set.tasks),false,key);
  }
  set.tasks[0].explanation="FØr retting: spist er partisipp.";
  assert.equal(reviewAccepted(acceptedReviewFixture(set.tasks),set.tasks),false);
});

test("twelve-item learner surface exposes feedback only after correction; option stays visible",()=>{
  const set=regression(),answers=Object.fromEntries(set.tasks.map(task=>[task.id,task.correctAnswer]));
  const unanswered=renderToStaticMarkup(<GrammarTestPlayer tasks={set.tasks} answers={{}}/>);
  const filled=renderToStaticMarkup(<GrammarTestPlayer tasks={set.tasks} answers={answers}/>);
  const corrected=renderToStaticMarkup(<GrammarTestPlayer tasks={set.tasks} answers={answers} disabled showResults/>);
  for(const html of [unanswered,filled]){
    assert.equal((html.match(/<select /g)||[]).length,12);
    assert.ok(html.includes('value="spist"')); // a normal answer option must remain available
    assert.ok(!html.includes("Perfektum:"));assert.ok(!html.includes("Riktig svar:"));
  }
  assert.ok(corrected.includes("Perfektum:"));assert.ok(corrected.includes("Riktig svar: spist"));assert.ok(corrected.includes("12 av 12 riktige"));
  const content={...set,sourceText:"",modality:"grammar" as const};
  const pupil=renderToStaticMarkup(<ReadingTestWorksheet content={content} locale="nb" mode="learner"/>);
  const key=renderToStaticMarkup(<ReadingTestWorksheet content={content} locale="nb" mode="key"/>);
  assert.ok(!pupil.includes("Perfektum:"));assert.ok(key.includes("Perfektum:"));
});
