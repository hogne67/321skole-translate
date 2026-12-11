import assert from "node:assert/strict";
import { before,after,beforeEach,mock,test } from "node:test";
import { initializeApp,deleteApp } from "firebase-admin/app";
import { getAuth,type DecodedIdToken } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import OpenAI from "openai";
import { Speech } from "openai/resources/audio/speech";
import { saveGrammar,loadGrammar } from "./saved.server";
import { createPracticeWorksheet } from "./practice";
import { DEFAULT_PRACTICE_SELECTION,selectPracticeLanguage } from "./catalog";
import { PORTUGUESE_PRACTICE_CREATION_ENABLED } from "./availability";
import type { GrammarTest } from "./types";
import { POST as generate } from "../../app/api/grammar-tests/generate/route";
import { POST as assign } from "../../app/api/teacher/spaces/[spaceId]/assign/route";
import { POST as submit } from "../../app/api/student/spaces/[spaceId]/lessons/[assignmentId]/submission/route";
import { POST as audio } from "../../app/api/grammar-tests/audio/route";
import { POST as feedback } from "../../app/api/teacher/ai-feedback/route";

const projectId="demo-grammar-ptbr-school-release-routes-20261211";
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,"127.0.0.1:8372");assert.equal(process.env.GOOGLE_CLOUD_PROJECT,projectId);assert.equal(process.env.OPENAI_API_KEY,"synthetic-ptbr-no-network");
const app=initializeApp({projectId}),db=getFirestore(app),owner={uid:"teacher",email_verified:true,firebase:{sign_in_provider:"oidc.feide"}} as DecodedIdToken;
const calls:{input:{content:string}[]}[]=[],speech:{input:string;instructions:string}[]=[];
const request=(uid:string,body:unknown)=>new Request("http://synthetic.invalid",{method:"POST",headers:{authorization:`Bearer ${uid}`,"content-type":"application/json"},body:JSON.stringify(body)});
async function existingWorksheet(test:GrammarTest){
  const id="existing-portuguese",revision="existing-v1";
  await db.doc(`lessons/${id}`).set({ownerId:"teacher",lessonType:"grammar_test",textType:"grammar_test",language:test.language,level:test.level,title:test.title,tasks:test.tasks,description:"Escolha a palavra ou a forma correta em cada frase.",grammarTest:test,grammarRevision:revision,grammarAudioEnabled:test.audioEnabled,status:"draft",visibility:"private",deletedAt:null});
  return{id,revision};
}
async function saveForRelease(test:GrammarTest){
  if(PORTUGUESE_PRACTICE_CREATION_ENABLED)return saveGrammar(owner,{test});
  await assert.rejects(saveGrammar(owner,{test}),{status:503});
  const previous=await existingWorksheet(test);return saveGrammar(owner,{...previous,test});
}
before(()=>{
  mock.method(globalThis,"fetch",()=>{throw Error("External HTTP/provider calls forbidden");});
  mock.method(getAuth(app),"verifyIdToken",async(uid:string)=>({...owner,uid}));
  mock.method(OpenAI.Responses.prototype,"create",async(body:{input:{content:string}[]})=>{calls.push(body);return{output_text:"SVARENE DINE\nDu valgte riktig i 10 av 12 oppgaver.\n\nØV VIDERE\nSe på adjektivformen i de to siste setningene."};});
  mock.method(Speech.prototype,"create",async(body:{input:string;instructions:string})=>{speech.push(body);return new Response(new Uint8Array([1,2,3]),{headers:{"content-type":"audio/mpeg"}});});
});
beforeEach(async()=>{
  calls.length=0;speech.length=0;
  for(const name of["users","spaces","lessons","spaceSubmissions","spaceMembers","ttsUsage"])await db.recursiveDelete(db.collection(name));
  for(const[uid,role]of[["teacher","teacher"],["other","teacher"],["pupil","student"]])await db.doc(`users/${uid}`).set({role,plan:"plus",...(uid==="pupil"?{studentAccessMode:"space_only"}:{})});
  await db.doc("spaces/room").set({ownerId:"teacher",title:"Synthetic Portuguese room",isOpen:true,status:"active"});
  await db.doc("spaces/foreign").set({ownerId:"other",title:"Other teacher",isOpen:true,status:"active"});
  await db.doc("spaceMembers/room_pupil").set({spaceId:"room",uid:"pupil",participantId:"pupil",role:"student",status:"active",active:true});
});
after(async()=>{mock.restoreAll();for(const name of["users","spaces","lessons","spaceSubmissions","spaceMembers","ttsUsage"])await db.recursiveDelete(db.collection(name));await deleteApp(app);});

test("saving rejects coerced language values without writing a worksheet",async()=>{
  for(const language of ["nb","pt-BR"] as const){
    const test=createPracticeWorksheet(language==="nb"?DEFAULT_PRACTICE_SELECTION:selectPracticeLanguage(DEFAULT_PRACTICE_SELECTION,"pt-BR"))!;
    for(const invalid of [[language],[[language]],null,{},[],0,true,"pt"," nb","pt-br"]){
      await assert.rejects(saveGrammar(owner,{test:{...test,language:invalid}}),{status:400});
    }
  }
  assert.equal((await db.collection("lessons").get()).size,0);
});
test("release policy keeps closed-phase language conversion blocked and always permits existing Portuguese editing",async()=>{
  const pt=createPracticeWorksheet(selectPracticeLanguage(DEFAULT_PRACTICE_SELECTION,"pt-BR"))!,nb=createPracticeWorksheet({...DEFAULT_PRACTICE_SELECTION,focus:"adjective"})!;
  if(!PORTUGUESE_PRACTICE_CREATION_ENABLED){const previous=await existingWorksheet(nb);await assert.rejects(saveGrammar(owner,{...previous,test:pt}),{status:503});assert.deepEqual((await loadGrammar("teacher",previous.id)).test,nb)}
  const previous=await existingWorksheet(pt),edited={...pt,title:"Adjetivos – versão editada"},saved=await saveGrammar(owner,{...previous,test:edited});assert.deepEqual((await loadGrammar("teacher",saved.id)).test,edited);
});

for(const[level,count]of[["A1Start",12],["A1",15]]as const)test(`Portuguese ${level}/${count} saves, shares and submits with authoritative grading`,async()=>{
  const test=createPracticeWorksheet({...selectPracticeLanguage(DEFAULT_PRACTICE_SELECTION,"pt-BR"),level,count})!,version=await saveForRelease(test);assert.deepEqual((await loadGrammar("teacher",version.id)).test,test);
  await assert.rejects(loadGrammar("other",version.id),{status:404});
  assert.equal((await assign(request("teacher",{sourceType:"myContent",sourceId:version.id}),{params:Promise.resolve({spaceId:"foreign"})})).status,403);
  const shared=await assign(request("teacher",{sourceType:"myContent",sourceId:version.id,language:"pt-BR"}),{params:Promise.resolve({spaceId:"room"})});assert.equal(shared.status,200);const{assignmentId}=await shared.json();
  const snapshot=(await db.doc(`spaces/room/lessons/${assignmentId}`).get()).data()!;assert.equal(snapshot.language,"pt-BR");assert.deepEqual(snapshot.tasks,test.tasks);assert.match(snapshot.description,/Escolha/);
  const answers=Object.fromEntries(test.tasks.map(t=>[t.id,t.correctAnswer]));answers[test.tasks[0].id]=test.tasks[0].options.find(x=>x!==test.tasks[0].correctAnswer)!;delete answers[test.tasks[1].id];
  const submitted=await submit(request("pupil",{payload:{uid:"pupil",participantId:"pupil",status:"submitted",answers,auto:{correctAuto:999}}}),{params:Promise.resolve({spaceId:"room",assignmentId})});assert.equal(submitted.status,200);const{submissionId}=await submitted.json();
  const nested=(await db.doc(`spaces/room/lessons/${assignmentId}/submissions/${submissionId}`).get()).data()!,index=(await db.doc(`spaceSubmissions/${submissionId}`).get()).data()!;
  assert.equal(nested.auto.correctAuto,count-2);assert.equal(nested.auto.wrongAuto,1);assert.equal(nested.auto.unansweredAuto,1);assert.deepEqual(nested.auto,index.auto);assert.equal(calls.length,0);assert.equal(speech.length,0);
});
test("Portuguese generation is rejected before model calls; existing optional audio uses Brazilian Portuguese",async()=>{
  const response=await generate(request("teacher",{language:"pt-BR",focus:"adjective",level:"A1",count:12,topic:"Dia a dia"}));assert.equal(response.status,400);assert.equal(calls.length,0);assert.equal((await db.collection("users/teacher/usage").get()).size,0);
  const test={...createPracticeWorksheet(selectPracticeLanguage(DEFAULT_PRACTICE_SELECTION,"pt-BR"))!,audioEnabled:true},version=await saveForRelease(test);
  const result=await audio(request("teacher",{lessonId:version.id,revision:version.revision,taskId:test.tasks[0].id,mode:"solution",language:"nb"}));assert.equal(result.status,200);assert.equal(speech.length,1);assert.match(speech[0].instructions,/Portuguese \(Brazil\)/);assert.equal(speech[0].input,"A casa é bonita.");
});
test("optional feedback identifies the exercise language and preserves quoted Portuguese and stored marking",async()=>{
  const set=createPracticeWorksheet(selectPracticeLanguage(DEFAULT_PRACTICE_SELECTION,"pt-BR"))!,answers=Object.fromEntries(set.tasks.map(t=>[t.id,t.correctAnswer]));
  await db.doc("spaces/room/lessons/task").set({lessonType:"grammar_test",title:set.title,language:set.language,tasks:set.tasks});
  const ref=db.doc("spaces/room/lessons/task/submissions/pupil");await ref.set({uid:"pupil",studentUid:"pupil",participantId:"pupil",spaceId:"room",assignmentId:"task",status:"submitted",answers,auto:{correctAuto:12},feedback:"Existing comment"});
  const response=await feedback(request("teacher",{spaceId:"room",assignmentId:"task",subId:"pupil",locale:"nb"}));assert.equal(response.status,200,await response.clone().text());assert.equal(calls.length,1);
  const data=JSON.parse(calls[0].input[1].content);assert.equal(data.exerciseLanguage,"Brazilian Portuguese");assert.equal(data.items[0].sentence,"A casa é ___.");assert.equal(data.items[0].correctAnswer,"bonita");assert.match(calls[0].input[0].content,/original exercise language/);assert.equal((await ref.get()).get("feedback"),"Existing comment");
});
