import type { GrammarFocus,GrammarTask,GrammarTest } from "./types";

export function acceptedReviewFixture(tasks:GrammarTask[]){
  return {distinct:true,items:tasks.map(task=>({id:task.id,completedSentence:task.prompt.replace("___",task.correctAnswer),reason:"Én riktig form og en naturlig, korrekt setning uten svarhint.",uniqueAnswer:true,correctKey:true,focusMatches:true,levelAppropriate:true,explanationCorrect:true,naturalWordOrder:true,spellingCorrect:true,punctuationCorrect:true,visiblePromptHint:null as {quote:string;reason:string}|null}))};
}

export function languageDraftFixture(){
  const prompts=[
    "I kantina har Maria allerede ___ lunsj.",
    "Etter timen skal Jonas ___ kapitlet til norsktimen.",
    "Læreren sier at vi kan ___ et sammendrag på tavla.",
    "Vi planlegger å ___ nye bøker til klasserommet.",
    "Før timen begynte, hadde Nina allerede ___ juice.",
    "Nå må alle elever ___ til gymsalen.",
    "I dag har vi ___ en spennende film på skolen.",
    "I friminuttet liker flere å ___ spill på nettbrettet.",
    "Neste uke vil klassen ___ på studietur til nabobyen.",
    "Skolens bibliotek har ___ åpent siden august.",
    "Før en viktig prøve bør du ___ godt gjennom oppgaven.",
    "Familien hennes har ___ til et annet fylke.",
  ];
  return {title:"Verb i en skolehverdag",tasks:prompts.map(prompt=>({prompt,explanation:"Ordene foran tomrommet bestemmer hvilken verbform som passer."}))};
}
const words:[string,string,string,"og_aa"|"den_det"][]=[
  ["Jeg liker ___ lese bøker.","å","Å står foran verbet i infinitiv.","og_aa"],
  ["Vi spiser brød ___ ost.","og","Og binder sammen brød og ost.","og_aa"],
  ["Du må huske ___ ta med nøkkelen.","å","Etter huske bruker vi her å og infinitiv.","og_aa"],
  ["Anna ___ Ali venter på bussen.","og","Og binder sammen de to navnene.","og_aa"],
  ["Han øver på ___ svømme.","å","Etter på følger her å og infinitiv.","og_aa"],
  ["Kan du gi meg ___ røde jakken?","den","Jakken er hankjønn i denne formen, så vi bruker den.","den_det"],
  ["Vi kjøpte ___ store huset ved sjøen.","det","Huset er intetkjønn, så vi bruker det.","den_det"],
  ["Jeg finner ikke ___ blå koppen.","den","Koppen er hankjønn, så vi bruker den.","den_det"],
  ["Hun åpnet ___ lille vinduet.","det","Vinduet er intetkjønn, så vi bruker det.","den_det"],
  ["De venter på ___ siste bussen.","den","Bussen er hankjønn, så vi bruker den.","den_det"],
];
export function grammarFixture(focus:GrammarFocus="mixed_words"):GrammarTest{
  const selected=focus==="mixed_words"?words:focus==="og_aa"||focus==="den_det"?Array.from({length:10},(_,index)=>{const item=words.filter(row=>row[3]===focus)[index%5];return [`${index<5?"I dag: ":"I morgen: "}${item[0]}`,...item.slice(1)] as typeof words[number];}):null;
  return {version:1,language:"nb",audioEnabled:false,title:"Ordvalg i hverdagen",level:"A2",focus,topic:"Hverdag",tasks:Array.from({length:10},(_,index)=>{
    const row=selected?.[index],verb=focus==="verb";
    return {id:`grammar-${index+1}`,order:index+1,type:"mcq",focus:row?.[3]??(verb?"verb":"noun"),
      prompt:row?.[0]??(verb?`Oppgave ${index+1}: Vi skal ___ en bok.`:`Oppgave ${index+1}: Jeg ser to ___.`),
      options:row?row[3]==="og_aa"?["og","å"]:["den","det"]:verb?["lese","leser","leste"]:["biler","bil","bilen"],correctAnswer:row?.[1]??(verb?"lese":"biler"),explanation:row?.[2]??(verb?"Etter skal bruker vi infinitiv uten å.":"Etter to bruker vi ubestemt flertall.")};
  })};
}
