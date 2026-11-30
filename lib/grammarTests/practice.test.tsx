import assert from "node:assert/strict";
import test from "node:test";
import {renderToStaticMarkup} from "react-dom/server";
import {createOgAaPractice,createPracticeWorksheet} from "./practice";
import {DEFAULT_PRACTICE_SELECTION,PRACTICE_LANGUAGES,PRACTICE_TOPICS,GRAMMAR_PRACTICE_HREF} from "./catalog";
import {GRAMMAR_LEVELS,GRAMMAR_TASK_COUNTS,gradeGrammar,parseGrammarTest} from "./types";
import {grammarTargets} from "./targets";
import {generationInstructions,generationSchema,reviewSchema,parseGenerated,reviewAccepted} from "./generation";
import GrammarTestPlayer from "../../components/assessments/GrammarTestPlayer";
import ReadingTestWorksheet from "../../components/assessments/ReadingTestWorksheet";

test("catalogue exposes Bokmål as available and twelve items as the default",()=>{
  assert.equal(DEFAULT_PRACTICE_SELECTION.count,12);assert.equal(DEFAULT_PRACTICE_SELECTION.language,"nb");
  assert.deepEqual(PRACTICE_LANGUAGES.map(item=>item.id),["nb"]);assert.equal(GRAMMAR_PRACTICE_HREF,"/tools/grammar-tests");
});
test("all offered topics have distinct editable A2 worksheets for ten, twelve and fifteen items",()=>{
  for(const count of GRAMMAR_TASK_COUNTS)for(const topic of PRACTICE_TOPICS){
    const set=createPracticeWorksheet({...DEFAULT_PRACTICE_SELECTION,count,area:topic.area,focus:topic.id})!;
    assert.deepEqual(parseGrammarTest(set),set);assert.equal(set.tasks.length,count);assert.equal(set.language,"nb");assert.equal(set.level,"A2");
    assert.equal(new Set(set.tasks.map(task=>task.prompt)).size,count);
    const correct=Object.fromEntries(set.tasks.map(task=>[task.id,task.correctAnswer]));assert.equal(gradeGrammar(set.tasks,correct).correctAuto,count);
    assert.equal(gradeGrammar(set.tasks,{}).unansweredAuto,count);
  }
});
test("ready worksheets cannot be relabelled as another level, language or unsupported length",()=>{
  for(const level of GRAMMAR_LEVELS.filter(item=>item!=="A2"))assert.equal(createPracticeWorksheet({...DEFAULT_PRACTICE_SELECTION,level}),null);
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
    const ids=parsed.tasks.map(task=>task.id),review={distinct:true,items:ids.map(id=>({id,uniqueAnswer:true,correctKey:true,focusMatches:true,levelAppropriate:true,explanationCorrect:true,reason:"Én riktig form."}))};
    assert.equal(reviewAccepted(review,ids),true);assert.equal(reviewAccepted({...review,items:review.items.slice(1)},ids),false);
    assert.equal(reviewAccepted({...review,items:[review.items[0],...review.items.slice(0,-1)]},ids),false);
    assert.equal(generationSchema(count).properties.tasks.minItems,count);assert.equal(reviewSchema(count).properties.items.items.properties.id.enum.length,count);assert.ok(generationInstructions(count).startsWith(`Create exactly ${count}`));
  }
});
test("digital dropdowns, paper and separate explanations retain every item at every offered count",()=>{
  for(const count of GRAMMAR_TASK_COUNTS){
    const set=createOgAaPractice(count),content={...set,sourceText:"",modality:"grammar" as const};
    const player=renderToStaticMarkup(<GrammarTestPlayer tasks={set.tasks} answers={{}}/>);
    const pupil=renderToStaticMarkup(<ReadingTestWorksheet content={content} locale="nb" mode="learner"/>),key=renderToStaticMarkup(<ReadingTestWorksheet content={content} locale="nb" mode="key"/>);
    assert.equal((player.match(/<select /g)||[]).length,count);assert.equal((pupil.match(/class="reading-test-sheet-prompt"/g)||[]).length,count);assert.equal((key.match(/class="reading-test-sheet-answer"/g)||[]).length,count);
    assert.ok(!pupil.includes(set.tasks[0].explanation));assert.ok(key.includes(set.tasks.at(-1)!.explanation));assert.ok(!player.includes("Riktig svar:"));
  }
});
