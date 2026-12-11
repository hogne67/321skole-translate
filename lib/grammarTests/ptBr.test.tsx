import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { DEFAULT_PRACTICE_SELECTION,selectPracticeLanguage,practiceLevels,practiceTopics,canFetchPreparedWorksheet } from "./catalog";
import { PORTUGUESE_PRACTICE_CREATION_ENABLED } from "./availability";
import { createPracticeWorksheet } from "./practice";
import { gradeGrammar,parseGrammarTest,GRAMMAR_TASK_COUNTS } from "./types";
import { grammarFeedbackInput } from "./feedback";
import { grammarSpeechParts } from "./audio";
import GrammarPracticeControls from "../../components/assessments/GrammarPracticeControls";
import GrammarTestPlayer from "../../components/assessments/GrammarTestPlayer";
import ReadingTestWorksheet from "../../components/assessments/ReadingTestWorksheet";

const selection=selectPracticeLanguage({...DEFAULT_PRACTICE_SELECTION},"pt-BR");
test("worksheet languages accept exact strings only, never coerced lists, objects or other values",()=>{
  for(const language of ["nb","pt-BR"] as const){
    const set=createPracticeWorksheet(language==="nb"?DEFAULT_PRACTICE_SELECTION:selection)!;
    assert.equal(parseGrammarTest(set)?.language,language);
    for(const invalid of [[language],[[language]],new String(language),{toString:()=>language},null,undefined,0,1,true,false,{},[],"",` ${language}`,`${language} `,language.toUpperCase(),"pt","en"]){
      assert.equal(parseGrammarTest({...set,language:invalid}),null,`Rejected ${typeof invalid}: ${JSON.stringify(invalid)}`);
    }
  }
});
test("Brazilian Portuguese switches coherently to its available topic and levels, independently of interface",()=>{
  assert.equal(selection.count,12);assert.equal(selection.area,"grammar");assert.equal(selection.focus,"adjective");assert.equal(selection.level,"A1Start");
  assert.deepEqual(practiceLevels("pt-BR"),["A1Start","A1"]);assert.deepEqual(practiceTopics("pt-BR").map(x=>x.id),["adjective"]);
  const markup=renderToStaticMarkup(<GrammarPracticeControls selection={selection} onChange={()=>{}} topic="" onTopicChange={()=>{}} onPrepared={()=>{}} onGenerate={()=>{}} busy={false} hasWorksheet locale="en"/>),$=load(markup);
  assert.deepEqual($("#grammar-level option").map((_,el)=>$(el).val()).get(),["A1Start","A1"]);assert.equal($("#grammar-focus option").length,1);assert.equal($("#grammar-topic").length,0);assert.ok($("#grammar-language").closest("fieldset").is("[disabled]"));
  assert.equal(selectPracticeLanguage(selection,"nb").language,"nb");
});
test("release gate preserves all current Bokmål choices while Portuguese creation follows the release phase",()=>{
  const markup=renderToStaticMarkup(<GrammarPracticeControls selection={{...DEFAULT_PRACTICE_SELECTION,area:"grammar",focus:"den_det"}} onChange={()=>{}} topic="" onTopicChange={()=>{}} onPrepared={()=>{}} onGenerate={()=>{}} busy={false} hasWorksheet={false} locale="nb"/>),$=load(markup);
  assert.deepEqual($("#grammar-language option").map((_,el)=>$(el).val()).get(),PORTUGUESE_PRACTICE_CREATION_ENABLED?["nb","pt-BR"]:["nb"]);
  assert.deepEqual($("#grammar-focus option").map((_,el)=>$(el).val()).get(),["den_det","verb","noun","adjective","mixed_words"]);
  assert.equal(canFetchPreparedWorksheet(DEFAULT_PRACTICE_SELECTION),true);assert.equal(canFetchPreparedWorksheet(selection),PORTUGUESE_PRACTICE_CREATION_ENABLED);
  const stale=load(renderToStaticMarkup(<GrammarPracticeControls selection={selection} onChange={()=>{}} topic="" onTopicChange={()=>{}} onPrepared={()=>{}} onGenerate={()=>{}} busy={false} hasWorksheet={false} locale="nb"/>));
  assert.equal(stale('button').filter((_,el)=>stale(el).text()==="Hent oppgaveark").is('[disabled]'),!PORTUGUESE_PRACTICE_CREATION_ENABLED);
});
test("Portuguese pilot banks parse and grade every count; unsupported language/topic/level combinations are rejected",()=>{
  for(const level of ["A1Start","A1"] as const)for(const count of GRAMMAR_TASK_COUNTS){
    const set=createPracticeWorksheet({...selection,level,count})!;assert.deepEqual(parseGrammarTest(set),set);assert.equal(set.tasks.length,count);assert.equal(set.language,"pt-BR");
    assert.equal(new Set(set.tasks.map(t=>t.prompt)).size,count);
    for(const task of set.tasks){assert.equal(task.prompt.split("___").length,2);assert.equal(new Set(task.options).size,task.options.length);assert.ok(task.options.includes(task.correctAnswer));assert.ok(task.explanation.includes(task.correctAnswer));}
    const answers=Object.fromEntries(set.tasks.map(t=>[t.id,t.correctAnswer]));answers[set.tasks[0].id]=set.tasks[0].options.find(x=>x!==set.tasks[0].correctAnswer)!;delete answers[set.tasks[1].id];
    const grade=gradeGrammar(set.tasks,answers);assert.equal(grade.correctAuto,count-2);assert.equal(grade.wrongAuto,1);assert.equal(grade.unansweredAuto,1);
  }
  assert.equal(createPracticeWorksheet({...selection,level:"A2"}),null);assert.equal(createPracticeWorksheet({...selection,focus:"og_aa"}),null);assert.equal(createPracticeWorksheet({...selection,language:"pt" as "pt-BR"}),null);
  const set=createPracticeWorksheet(selection)!;assert.equal(parseGrammarTest({...set,language:"pt"}),null);assert.equal(parseGrammarTest({...set,focus:"og_aa"}),null);
  const original=set.tasks[0].prompt;set.tasks[0].prompt="Outra ___ frase.";set.tasks[0].options.reverse();assert.equal(createPracticeWorksheet(selection)!.tasks[0].prompt,original);
});
test("Portuguese instructions and explanations follow the exercise in digital and paper, regardless of teacher interface",()=>{
  for(const level of ["A1Start","A1"] as const){
    const set=createPracticeWorksheet({...selection,level})!,content={...set,sourceText:"",modality:"grammar" as const};
    const before=renderToStaticMarkup(<GrammarTestPlayer language={set.language} tasks={set.tasks} answers={{}}/>),after=renderToStaticMarkup(<GrammarTestPlayer language={set.language} tasks={set.tasks} answers={{}} showResults/>);
    assert.ok(before.includes('lang="pt-BR"'));assert.ok(before.includes("Escolha a palavra"));assert.ok(!before.includes(set.tasks[0].explanation));assert.ok(after.includes(set.tasks[0].explanation));assert.ok(after.includes("Resposta correta"));assert.ok(!after.includes("Riktig svar"));
    for(const locale of ["nb","en","pt"]){
      const learner=renderToStaticMarkup(<ReadingTestWorksheet content={content} locale={locale} mode="learner"/>),key=renderToStaticMarkup(<ReadingTestWorksheet content={content} locale={locale} mode="key"/>);
      assert.ok(learner.includes("Marque uma resposta por questão."));assert.ok(learner.includes("Nome"));assert.ok(!learner.includes(set.tasks[0].explanation));assert.ok(!learner.includes("Grammatikk og rettskriving"));assert.ok(key.includes("Gabarito"));assert.ok(key.includes(set.tasks.at(-1)!.explanation));assert.equal(load(learner)(".reading-test-sheet-task").length,12);
    }
    const input=grammarFeedbackInput(set.tasks,{},set.title,set.language)!;assert.equal(input.exerciseLanguage,"Brazilian Portuguese");assert.equal(input.items[0].focus,"Adjetivos – gênero e número");assert.equal(input.result.unanswered,12);
    assert.deepEqual(grammarSpeechParts(set.tasks[0],"solution"),[set.tasks[0].prompt.replace("___",set.tasks[0].correctAnswer)]);
  }
});
