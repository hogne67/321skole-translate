import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { DEFAULT_FUNCTIONS_SETTINGS, FUNCTIONS_MODES, FUNCTIONS_LEVELS, evaluateFunction, functionRule, functionsExpected, generateFunctionsWorksheet, gradeFunctionsTask, gradeFunctionsWorksheet, normalizeFunctionsSettings, parseFunctionNumber, readFunctionsAnswer, sanitizeFunctionsWorksheet, type FunctionsTask, type FunctionsWorksheet } from "./worksheet";
import { functionsFullPageCounts, functionsPrintPages } from "./printLayout";
import { getAssignmentDerivedState } from "@/app/[locale]/(app)/student/spaces/[spaceId]/assignments/[assignmentId]/assignmentDerivedState";
import { hasAssignmentSnapshotContent } from "@/lib/submissions/readers";
import { mathEditorHref } from "../editor";
import { POST } from "@/app/api/generate-functions-worksheet/route";
const require = createRequire(import.meta.url); require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/functions/FunctionsWorksheetView").default as typeof import("@/components/generators/math/functions/FunctionsWorksheetView").default;
const { graphScale } = require("../../../components/generators/math/functions/FunctionGraph") as typeof import("@/components/generators/math/functions/FunctionGraph");
const base: FunctionsTask = { id: "table", type: "table", a: 2, b: 1, xs: [0, 1, 2], missingInput: false, plot: false, story: false };
function seeded(seed: number) { return () => { seed = Math.imul(seed, 1664525) + 1013904223 | 0; return (seed >>> 0) / 4294967296; }; }
test("default is a basic function machine and one full sheet", () => {
 assert.equal(DEFAULT_FUNCTIONS_SETTINGS.taskType,"machine");assert.equal(DEFAULT_FUNCTIONS_SETTINGS.taskCount,10);
});
test("every mode, level and language round-trips, grades and covers intended progression", () => {
 for (const taskType of FUNCTIONS_MODES) for(const level of FUNCTIONS_LEVELS) for(const language of ["nb","en","pt"]) {
  const sheet = generateFunctionsWorksheet({...DEFAULT_FUNCTIONS_SETTINGS,taskType,level,taskCount:60},language,true,seeded(47));
  assert.deepEqual(sanitizeFunctionsWorksheet(JSON.parse(JSON.stringify(sheet))),sheet);
  const answers=Object.fromEntries(sheet.tasks.map(t=>[t.id,{values:functionsExpected(t).map(String),working:"syntetisk"}]));
  assert.equal(gradeFunctionsWorksheet(sheet,answers).percentAuto,100);
  assert.equal(gradeFunctionsWorksheet(sheet,{}).unansweredAuto,60);
  if(taskType==="mixed")assert.equal(new Set(sheet.tasks.map(t=>t.type)).size,4);
  if(taskType==="graph")assert.deepEqual(new Set(sheet.tasks.map(t=>t.plot)),new Set([true,false]));
  if(level==="basic")assert.ok(sheet.tasks.every(t=>t.a>0&&t.b>=0&&(t.a===1||t.b===0)&&t.xs.every(x=>x>=0)));
  if(level==="standard")assert.ok(sheet.tasks.some(t=>t.a<0));
  if(level==="advanced")assert.ok(sheet.tasks.some(t=>!Number.isInteger(t.a)||!Number.isInteger(t.b)));
  for(const t of sheet.tasks) {
   assert.ok(t.a!==0);assert.equal(new Set(t.xs).size,t.xs.length);
   if(t.type==="graph"){const s=graphScale(t);for(const x of t.xs){const y=evaluateFunction(t,x);assert.ok(x>s.minX&&x<s.maxX);assert.ok(y>s.minY&&y<s.maxY);}}
  }
 }
 for(const random of [()=>0,()=>1])assert.ok(sanitizeFunctionsWorksheet(generateFunctionsWorksheet({...DEFAULT_FUNCTIONS_SETTINGS,taskType:"mixed",level:"advanced",taskCount:60},"nb",false,random)));
});
test("negative numbers, decimal comma and equivalent numeric answers are supported safely",()=>{
 for(const [text,value]of [["−2,5",-2.5],[" .5 ",.5],["+3.0",3],["-0",0]] as const)assert.ok(Math.abs((parseFunctionNumber(text)??NaN)-value)<1e-9);
 for(const value of ["","1/3","NaN","Infinity","1e2","2+3","<script>","1,2,3"])assert.equal(parseFunctionNumber(value),null);
 assert.equal(functionRule({a:1,b:0},"nb"),"y = x");assert.equal(functionRule({a:-1,b:-2.5},"nb"),"y = −x − 2,5");
 const t={...base,a:.5,b:-1.5};assert.equal(gradeFunctionsTask(t,{values:["-1,50","−1","-.5"]}).isCorrect,true);
});
test("machine inverse, rule coefficients, partial credit and blank drafts are consistent",()=>{
 const machine={...base,type:"machine" as const,xs:[5],missingInput:true};
 assert.deepEqual(functionsExpected(machine),[5]);assert.equal(gradeFunctionsTask(machine,{values:["5"]}).isCorrect,true);
 const rule={...base,type:"rule" as const,xs:[0,1,2,3]};assert.deepEqual(functionsExpected(rule),[2,1]);
 assert.equal(gradeFunctionsTask(rule,{values:["2","0"]}).points,.5);
 const partial=gradeFunctionsTask(base,{values:["1","9","5"]});assert.equal(partial.points,2/3);assert.equal(partial.isPartial,true);assert.equal(partial.fields[1].isCorrect,false);
 assert.equal(gradeFunctionsTask(base,{}).isAnswered,false);assert.equal(gradeFunctionsTask(base,{working:"En forklaring"}).isAnswered,true);
 assert.deepEqual(readFunctionsAnswer({values:[{},null,7,"2"],working:[]} ),{values:["","","","2"],working:""});
 const sheet={...generateFunctionsWorksheet({...DEFAULT_FUNCTIONS_SETTINGS,taskType:"table",taskCount:4}),tasks:[base,{...base,id:"partial"},{...base,id:"wrong"},{...base,id:"blank"}]};
 const grade=gradeFunctionsWorksheet(sheet,{table:{values:["1","3","5"]},partial:{values:["1","3",""]},wrong:{values:["0","0","0"]}});
 assert.deepEqual([grade.correctAuto,grade.partialAuto,grade.wrongAuto,grade.unansweredAuto,grade.percentAuto],[1,1,1,1,42]);
});
test("invalid settings and malformed saved tasks are rejected and metadata is canonical",()=>{
 const sheet=generateFunctionsWorksheet({...DEFAULT_FUNCTIONS_SETTINGS,taskCount:2});
 for(const patch of [{taskCount:0},{taskCount:61},{taskCount:NaN},{taskType:"unknown"},{level:"wrong"},{showSupport:"true"}])assert.throws(()=>normalizeFunctionsSettings({...DEFAULT_FUNCTIONS_SETTINGS,...patch}));
 for(const patch of [{a:0},{a:Infinity},{a:.2},{xs:[1,1,2]},{xs:[31]},{plot:true},{type:"unknown"},{missingInput:"yes"}]){const bad=structuredClone(sheet);Object.assign(bad.tasks[0],patch);assert.equal(sanitizeFunctionsWorksheet(bad),null);}
 const duplicate=structuredClone(sheet);duplicate.tasks[1].id=duplicate.tasks[0].id;assert.equal(sanitizeFunctionsWorksheet(duplicate),null);
 assert.equal(sanitizeFunctionsWorksheet({...sheet,title:"<script>",instructions:"bad"})?.title,"Funksjoner og grafer");
 assert.equal(sanitizeFunctionsWorksheet({...sheet,tasks:[]}),null);
});
for(const language of ["nb","en","pt"])test("student/teacher feedback, read-only fields and paper hide student data: "+language,()=>{
 const tasks: FunctionsTask[]=[{...base,id:"machine",type:"machine",xs:[2]},base,{...base,id:"graph",type:"graph",plot:true},{...base,id:"rule",type:"rule",xs:[0,1,2,3]}];
 const worksheet: FunctionsWorksheet={...generateFunctionsWorksheet({...DEFAULT_FUNCTIONS_SETTINGS,taskType:"mixed",taskCount:4},language),tasks};
 const answers={machine:{values:["5"]},table:{values:["1","0","5"]},graph:{values:["0","0","0"]}};
 const before=structuredClone({worksheet,answers});
 for(const showSummary of [true,false]){
  const $=load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={showSummary}/>));
  assert.deepEqual($("[data-answer-status]").toArray().map(e=>$(e).attr("data-answer-status")),["correct","partial","wrong","unanswered"]);
  assert.equal($("input:not([readonly]),textarea:not([readonly]),button").length,0);
  assert.equal($('[data-field-status="wrong"]').length,4);assert.equal($(".length-summary").length,showSummary?1:0);
  assert.equal($('[data-graph-line="correction"]').length,1);
  $("input").each((_,e)=>{assert.ok($(e).attr("aria-label"));const id=$(e).attr("aria-describedby");assert.ok(id);assert.equal($("[id]").filter((_,n)=>$(n).attr("id")===id).length,1);});
 }
 const paper=load(renderToStaticMarkup(<View worksheet={{...worksheet,showAnswerKey:true}} answersByTaskId={answers} printMode showAutoCheck/>));
 assert.equal(paper("input,textarea,button,.length-summary,.length-result,[data-answer-status]").length,0);
 assert.equal(paper('.functions-task[data-task-type="graph"] [data-point]').length,0);
 assert.equal(paper('.functions-key [data-point]').length,3);assert.equal(paper(".functions-key").length,1);
 assert.deepEqual({worksheet,answers},before);
});
test("full sheets split canonically, hide key unless requested and retain exact numbering",()=>{
 assert.deepEqual(functionsFullPageCounts("machine"),[10,22,34,46,58]);assert.deepEqual(functionsFullPageCounts("graph"),[4,10,16,22,28,34,40,46,52,58]);
 for(const taskType of FUNCTIONS_MODES) {
  const taskCount=functionsFullPageCounts(taskType)[1],sheet=generateFunctionsWorksheet({...DEFAULT_FUNCTIONS_SETTINGS,taskType,taskCount},"pt",false,seeded(76));
  const pages=functionsPrintPages(sheet.tasks,taskType);assert.equal(pages.length,2);assert.deepEqual(pages.flatMap(p=>p.tasks),sheet.tasks);
  const $=load(renderToStaticMarkup(<View worksheet={sheet} printMode/>));assert.equal($(".length-page").length,2);assert.equal($(".functions-key").length,0);
  assert.deepEqual($(".length-number").toArray().map(e=>Number($(e).text())),Array.from({length:taskCount},(_,i)=>i+1));
 }
});
test("Space snapshot and saved editor recognise only the Functions adapter",()=>{
 const sheet=generateFunctionsWorksheet(DEFAULT_FUNCTIONS_SETTINGS),derived=getAssignmentDerivedState({mathWorksheet:sheet},{contentType:"functions_worksheet"});
 assert.equal(derived.isFunctionsAssignment,true);assert.equal(derived.isAnglesAssignment,false);assert.equal(derived.isGeometryAssignment,false);assert.deepEqual(derived.functionsWorksheet,sheet);
 assert.equal(hasAssignmentSnapshotContent({mathWorksheet:sheet}),true);assert.equal(mathEditorHref("nb","saved","functions"),"/nb/producer/math/functions?edit=saved");
});
test("generation API returns canonical worksheets and rejects invalid settings",async()=>{
 const response=await POST(new Request("http://local",{method:"POST",body:JSON.stringify({settings:DEFAULT_FUNCTIONS_SETTINGS,language:"en",showAnswerKey:true})}));
 assert.equal(response.status,200);assert.ok(sanitizeFunctionsWorksheet((await response.json()).worksheet));
 for(const payload of [{settings:{taskType:"bad"}},[],null])assert.equal((await POST(new Request("http://local",{method:"POST",body:JSON.stringify(payload)}))).status,400);
});
