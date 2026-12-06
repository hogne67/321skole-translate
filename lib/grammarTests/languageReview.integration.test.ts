import assert from "node:assert/strict";
import {after,before,beforeEach,mock,test} from "node:test";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getAuth,type DecodedIdToken} from "firebase-admin/auth";
import {getFirestore} from "firebase-admin/firestore";
import {Responses} from "openai/resources/responses/responses";
import {POST} from "../../app/api/grammar-tests/generate/route";
import {acceptedReviewFixture,languageDraftFixture} from "./fixtures";
import {parseGenerated} from "./generation";
import {getUsageAdmin} from "../usageAdmin";
import {getQuotaBucket} from "../featureAccess";

assert.equal(process.env.FIRESTORE_EMULATOR_HOST,"127.0.0.1:8314","Use only the isolated grammar preview emulator");
assert.equal(process.env.GOOGLE_CLOUD_PROJECT,"demo-grammar-practice-v2-20261130");
process.env.OPENAI_API_KEY="synthetic-language-review-no-network";
const app=initializeApp({projectId:process.env.GOOGLE_CLOUD_PROJECT}),db=getFirestore(app),uid="grammar-visible-hints-integration";
const month=new Date(),usageRef=db.doc(`users/${uid}/usage/${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,"0")}`);
const decoded={uid,email_verified:true,auth_time:Math.floor(Date.now()/1000),firebase:{sign_in_provider:"password"}} as DecodedIdToken;
type Draft=ReturnType<typeof languageDraftFixture>;
let drafts:Draft[]=[],audits:unknown[]=[],calls:{name:string;input:Record<string,unknown>;instructions:string}[]=[];
const parsed=(draft:Draft)=>parseGenerated(draft,"B1","verb","Skole",12)!.tasks;
before(()=>{
  mock.method(globalThis,"fetch",()=>{throw Error("HTTP/provider calls are disabled in this local route test");});
  mock.method(getAuth(app),"verifyIdToken",async()=>decoded);
  mock.method(Responses.prototype,"create",async(body:{text:{format:{name:string}};input:{content:string}[]})=>{
    const name=body.text.format.name,input=JSON.parse(body.input[1].content);calls.push({name,input,instructions:body.input[0].content});
    const output=name==="grammar_test"?drafts.shift():audits.shift();assert.ok(output,"Unexpected provider call; no real network is permitted");
    return {output_text:JSON.stringify(output)};
  });
});
beforeEach(async()=>{drafts=[];audits=[];calls=[];await db.doc(`users/${uid}`).set({role:"teacher",plan:"plus"});await usageRef.delete();});
after(async()=>{mock.restoreAll();await usageRef.delete();await db.doc(`users/${uid}`).delete();await deleteApp(app);});
const request=()=>new Request("http://synthetic.invalid/api/grammar-tests/generate",{method:"POST",headers:{Authorization:"Bearer synthetic","Content-Type":"application/json"},body:JSON.stringify({language:"nb",level:"B1",focus:"verb",count:12,topic:"Skole"})});
async function usage(){return (await getUsageAdmin(uid))[getQuotaBucket("producer_create_reading_test")]??0;}

for(const defect of ["capitalization","answer_revealed","punctuation"] as const)test(`local ${defect} is repaired before any reviewer sees it; only the accepted set consumes usage`,async()=>{
  const bad=languageDraftFixture(),good=languageDraftFixture();
  if(defect==="capitalization")bad.tasks[4].prompt="FØr timen begynte, hadde Nina allerede ___ juice.";
  else if(defect==="answer_revealed")bad.tasks[6].prompt="Vi har aldri før sett noen så engasjert i prosjektet, men i dag har vi ___ noe spesielt.";
  else{bad.tasks[5].prompt="Vi må ___ til timen nå ellers blir vi forsinket.";good.tasks[5].prompt="Vi må ___ til timen nå, ellers blir vi forsinket.";}
  drafts=[bad,good];audits=[acceptedReviewFixture(parsed(good))];
  const response=await POST(request());assert.equal(response.status,200);const result=await response.json();assert.equal(result.test.tasks.length,12);
  assert.deepEqual(calls.map(call=>call.name),["grammar_test","grammar_test","grammar_review"]);
  assert.deepEqual(calls[1].input.previousDraft,bad);assert.ok(String(calls[1].input.correction).includes(defect));assert.equal(await usage(),1);
  if(defect==="punctuation")assert.equal(result.test.tasks[5].prompt,good.tasks[5].prompt);
});
test("a unique correct verb with unnatural word order still triggers repair of the full draft",async()=>{
  const bad=languageDraftFixture(),good=languageDraftFixture();bad.tasks[0].prompt="I kantina har Maria ___ allerede lunsj.";
  const failed=acceptedReviewFixture(parsed(bad));failed.items[0].naturalWordOrder=false;failed.items[0].reason="Allerede står unaturlig mellom partisippet og objektet.";
  drafts=[bad,good];audits=[failed,acceptedReviewFixture(parsed(good))];
  const response=await POST(request());assert.equal(response.status,200);assert.deepEqual(calls.map(call=>call.name),["grammar_test","grammar_review","grammar_test","grammar_review"]);
  const {test:result}=await response.json();assert.equal(result.tasks[0].prompt,good.tasks[0].prompt);assert.ok(String(calls[2].input.correction).includes("Allerede"));assert.equal(await usage(),1);
});
test("two failed language reviews return 422, expose no draft and consume no worksheet quota",async()=>{
  const draft=languageDraftFixture(),failed=acceptedReviewFixture(parsed(draft));failed.items[0].spellingCorrect=false;
  drafts=[draft,draft];audits=[failed,failed];const response=await POST(request());assert.equal(response.status,422);assert.equal((await response.json()).test,undefined);assert.equal(await usage(),0);assert.equal(calls.length,4);
});
for(const missing of ["spellingCorrect","punctuationCorrect"])test(`an incomplete audit missing ${missing} cannot bypass the language checks`,async()=>{
  const draft=languageDraftFixture(),failed=acceptedReviewFixture(parsed(draft));delete (failed.items[0] as Record<string,unknown>)[missing];
  drafts=[draft,draft];audits=[failed,failed];assert.equal((await POST(request())).status,422);assert.equal(await usage(),0);
});
test("two locally detected missing commas return 422 without review, draft or quota consumption",async()=>{
  const bad=languageDraftFixture();bad.tasks[5].prompt="Vi må ___ til timen nå ellers blir vi forsinket.";
  drafts=[bad,bad];const response=await POST(request());assert.equal(response.status,422);assert.equal((await response.json()).test,undefined);assert.equal(await usage(),0);assert.deepEqual(calls.map(call=>call.name),["grammar_test","grammar_test"]);
});
test("a negative punctuation audit for a different clause-boundary error triggers full draft repair",async()=>{
  const bad=languageDraftFixture(),good=languageDraftFixture();bad.tasks[5].prompt="Hvis vi må ___ nå blir vi forsinket.";good.tasks[5].prompt="Hvis vi må ___ nå, blir vi forsinket.";
  const audit=acceptedReviewFixture(parsed(bad));audit.items[5].punctuationCorrect=false;audit.items[5].reason="Sett komma etter den innledende hvis-setningen.";
  drafts=[bad,good];audits=[audit,acceptedReviewFixture(parsed(good))];const response=await POST(request());assert.equal(response.status,200);const result=await response.json();assert.equal(result.test.tasks[5].prompt,good.tasks[5].prompt);assert.deepEqual(calls.map(call=>call.name),["grammar_test","grammar_review","grammar_test","grammar_review"]);assert.ok(String(calls[2].input.correction).includes("punctuation"));assert.equal(await usage(),1);
});
for(const prompt of ["Vi må ___ til timen nå, ellers blir vi forsinket.","Vi må ___ nå, og det går ellers bra."])test(`valid punctuation passes in one attempt: ${prompt}`,async()=>{
  const good=languageDraftFixture();good.tasks[5].prompt=prompt;drafts=[good];audits=[acceptedReviewFixture(parsed(good))];const response=await POST(request());assert.equal(response.status,200);assert.equal((await response.json()).test.tasks[5].prompt,prompt);assert.deepEqual(calls.map(call=>call.name),["grammar_test","grammar_review"]);assert.equal(await usage(),1);
});
test("a quoted Hvor ellers question in a valid verb item passes the generation route",async()=>{
  const good=languageDraftFixture();good.tasks[2].prompt="«Hvor ellers blir vi forsinket?» kan du ___ på tavla.";
  drafts=[good];audits=[acceptedReviewFixture(parsed(good))];const response=await POST(request());assert.equal(response.status,200);assert.equal((await response.json()).test.tasks[2].prompt,good.tasks[2].prompt);assert.deepEqual(calls.map(call=>call.name),["grammar_test","grammar_review"]);assert.equal(await usage(),1);
});
test("an audit of a silently rewritten sentence cannot release the original bad draft",async()=>{
  const bad=languageDraftFixture();bad.tasks[0].prompt="I kantina har Maria ___ allerede lunsj.";
  const audit=acceptedReviewFixture(parsed(bad));audit.items[0].completedSentence="I kantina har Maria allerede spist lunsj.";
  drafts=[bad,bad];audits=[audit,audit];assert.equal((await POST(request())).status,422);assert.equal(await usage(),0);
});

test("the real explanation-only false rejection is accepted without stripping correct feedback",async()=>{
  const good=languageDraftFixture();
  good.tasks[0]={prompt:"I kantina har Maria ___ lunsj, ellers blir hun sulten i timen.",explanation:"Perfektum: 'har' krever perfektum partisipp (spist)."};
  drafts=[good];audits=[acceptedReviewFixture(parsed(good))];
  const response=await POST(request());assert.equal(response.status,200);
  const result=await response.json();assert.equal(result.test.tasks.length,12);assert.equal(result.test.tasks[0].explanation,good.tasks[0].explanation);
  assert.deepEqual(calls.map(call=>call.name),["grammar_test","grammar_review"]);
  const reviewInput=calls[1].input.test as {items:{studentVisible:Record<string,unknown>;answerMaterial:{correctAnswer:string;explanation:string}}[]};
  assert.deepEqual(Object.keys(reviewInput.items[0].studentVisible).sort(),["instruction","options","prompt"]);
  assert.equal(reviewInput.items[0].answerMaterial.correctAnswer,"spist");assert.equal(reviewInput.items[0].answerMaterial.explanation,good.tasks[0].explanation);
  assert.match(calls[1].instructions,/assess ONLY studentVisible.prompt/u);assert.match(calls[1].instructions,/shown only after correction/u);assert.equal(await usage(),1);
});

for(const repair of [true,false])test(`a concrete non-repeated hint in the visible prompt ${repair?"is repaired":"is rejected after two attempts"}`,async()=>{
  const bad=languageDraftFixture(),good=languageDraftFixture();bad.tasks[0].prompt+=" Tips: Velg formen som slutter på -t.";
  const failed=acceptedReviewFixture(parsed(bad));failed.items[0].visiblePromptHint={quote:"Velg formen som slutter på -t",reason:"Bare spist slutter på -t blant alternativene."};
  drafts=[bad,repair?good:bad];audits=[failed,repair?acceptedReviewFixture(parsed(good)):failed];
  const response=await POST(request());assert.equal(response.status,repair?200:422);
  const result=await response.json();if(repair)assert.equal(result.test.tasks[0].prompt,good.tasks[0].prompt);else assert.equal(result.test,undefined);
  assert.match(String(calls[2].input.correction),/visible answer hint.*Velg formen som slutter på -t/u);assert.equal(await usage(),repair?1:0);
});

test("two repeated verb answer forms still fail locally, without a reviewer or worksheet charge",async()=>{
  const bad=languageDraftFixture();bad.tasks[6].prompt="Vi har sett filmen, men i dag har vi ___ noe annet.";
  drafts=[bad,bad];const response=await POST(request());assert.equal(response.status,422);assert.equal((await response.json()).test,undefined);assert.equal(await usage(),0);
  assert.deepEqual(calls.map(call=>call.name),["grammar_test","grammar_test"]);
});

test("a factually incorrect explanation is rejected even when no learner-visible hint exists",async()=>{
  const bad=languageDraftFixture();bad.tasks[0].explanation="Spist er presens etter har.";
  const failed=acceptedReviewFixture(parsed(bad));failed.items[0].explanationCorrect=false;failed.items[0].reason="Spist er perfektum partisipp, ikke presens.";
  drafts=[bad,bad];audits=[failed,failed];const response=await POST(request());assert.equal(response.status,422);assert.equal((await response.json()).test,undefined);assert.equal(await usage(),0);
});

for(const source of ["explanation","answer_option"] as const)test(`a simulated false hint claim sourced only from ${source} returns 200 and preserves feedback`,async()=>{
  const good=languageDraftFixture();good.tasks[0]={prompt:"I kantina har Maria ___ lunsj, ellers blir hun sulten i timen.",explanation:"Perfektum: 'har' krever perfektum partisipp (spist)."};
  const audit=acceptedReviewFixture(parsed(good));audit.items[0].visiblePromptHint={quote:source==="explanation"?good.tasks[0].explanation:"spist",reason:"Feilaktig påstand om at eleven ser fasiten før innlevering."};
  drafts=[good];audits=[audit];const response=await POST(request());assert.equal(response.status,200);
  const result=await response.json();assert.equal(result.test.tasks.length,12);assert.equal(result.test.tasks[0].explanation,good.tasks[0].explanation);assert.equal(result.test.tasks[0].correctAnswer,"spist");
  assert.deepEqual(calls.map(call=>call.name),["grammar_test","grammar_review"]);assert.equal(await usage(),1);
});

for(const hint of [{quote:"Ukjent sitat fra ingen av flatene",reason:"Ukjent belegg"},{quote:"spist",reason:""},undefined])test(`unknown or malformed hint evidence still fails closed: ${JSON.stringify(hint)}`,async()=>{
  const good=languageDraftFixture(),invalid=acceptedReviewFixture(parsed(good));Object.assign(invalid.items[0],{visiblePromptHint:hint});
  drafts=[good,good];audits=[invalid,invalid];const response=await POST(request());assert.equal(response.status,422);assert.equal((await response.json()).test,undefined);
  assert.match(String(calls[2].input.correction),/invalid visible-hint audit/u);assert.equal(await usage(),0);
});
