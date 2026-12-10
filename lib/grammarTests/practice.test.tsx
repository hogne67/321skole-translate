import assert from "node:assert/strict";
import test from "node:test";
import {load} from "cheerio";
import GrammarPracticeControls from "../../components/assessments/GrammarPracticeControls";
import {renderToStaticMarkup} from "react-dom/server";
import {createOgAaPractice,createPracticeWorksheet} from "./practice";
import {PRACTICE_LEVELS,DEFAULT_PRACTICE_SELECTION,PRACTICE_LANGUAGES,PRACTICE_TOPICS,GRAMMAR_PRACTICE_HREF} from "./catalog";
import {GRAMMAR_LEVELS,GRAMMAR_TASK_COUNTS,gradeGrammar,parseGrammarTest} from "./types";
import {grammarTargets} from "./targets";
import {generationInstructions,generationSchema,reviewSchema,parseGenerated,reviewAccepted} from "./generation";
import GrammarTestPlayer from "../../components/assessments/GrammarTestPlayer";
import ReadingTestWorksheet from "../../components/assessments/ReadingTestWorksheet";
import {acceptedReviewFixture} from "./fixtures";

test("catalogue exposes independent exercise languages and twelve items as the default",()=>{
  assert.equal(DEFAULT_PRACTICE_SELECTION.count,12);assert.equal(DEFAULT_PRACTICE_SELECTION.language,"nb");
  assert.deepEqual(PRACTICE_LANGUAGES.map(item=>item.id),["nb","pt-BR"]);assert.equal(GRAMMAR_PRACTICE_HREF,"/tools/grammar-tests");
});

test("reserve hides adjective choice when creating a new worksheet",()=>{
  const markup=renderToStaticMarkup(<GrammarPracticeControls selection={{...DEFAULT_PRACTICE_SELECTION,area:"grammar",focus:"den_det"}} onChange={()=>{}} topic="" onTopicChange={()=>{}} onPrepared={()=>{}} onGenerate={()=>{}} busy={false} hasWorksheet={false} locale="nb"/>),$=load(markup);
  assert.equal($('#grammar-focus option[value="adjective"]').length,0);
  assert.equal($('#grammar-focus option[value="verb"]').length,1);
});

test("reserve still renders an opened adjective worksheet at its own focus",()=>{
  const markup=renderToStaticMarkup(<GrammarPracticeControls selection={{...DEFAULT_PRACTICE_SELECTION,area:"grammar",focus:"adjective"}} onChange={()=>{}} topic="" onTopicChange={()=>{}} onPrepared={()=>{}} onGenerate={()=>{}} busy={false} hasWorksheet locale="nb"/>),$=load(markup);
  assert.equal($('#grammar-focus option:selected').attr('value'),'adjective');
  assert.ok($('#grammar-focus').closest('fieldset').is('[disabled]'));
});
test("all offered levels and topics provide distinct editable worksheets for ten, twelve and fifteen items",()=>{
  for(const level of PRACTICE_LEVELS)for(const count of GRAMMAR_TASK_COUNTS)for(const topic of PRACTICE_TOPICS){
    const set=createPracticeWorksheet({...DEFAULT_PRACTICE_SELECTION,level,count,area:topic.area,focus:topic.id})!;
    assert.deepEqual(parseGrammarTest(set),set);assert.equal(set.tasks.length,count);assert.equal(set.language,"nb");assert.equal(set.level,level);
    assert.equal(new Set(set.tasks.map(task=>task.prompt)).size,count);
    const correct=Object.fromEntries(set.tasks.map(task=>[task.id,task.correctAnswer]));assert.equal(gradeGrammar(set.tasks,correct).correctAuto,count);
    assert.equal(gradeGrammar(set.tasks,{}).unansweredAuto,count);
  }
});
test("legacy levels stay readable but cannot be used to create a prepared worksheet",()=>{
  for(const level of GRAMMAR_LEVELS.filter(item=>!PRACTICE_LEVELS.includes(item as typeof PRACTICE_LEVELS[number])))assert.equal(createPracticeWorksheet({...DEFAULT_PRACTICE_SELECTION,level}),null);
  for(const count of [0,9,11,13,14,16,100])assert.equal(createPracticeWorksheet({...DEFAULT_PRACTICE_SELECTION,count}),null);
  assert.equal(createPracticeWorksheet({...DEFAULT_PRACTICE_SELECTION,language:"en" as "nb"}),null);
});
test("Og eller å remains balanced without fixed alternation and each opening is independent",()=>{
  const set=createOgAaPractice();assert.equal(set.tasks.filter(task=>task.correctAnswer==="å").length,6);assert.equal(set.tasks.filter(task=>task.correctAnswer==="og").length,6);
  assert.ok(set.tasks.some((task,index)=>index>0&&task.correctAnswer===set.tasks[index-1].correctAnswer));
  set.tasks[0].prompt="Endret ___ setning.";set.tasks[0].options.reverse();const next=createOgAaPractice();assert.equal(next.tasks[0].prompt,"Mina liker ___ lese før hun legger seg.");assert.deepEqual(next.tasks[0].options,["og","å"]);
});
test("all generation and independent review contracts require exactly the requested number",()=>{
  for(const count of GRAMMAR_TASK_COUNTS)for(const level of GRAMMAR_LEVELS)for(const topic of PRACTICE_TOPICS){
    const targets=grammarTargets(level,topic.id,count);assert.equal(targets.length,count);
    const draft={title:"Oppgaveark",tasks:targets.map((target,index)=>({prompt:`Eksempel ${index+1}: ${target.frame}.`,explanation:"Formen styres av ordene rundt tomrommet.",correctAnswer:"injected",options:["injected"]}))};
    const parsed=parseGenerated(draft,level,topic.id,"Hverdag",count)!;assert.ok(parsed);assert.equal(parsed.tasks.length,count);assert.equal(parsed.tasks[0].correctAnswer,targets[0].correctAnswer);
    assert.equal(parseGenerated({...draft,tasks:draft.tasks.slice(1)},level,topic.id,"",count),null);
    const review=acceptedReviewFixture(parsed.tasks);
    assert.equal(reviewAccepted(review,parsed.tasks),true);assert.equal(reviewAccepted({...review,items:review.items.slice(1)},parsed.tasks),false);
    assert.equal(reviewAccepted({...review,items:[review.items[0],...review.items.slice(0,-1)]},parsed.tasks),false);
    assert.equal(generationSchema(count).properties.tasks.minItems,count);assert.equal(reviewSchema(count).properties.items.items.properties.id.enum.length,count);assert.ok(generationInstructions(count).startsWith(`Create exactly ${count}`));
  }
});
test("digital dropdowns, paper and separate explanations retain every item at every offered count",()=>{
  for(const level of PRACTICE_LEVELS)for(const count of GRAMMAR_TASK_COUNTS){
    const set=createPracticeWorksheet({...DEFAULT_PRACTICE_SELECTION,level,count})!,content={...set,sourceText:"",modality:"grammar" as const};
    const player=renderToStaticMarkup(<GrammarTestPlayer tasks={set.tasks} answers={{}}/>);
    const pupil=renderToStaticMarkup(<ReadingTestWorksheet content={content} locale="nb" mode="learner"/>),key=renderToStaticMarkup(<ReadingTestWorksheet content={content} locale="nb" mode="key"/>);
    assert.equal((player.match(/<select /g)||[]).length,count);assert.equal((pupil.match(/class="reading-test-sheet-prompt"/g)||[]).length,count);assert.equal((key.match(/class="reading-test-sheet-answer"/g)||[]).length,count);
    assert.ok(!pupil.includes(set.tasks[0].explanation));assert.ok(key.includes(set.tasks.at(-1)!.explanation));assert.ok(!player.includes("Riktig svar:"));
  }
});


test("prepared levels contain different authored sentences, with an independent editable copy on each opening",()=>{
  for(const topic of PRACTICE_TOPICS){
    const sheets=PRACTICE_LEVELS.map(level=>createPracticeWorksheet({...DEFAULT_PRACTICE_SELECTION,level,focus:topic.id})!);
    assert.equal(new Set(sheets.map(set=>JSON.stringify(set.tasks.map(task=>task.prompt)))).size,5);
    sheets[0].tasks[0].prompt="Endret ___ setning.";
    assert.notEqual(createPracticeWorksheet({...DEFAULT_PRACTICE_SELECTION,level:"A1Start",focus:topic.id})!.tasks[0].prompt,sheets[0].tasks[0].prompt);
  }
});

test("new choices stop at B2 and explanation precedes the prepared button, then the separate AI theme",()=>{
  const markup=renderToStaticMarkup(<GrammarPracticeControls selection={DEFAULT_PRACTICE_SELECTION} onChange={()=>{}} topic="" onTopicChange={()=>{}} onPrepared={()=>{}} onGenerate={()=>{}} busy={false} hasWorksheet={false} locale="nb"/>),$=load(markup);
  assert.deepEqual($("#grammar-level option").map((_,el)=>$(el).attr("value")).get(),["A1Start","A1","A2","B1","B2"]);
  const explanation=markup.indexOf("Hent et ferdig oppgaveark på valgt nivå."),prepared=markup.indexOf(">Hent oppgaveark</button>"),theme=markup.indexOf('id="grammar-topic"'),ai=markup.indexOf(">Lag med KI</button>");
  assert.ok(explanation<prepared&&prepared<theme&&theme<ai);
  assert.equal($("button:disabled").length,0);
});

test("opened legacy C1 and C2 selections are displayed without relabelling, and their tasks still parse",()=>{
  for(const level of ["C1","C2"] as const){
    const legacy={...createOgAaPractice(),level};assert.deepEqual(parseGrammarTest(legacy),legacy);
    const markup=renderToStaticMarkup(<GrammarPracticeControls selection={{...DEFAULT_PRACTICE_SELECTION,level}} onChange={()=>{}} topic="" onTopicChange={()=>{}} onPrepared={()=>{}} onGenerate={()=>{}} busy={false} hasWorksheet locale="nb"/>),$=load(markup);
    assert.equal($("#grammar-level option:selected").attr("value"),level);assert.ok($("#grammar-level").closest("fieldset").is("[disabled]"));
    assert.equal($("#grammar-topic").length,0);assert.ok(!markup.includes(">Hent oppgaveark</button>"));
  }
});
