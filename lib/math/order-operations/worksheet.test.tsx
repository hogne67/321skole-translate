import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { evaluateExpression, firstOperationIndex, parseOrderNumber, reductionTrace, expressionText, type ExpressionToken } from "./expression";
import { DEFAULT_ORDER_OPERATIONS_SETTINGS, ORDER_OPERATIONS_MODES, ORDER_OPERATIONS_LEVELS, generateOrderOperationsWorksheet, gradeOrderOperationsTask, gradeOrderOperationsWorksheet, normalizeOrderOperationsSettings, orderOperationsSolutions, readOrderOperationsAnswer, sanitizeOrderOperationsWorksheet, type OrderOperationsTask, type OrderOperationsWorksheet } from "./worksheet";
import { orderOperationsFullPageCounts, orderOperationsPrintPages } from "./printLayout";
import { getAssignmentDerivedState } from "@/app/[locale]/(app)/student/spaces/[spaceId]/assignments/[assignmentId]/assignmentDerivedState";
import { hasAssignmentSnapshotContent } from "@/lib/submissions/readers";
import { mathEditorHref } from "../editor";
import { POST } from "@/app/api/generate-order-operations-worksheet/route";
const require = createRequire(import.meta.url); require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/order-operations/OrderOperationsWorksheetView").default as typeof import("@/components/generators/math/order-operations/OrderOperationsWorksheetView").default;
const base: OrderOperationsTask = { id: "calculate", type: "calculate", tokens: [4, "+", 3, "*", 2], target: 10, steps: [], operators: [] };
const parentheses: OrderOperationsTask = { id: "parentheses", type: "parentheses", tokens: [2, "*", 3, "+", 4, "*", 1], target: 14, steps: [], operators: [] };
const operators: OrderOperationsTask = { id: "operators", type: "operators", tokens: [2, "+", 2, "*", 2], target: 6, steps: [], operators: ["+", "-", "*"] };
const error: OrderOperationsTask = { ...base, id: "error", type: "error", steps: [{ tokens: base.tokens }, { tokens: [7, "*", 2] }, { tokens: [14] }] };
function seeded(seed: number) { return () => { seed = Math.imul(seed, 1664525) + 1013904223 | 0; return (seed >>> 0) / 4294967296; }; }

test("default is calculate/basic, one full sheet and support", () => {
 assert.deepEqual(DEFAULT_ORDER_OPERATIONS_SETTINGS,{taskType:"calculate",level:"basic",taskCount:16,showSupport:true});
});
test("arithmetic precedence, associativity, negatives and powers have independent reference results",()=>{
 const examples: [ExpressionToken[],number][] = [
 [[4,"+",3,"*",2],10],[[24,"/",3,"*",2],16],[[24,"/",3,"/",2],4],[[20,"-",6,"-",4],10],[[8,"-",2,"+",3],9],
 [[2,"^",3,"^",2],512],[[-3,"^",2],9],[[3,"+",-2,"*",4],-5],[["(",1,"+",2,")","*",3],9],[[4,"^",.5],2],[["(",1,"-",1,")","^",2],0]
 ];
 for(const [tokens,expected]of examples){assert.equal(evaluateExpression(tokens),expected);const trace=reductionTrace(tokens);assert.ok(trace.length);for(const step of trace)assert.equal(evaluateExpression(step),expected);assert.equal(trace.at(-1)?.length,1);}
 assert.equal(firstOperationIndex([2,"^",3,"^",2]),3);assert.equal(firstOperationIndex([4,"*", "(",3,"+",2,")"]),4);
 assert.equal(expressionText([-3,"^",2,"+",.5],"nb"),"(−3)² + 0,5");
});
test("the parser rejects executable syntax, malformed expressions, impossible powers and division by zero",()=>{
 for(const tokens of [[],["(",1,"+"],[1,2],[1,"/",0],[0,"^",0],[-2,"^",.5],[1000,"^",1000],["process.exit(1)"],Array(40).fill(1)] as unknown as ExpressionToken[][])assert.equal(evaluateExpression(tokens),null);
 for(const value of ["","NaN","Infinity","1e2","1/3","1+2","<script>"])assert.equal(parseOrderNumber(value),null);
 assert.equal(parseOrderNumber("−2,50"),-2.5);assert.equal(parseOrderNumber(" .5 "),.5);
});
test("all valid alternative operators and parentheses are accepted; incompatible and incomplete answers are distinct",()=>{
 assert.ok(orderOperationsSolutions(parentheses).some(v=>v.join(",")==="1,2"));assert.ok(orderOperationsSolutions(parentheses).some(v=>v.join(",")==="1,3"));
 for(const values of [["1","2"],["1","3"]])assert.equal(gradeOrderOperationsTask(parentheses,{values}).points,1);
 for(const values of [["+","+"],["*","+"],["+","*"]])assert.equal(gradeOrderOperationsTask(operators,{values}).points,1);
 assert.equal(gradeOrderOperationsTask(operators,{values:["*","*"]}).points,0);
 assert.equal(gradeOrderOperationsTask(operators,{values:["*",""]}).points,.5);
 assert.equal(gradeOrderOperationsTask(operators,{values:["/",""]}).points,0);
 assert.equal(gradeOrderOperationsTask(parentheses,{values:["1",""]}).points,.5);
 assert.equal(gradeOrderOperationsTask(parentheses,{values:["0","3"]}).points,0);
 assert.equal(gradeOrderOperationsTask(parentheses,{values:["0",""]}).points,0);
 assert.equal(gradeOrderOperationsTask(base,{values:["10,0"]}).points,1);
 assert.equal(gradeOrderOperationsTask(error,{values:["1","10"]}).points,1);
 assert.equal(gradeOrderOperationsTask(error,{values:["2","10"]}).points,.5);
 assert.equal(gradeOrderOperationsTask(error,{values:["1","14"]}).points,.5);
 assert.equal(gradeOrderOperationsTask(base,{}).isAnswered,false);
 assert.equal(gradeOrderOperationsTask(base,{working:"Forklaring"}).isAnswered,true);
 assert.deepEqual(readOrderOperationsAnswer({values:[{},null,"2"],working:[]}),{values:["","","2"],working:""});
});
test("all modes, levels and languages generate canonical solvable sheets with consistent correction",()=>{
 for(const taskType of ORDER_OPERATIONS_MODES)for(const level of ORDER_OPERATIONS_LEVELS)for(const language of ["nb","en","pt"]){
  const sheet=generateOrderOperationsWorksheet({...DEFAULT_ORDER_OPERATIONS_SETTINGS,taskType,level,taskCount:32},language,true,seeded(512));
  assert.deepEqual(sanitizeOrderOperationsWorksheet(JSON.parse(JSON.stringify(sheet))),sheet,taskType+"/"+level+"/"+language);
  const answers=Object.fromEntries(sheet.tasks.map(t=>[t.id,{values:orderOperationsSolutions(t)[0],working:""}]));
  assert.equal(gradeOrderOperationsWorksheet(sheet,answers).percentAuto,100);
  assert.equal(gradeOrderOperationsWorksheet(sheet,{}).unansweredAuto,32);
  if(taskType==="mixed")assert.equal(new Set(sheet.tasks.map(t=>t.type)).size,4);
  if(taskType==="calculate"&&level==="advanced")assert.ok(sheet.tasks.some(t=>t.tokens.some(token=>typeof token==="number"&&token<0)));
  for(const task of sheet.tasks){assert.ok(Math.abs(task.target*100-Math.round(task.target*100))<1e-7,"Finite decimal target");for(const values of orderOperationsSolutions(task))assert.equal(gradeOrderOperationsTask(task,{values}).isCorrect,true);}
 }
 for(const random of [()=>0,()=>1])assert.ok(sanitizeOrderOperationsWorksheet(generateOrderOperationsWorksheet({...DEFAULT_ORDER_OPERATIONS_SETTINGS,taskType:"mixed",level:"advanced",taskCount:60},"nb",false,random)));
});
test("malformed saved worksheets, duplicate ids and impossible tasks are rejected",()=>{
 for(const patch of [{taskCount:0},{taskCount:61},{taskCount:NaN},{taskType:"unknown"},{level:"bad"},{showSupport:"true"}])assert.throws(()=>normalizeOrderOperationsSettings({...DEFAULT_ORDER_OPERATIONS_SETTINGS,...patch}));
 const sheet=generateOrderOperationsWorksheet({...DEFAULT_ORDER_OPERATIONS_SETTINGS,taskCount:2});
 for(const patch of [{tokens:[1,"/",0]},{target:99999},{tokens:[{}]},{operators:["+"]},{steps:[[1]]},{type:"bad"}]){
  const bad=structuredClone(sheet);Object.assign(bad.tasks[0],patch);assert.equal(sanitizeOrderOperationsWorksheet(bad),null);
 }
 const duplicate=structuredClone(sheet);duplicate.tasks[1].id=duplicate.tasks[0].id;assert.equal(sanitizeOrderOperationsWorksheet(duplicate),null);
 const opSheet=generateOrderOperationsWorksheet({...DEFAULT_ORDER_OPERATIONS_SETTINGS,taskType:"operators",taskCount:1});opSheet.tasks[0].tokens=[5];opSheet.tasks[0].target=5;assert.equal(sanitizeOrderOperationsWorksheet(opSheet),null);
 const badError=generateOrderOperationsWorksheet({...DEFAULT_ORDER_OPERATIONS_SETTINGS,taskType:"error",taskCount:1});badError.tasks[0].steps=[{tokens:badError.tasks[0].tokens},{tokens:[badError.tasks[0].target]}];assert.equal(sanitizeOrderOperationsWorksheet(badError),null);
});
for(const language of ["nb","en","pt"])test("student and teacher see matching correction, named locked controls and paper hides answers: "+language,()=>{
 const tasks=[base,parentheses,operators,error],sheet:OrderOperationsWorksheet={...generateOrderOperationsWorksheet({...DEFAULT_ORDER_OPERATIONS_SETTINGS,taskType:"mixed",taskCount:4},language),tasks};
 const answers={calculate:{values:["10"],working:"Ikke på papir"},parentheses:{values:["1","3"]},operators:{values:["*","*"]},error:{values:["1","14"]}};
 const before=structuredClone({sheet,answers});
 for(const showSummary of [true,false]){
  const $=load(renderToStaticMarkup(<View worksheet={sheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={showSummary}/>));
  assert.deepEqual($("[data-answer-status]").toArray().map(e=>$(e).attr("data-answer-status")),["correct","correct","wrong","partial"]);
  assert.equal($("input:not([readonly]),textarea:not([readonly]),button:not([disabled])").length,0);assert.equal($(".length-summary").length,showSummary?1:0);
  assert.ok($("input[aria-invalid=true]").length);assert.equal($('button[aria-pressed=true]').length,4);assert.equal($('[data-given-error=true]').length,1);
  $("input,button,textarea").each((_,e)=>{assert.ok($(e).attr("aria-label")||$(e).text());});
 }
 const paper=load(renderToStaticMarkup(<View worksheet={{...sheet,showAnswerKey:true}} answersByTaskId={answers} printMode showAutoCheck/>));
 assert.equal(paper("input,textarea,button,[data-answer-status],[data-given-error],.length-summary,.length-result").length,0);
 assert.equal(paper(".order-key").length,1);assert.equal(paper(".order-op-hole").length,2);
 assert.equal(paper(".order-task").text().includes("Ikke på papir"),false);
 assert.equal(paper(".order-key").find("ol").length,2);
 const interactive=load(renderToStaticMarkup(<View worksheet={sheet} answersByTaskId={answers}/>));assert.ok(interactive('[data-first-operation=true]').length);assert.ok(interactive(".order-parenthesis-controls button").length);assert.ok(interactive(".order-operator-controls button").length);
 assert.deepEqual({sheet,answers},before);
});
test("page capacities, independent answer key and continuous numbering preserve all tasks",()=>{
 assert.deepEqual(orderOperationsFullPageCounts("calculate"),[16,36,56]);assert.deepEqual(orderOperationsFullPageCounts("error"),[6,14,22,30,38,46,54]);
 for(const taskType of ORDER_OPERATIONS_MODES){
  const taskCount=orderOperationsFullPageCounts(taskType)[1],sheet=generateOrderOperationsWorksheet({...DEFAULT_ORDER_OPERATIONS_SETTINGS,taskType,taskCount},"pt",false,seeded(12));
  const pages=orderOperationsPrintPages(sheet.tasks,taskType);assert.equal(pages.length,2);assert.deepEqual(pages.flatMap(p=>p.tasks),sheet.tasks);
  const $=load(renderToStaticMarkup(<View worksheet={sheet} printMode/>));assert.equal($(".length-page").length,2);assert.equal($(".order-key").length,0);
  assert.deepEqual($(".length-number").toArray().map(e=>Number($(e).text())),Array.from({length:taskCount},(_,i)=>i+1));
 }
});
test("Space adapter, snapshot and saved editor recognise the new type without a geometry fallback",()=>{
 const sheet=generateOrderOperationsWorksheet(DEFAULT_ORDER_OPERATIONS_SETTINGS),derived=getAssignmentDerivedState({mathWorksheet:sheet},{contentType:"order_operations_worksheet"});
 assert.equal(derived.isOrderOperationsAssignment,true);assert.equal(derived.isFunctionsAssignment,false);assert.equal(derived.isGeometryAssignment,false);assert.deepEqual(derived.orderOperationsWorksheet,sheet);
 assert.equal(hasAssignmentSnapshotContent({mathWorksheet:sheet}),true);assert.equal(mathEditorHref("nb","saved","order_operations"),"/nb/producer/math/order-operations?edit=saved");
});
test("worked steps use Firestore-compatible objects instead of nested arrays",()=>{
 const sheet=generateOrderOperationsWorksheet({...DEFAULT_ORDER_OPERATIONS_SETTINGS,taskType:"error",level:"advanced",taskCount:6});
 function visit(value:unknown,inArray=false):void {
  if(Array.isArray(value)){assert.equal(inArray,false,"Firestore rejects arrays directly inside arrays");for(const item of value)visit(item,true);}
  else if(value&&typeof value==="object")for(const item of Object.values(value))visit(item,false);
 }
 visit(sheet);assert.ok(sheet.tasks.every(task=>task.steps.length>1&&task.steps.every(step=>Array.isArray(step.tokens))));
});
test("generation route returns canonical worksheets and rejects invalid requests",async()=>{
 const response=await POST(new Request("http://local",{method:"POST",body:JSON.stringify({settings:DEFAULT_ORDER_OPERATIONS_SETTINGS,language:"en",showAnswerKey:true})}));assert.equal(response.status,200);assert.ok(sanitizeOrderOperationsWorksheet((await response.json()).worksheet));
 for(const payload of [{settings:{taskType:"bad"}},null,[]])assert.equal((await POST(new Request("http://local",{method:"POST",body:JSON.stringify(payload)}))).status,400);
});
