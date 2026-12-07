import {validGrammarTaskCount,type GrammarFocus,type GrammarLevel,type GrammarTask} from "./types";
import { ADJECTIVE_BANK } from "./adjectiveBank";
import { isPracticeLevel } from "./catalog";
export type GrammarTarget={frame:string;focus:GrammarTask["focus"];options:string[];correctAnswer:string};
const verbRows=[
  ["har ___","spist","spise","spiser"],["skal ___","lese","leser","leste"],["kan ___","skrive","skriver","skrevet"],
  ["å ___","kjøpe","kjøper","kjøpte"],["hadde ___","drukket","drikke","drikker"],["må ___","gå","går","gikk"],
  ["har ___","sett","se","ser"],["å ___","spille","spiller","spilt"],["vil ___","reise","reiser","reiste"],["har ___","vært","være","er"],
  ["bør ___","tenke","tenker","tenkte"],["har ___","flyttet","flytte","flytter"],["skal ___","sende","sender","sendte"],["har ___","funnet","finne","finner"],["kan ___","hjelpe","hjelper","hjalp"]
];
const advancedVerbs=[
  ["har ___","vurdert","vurdere","vurderer"],["skal ___","begrunne","begrunner","begrunnet"],["kan ___","forstå","forstår","forstod"],
  ["å ___","undersøke","undersøker","undersøkte"],["hadde ___","beskrevet","beskrive","beskriver"],["må ___","avklare","avklarer","avklart"],
  ["har ___","foreslått","foreslå","foreslår"],["å ___","drøfte","drøfter","drøftet"],["vil ___","gjennomføre","gjennomfører","gjennomførte"],["har ___","bidratt","bidra","bidrar"],
  ["bør ___","presisere","presiserer","presiserte"],["har ___","oppdaget","oppdage","oppdager"],["skal ___","sammenligne","sammenligner","sammenlignet"],["har ___","utviklet","utvikle","utvikler"],["kan ___","anvende","anvender","anvendte"]
];
const nounRows=[
  ["to ___","biler","bil","bilen"],["denne ___","bussen","buss","busser"],["de nye ___","husene","hus","huset"],
  ["flere ___","bøker","bok","boken"],["mitt ___","eple","eplet","epler"],["disse ___","syklene","sykkel","sykler"],
  ["min ___","venn","vennen","venner"],["et ___","rom","rommet","rommene"],["mine ___","oppgaver","oppgave","oppgaven"],["dette ___","området","område","områder"],
  ["tre ___","kopper","kopp","koppen"],["den varme ___","suppen","suppe","supper"],["en ___","stol","stolen","stoler"],["våre ___","barn","barnet","barna"],["alle ___","vinduene","vindu","vinduet"]
];
const advancedNouns=[
  ["to ___","forslag","forslaget","forslagene"],["denne ___","vurderingen","vurdering","vurderinger"],["de nye ___","tiltakene","tiltak","tiltaket"],
  ["flere ___","begrunnelser","begrunnelse","begrunnelsen"],["mitt ___","standpunkt","standpunktet","standpunktene"],["disse ___","undersøkelsene","undersøkelse","undersøkelser"],
  ["min ___","erfaring","erfaringen","erfaringer"],["et ___","argument","argumentet","argumentene"],["mine ___","innvendinger","innvending","innvendingen"],["dette ___","perspektivet","perspektiv","perspektiver"],
  ["tre ___","beslutninger","beslutning","beslutningen"],["den grundige ___","analysen","analyse","analyser"],["en ___","sammenheng","sammenhengen","sammenhenger"],["våre ___","resultater","resultat","resultatet"],["alle ___","konklusjonene","konklusjon","konklusjonen"]
];
const ogAaRows=[
  ["liker ___","å"],["leser ___ skriver","og"],["ønsker ___","å"],["foreldre ___ barn","og"],["prøver ___","å"],
  ["snakker ___ lytter","og"],["planlegger ___","å"],["kaffe ___ te","og"],["begynner ___","å"],["jobber ___ studerer","og"],
  ["håper ___","å"],["brød ___ melk","og"],["huske ___","å"],["synger ___ spiller","og"],["lyst til ___","å"]
];
const denDetRows=[
  ["___ blå jakken","den"],["___ store huset","det"],["___ siste bussen","den"],["___ lille vinduet","det"],["___ nye boken","den"],
  ["___ røde eplet","det"],["___ grønne sykkelen","den"],["___ gamle bordet","det"],["___ første oppgaven","den"],["___ lyse rommet","det"],
  ["___ varme genseren","den"],["___ nye biblioteket","det"],["___ rolige hunden","den"],["___ gamle bildet","det"],["___ billige stolen","den"]
];
/** Curated forms keep accepted variants and different lemmas out of the distractors. The model supplies context. */
export function grammarTargets(level:GrammarLevel,focus:GrammarFocus,count=10):GrammarTarget[]{
  if(!validGrammarTaskCount(count))throw Error("Ugyldig antall grammatikkoppgaver.");
  if(focus==="adjective")return ADJECTIVE_BANK[isPracticeLevel(level)?level:"B2"].slice(0,count).map(row=>({frame:row.frame,correctAnswer:row.correctAnswer,options:[row.correctAnswer,...row.alternatives],focus}));
  const advanced=["B2","C1","C2"].includes(level);
  const words=(rows:string[][],kind:"og_aa"|"den_det")=>rows.map(([frame,correctAnswer])=>({frame,correctAnswer,focus:kind,options:kind==="og_aa"?["og","å"]:["den","det"]}));
  if(focus==="mixed_words")return [...words(ogAaRows.slice(0,Math.ceil(count/2)),"og_aa"),...words(denDetRows.slice(0,Math.floor(count/2)),"den_det")];
  if(focus==="og_aa")return words(ogAaRows.slice(0,count),"og_aa");if(focus==="den_det")return words(denDetRows.slice(0,count),"den_det");
  return (focus==="verb"?advanced?advancedVerbs:verbRows:advanced?advancedNouns:nounRows).slice(0,count).map(([frame,correctAnswer,...distractors])=>({frame,correctAnswer,options:[correctAnswer,...distractors],focus}));
}
