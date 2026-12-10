import { isPracticeLevel } from "@/lib/grammarTests/catalog";
import "server-only";
import OpenAI from "openai";
import { randomInt } from "node:crypto";
import { grammarTargets } from "@/lib/grammarTests/targets";
import { getRequestUserContext } from "@/lib/readingTests/generate.server";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { emailVerificationRequiredWebResponse } from "@/lib/emailVerificationGuard";
import { getFeatureStatusAdmin,consumeFeatureAdmin } from "@/lib/featureGuardAdmin";
import { GRAMMAR_FOCUSES,validGrammarTaskCount,type GrammarFocus,type GrammarLevel } from "@/lib/grammarTests/types";
import { generationSchema,generationInstructions,LEVEL_GUIDANCE,reviewSchema,REVIEW_INSTRUCTIONS,LANGUAGE_REVIEW_INSTRUCTIONS,parseGenerated,reviewAccepted,grammarReviewInput,visibleHintFeedback } from "@/lib/grammarTests/generation";
import {grammarLanguageIssues} from "@/lib/grammarTests/languageQuality";
export const runtime="nodejs";
export const maxDuration=120;
export async function POST(req:Request){
  let deadline:AbortSignal|undefined;
  try{
    const user=await getRequestUserContext(req);if(!user)return Response.json({error:"Logg inn for å lage en prøve."},{status:401});
    if(!(await getFeatureStatusAdmin({...user,feature:"producer_create_reading_test"})).allowed)return Response.json({error:"Prøvegeneratoren er ikke tilgjengelig for kontoen nå."},{status:403});
    const raw=await req.text();if(raw.length>8000)return Response.json({error:"For lang forespørsel."},{status:413});
    let body;try{body=JSON.parse(raw);}catch{return Response.json({error:"Ugyldig forespørsel."},{status:400});}
    if(body?.language==="pt-BR")return Response.json({error:"Bruk Hent oppgaveark for portugisisk (Brasil). KI-generering er ikke tilgjengelig på dette øvingsspråket ennå."},{status:400});
    if(!body||!isPracticeLevel(body.level)||!GRAMMAR_FOCUSES.includes(body.focus)||typeof body.topic!=="string"||body.topic.length>1500||body.language!==undefined&&body.language!=="nb")return Response.json({error:"Velg bokmål, et nivå fra A1 Start til B2 og emne."},{status:400});
    // Requests from an older editor omit count; preserve their ten-item contract.
    const count=body.count===undefined?10:body.count;
    if(!validGrammarTaskCount(count))return Response.json({error:"Velg 10, 12 eller 15 oppgaver."},{status:400});
    if(body.focus==="adjective")return Response.json({error:"Lagrede adjektivark kan åpnes og redigeres. Ny KI-generering av adjektivark er midlertidig satt på pause."},{status:503});
    const level=body.level as GrammarLevel,focus=body.focus as GrammarFocus,topic=body.topic.trim();
    if(!process.env.OPENAI_API_KEY)return Response.json({error:"Generatoren er midlertidig utilgjengelig."},{status:503});
    deadline=AbortSignal.timeout(110_000);const signal=AbortSignal.any([req.signal,deadline]),client=new OpenAI({maxRetries:0});
    let correction="",previousDraft:unknown=null;
    for(let attempt=0;attempt<2;attempt++){
      const generated=await client.responses.create({store:false,model:"gpt-5-mini",reasoning:{effort:"low"},max_output_tokens:Math.ceil(6500*count/10),text:{format:{type:"json_schema",name:"grammar_test",strict:true,schema:generationSchema(count)}},input:[{role:"system",content:generationInstructions(count)},{role:"user",content:JSON.stringify({level,levelGuidance:LEVEL_GUIDANCE[level],focus,topic,count,targets:grammarTargets(level,focus,count),previousDraft,correction})}]},{signal,timeout:45_000,maxRetries:0});
      let packet;try{packet=JSON.parse(generated.output_text);}catch{correction="Return complete valid JSON.";continue;}
      previousDraft=packet;
      const test=parseGenerated(packet,level,focus,topic,count);if(!test){correction=`Copy each exact supplied frame into its matching sentence, including the ___ gap. Return ${count} distinct complete sentences in target order.`;continue;}
      const languageIssues=grammarLanguageIssues(test.tasks);
      if(languageIssues.length){correction=`Repair every language issue, retaining the target order and all ${count} items: ${JSON.stringify(languageIssues)}`;continue;}
      const reviewed=await client.responses.create({store:false,model:"gpt-5-mini",reasoning:{effort:"low"},max_output_tokens:Math.ceil(8500*count/10),text:{format:{type:"json_schema",name:"grammar_review",strict:true,schema:reviewSchema(count)}},input:[{role:"system",content:REVIEW_INSTRUCTIONS+"\n"+LANGUAGE_REVIEW_INSTRUCTIONS},{role:"user",content:JSON.stringify({test:grammarReviewInput(test),levelGuidance:LEVEL_GUIDANCE[level]})}]},{signal,timeout:55_000,maxRetries:0});
      let audit;try{audit=JSON.parse(reviewed.output_text);}catch{audit=null;}
      if(!reviewAccepted(audit,test.tasks)){correction=`Fix the independent review's language/factual problems in the draft itself. For answer hints use only concrete evidence in studentVisible.prompt; do not remove correct answers from marking explanations. ${visibleHintFeedback(audit,test.tasks)}\nReview: ${reviewed.output_text}`;continue;}
      signal.throwIfAborted();await consumeFeatureAdmin({uid:user.uid,feature:"producer_create_reading_test"});
      for(const task of test.tasks){for(let i=task.options.length-1;i>0;i--){const j=randomInt(i+1);[task.options[i],task.options[j]]=[task.options[j],task.options[i]];}}
      return Response.json({test},{headers:{"Cache-Control":"private,no-store"}});
    }
    return Response.json({error:"Prøven bestod ikke innholdskontrollen. Prøv igjen med et enklere tema."},{status:422});
  }catch(error){
    if(error instanceof Error&&error.message==="EMAIL_VERIFICATION_REQUIRED")return emailVerificationRequiredWebResponse();
    return Response.json({error:"Kunne ikke lage prøven. Prøv igjen."},{status:req.signal.aborted?499:deadline?.aborted?504:accountErrorStatus(error)??(error instanceof OpenAI.APIConnectionTimeoutError?504:500)});
  }
}
