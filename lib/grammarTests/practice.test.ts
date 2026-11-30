import assert from "node:assert/strict";
import test from "node:test";
import { createOgAaPractice,initialGrammarPractice,GRAMMAR_PRACTICE_HREF } from "./practice";
import { gradeGrammar,parseGrammarTest } from "./types";

test("the ready-made Bokmål set uses the existing editable grammar format",()=>{
  const set=createOgAaPractice();
  assert.deepEqual(parseGrammarTest(set),set);assert.equal(set.title,"Og eller å");assert.equal(set.language,"nb");assert.equal(set.focus,"og_aa");assert.equal(set.tasks.length,10);
  assert.equal(new Set(set.tasks.map(task=>task.prompt)).size,10);
  assert.equal(set.tasks.filter(task=>task.correctAnswer==="å").length,5);assert.equal(set.tasks.filter(task=>task.correctAnswer==="og").length,5);
  assert.ok(set.tasks.some((task,index)=>index>0&&task.correctAnswer===set.tasks[index-1].correctAnswer));
  assert.ok(set.tasks.every(task=>task.explanation.length>15&&task.prompt.split("___").length===2&&new Set(task.options).size===2));
  const correct=Object.fromEntries(set.tasks.map(task=>[task.id,task.correctAnswer]));assert.equal(gradeGrammar(set.tasks,correct).correctAuto,10);
});
test("editing one copy does not alter another teacher's ready-made set",()=>{
  const first=createOgAaPractice();first.tasks[0].prompt="Endret ___ setning.";first.tasks[0].options.reverse();
  const next=createOgAaPractice();assert.equal(next.tasks[0].prompt,"Mina liker ___ lese før hun legger seg.");assert.deepEqual(next.tasks[0].options,["og","å"]);
});
test("the new entry opens immediately and old saved-set links retain precedence",()=>{
  const entry=new URL(GRAMMAR_PRACTICE_HREF,"https://local.invalid");assert.equal(entry.pathname,"/tools/grammar-tests");
  assert.equal(initialGrammarPractice(entry.searchParams)?.title,"Og eller å");
  assert.equal(initialGrammarPractice(new URLSearchParams("edit=older-set&preset=og-aa")),null);
  assert.equal(initialGrammarPractice(new URLSearchParams()),null);
});
