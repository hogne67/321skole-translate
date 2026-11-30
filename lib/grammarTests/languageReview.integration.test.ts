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
const app=initializeApp({projectId:process.env.GOOGLE_CLOUD_PROJECT}),db=getFirestore(app),uid="grammar-language-review-integration";
const month=new Date(),usageRef=db.doc(`users/${uid}/usage/${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,"0")}`);
const decoded={uid,email_verified:true,auth_time:Math.floor(Date.now()/1000),firebase:{sign_in_provider:"password"}} as DecodedIdToken;
type Draft=ReturnType<typeof languageDraftFixture>;
let drafts:Draft[]=[],audits:unknown[]=[],calls:{name:string;input:Record<string,unknown>}[]=[];
const parsed=(draft:Draft)=>parseGenerated(draft,"B1","verb","Skole",12)!.tasks;
before(()=>{
  mock.method(getAuth(app),"verifyIdToken",async()=>decoded);
  mock.method(Responses.prototype,"create",async(body:{text:{format:{name:string}};input:{content:string}[]})=>{
    const name=body.text.format.name,input=JSON.parse(body.input[1].content);calls.push({name,input});
    const output=name==="grammar_test"?drafts.shift():audits.shift();assert.ok(output,"Unexpected provider call; no real network is permitted");
    return {output_text:JSON.stringify(output)};
  });
});
beforeEach(async()=>{drafts=[];audits=[];calls=[];await db.doc(`users/${uid}`).set({role:"teacher",plan:"plus"});await usageRef.delete();});
after(async()=>{mock.restoreAll();await usageRef.delete();await db.doc(`users/${uid}`).delete();await deleteApp(app);});
const request=()=>new Request("http://synthetic.invalid/api/grammar-tests/generate",{method:"POST",headers:{Authorization:"Bearer synthetic","Content-Type":"application/json"},body:JSON.stringify({language:"nb",level:"B1",focus:"verb",count:12,topic:"Skole"})});
async function usage(){return (await getUsageAdmin(uid))[getQuotaBucket("producer_create_reading_test")]??0;}

for(const defect of ["capitalization","answer_revealed"] as const)test(`local ${defect} is repaired before any reviewer sees it; only the accepted set consumes usage`,async()=>{
  const bad=languageDraftFixture(),good=languageDraftFixture();
  if(defect==="capitalization")bad.tasks[4].prompt="FØr timen begynte, hadde Nina allerede ___ juice.";
  else bad.tasks[6].prompt="Vi har aldri før sett noen så engasjert i prosjektet, men i dag har vi ___ noe spesielt.";
  drafts=[bad,good];audits=[acceptedReviewFixture(parsed(good))];
  const response=await POST(request());assert.equal(response.status,200);const result=await response.json();assert.equal(result.test.tasks.length,12);
  assert.deepEqual(calls.map(call=>call.name),["grammar_test","grammar_test","grammar_review"]);
  assert.deepEqual(calls[1].input.previousDraft,bad);assert.ok(String(calls[1].input.correction).includes(defect));assert.equal(await usage(),1);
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
test("an old incomplete audit cannot bypass the new language checks",async()=>{
  const draft=languageDraftFixture(),failed=acceptedReviewFixture(parsed(draft));delete (failed.items[0] as Record<string,unknown>).spellingCorrect;
  drafts=[draft,draft];audits=[failed,failed];assert.equal((await POST(request())).status,422);assert.equal(await usage(),0);
});
test("an audit of a silently rewritten sentence cannot release the original bad draft",async()=>{
  const bad=languageDraftFixture();bad.tasks[0].prompt="I kantina har Maria ___ allerede lunsj.";
  const audit=acceptedReviewFixture(parsed(bad));audit.items[0].completedSentence="I kantina har Maria allerede spist lunsj.";
  drafts=[bad,bad];audits=[audit,audit];assert.equal((await POST(request())).status,422);assert.equal(await usage(),0);
});
