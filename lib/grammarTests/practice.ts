import {validGrammarTaskCount,type GrammarFocus,type GrammarTask,type GrammarTest} from "./types";
import { isPracticeLevel, type PracticeSelection } from "./catalog";
import { PRACTICE_BANK } from "./practiceBank";
import { PRACTICE_LEVEL_BANK } from "./practiceLevelBank";
import { ADJECTIVE_BANK } from "./adjectiveBank";
import { PT_BR_ADJECTIVE_BANK, PT_BR_PRACTICE_LEVELS } from "./ptBrAdjectiveBank";

export { GRAMMAR_PRACTICE_HREF } from "./catalog";

const OG_AA_SENTENCES = [
  { prompt: "Mina liker ___ lese før hun legger seg.", answer: "å", explanation: "Etter liker bruker vi her å foran infinitiven lese." },
  { prompt: "Vi har bestemt oss for ___ ta bussen.", answer: "å", explanation: "I uttrykket bestemt oss for å ta bruker vi infinitivsmerket å." },
  { prompt: "Jonas lager middag ___ dekker bordet.", answer: "og", explanation: "Og binder sammen de to handlingene lager middag og dekker bordet." },
  { prompt: "Husk ___ lukke vinduet før du går.", answer: "å", explanation: "Etter husk bruker vi her å foran infinitiven lukke." },
  { prompt: "På bordet står det kopper ___ glass.", answer: "og", explanation: "Og binder sammen substantivene kopper og glass." },
  { prompt: "Læreren forklarer ___ viser et eksempel.", answer: "og", explanation: "Og binder sammen de to handlingene forklarer og viser." },
  { prompt: "Hun håper ___ finne nøklene i sekken.", answer: "å", explanation: "Etter håper bruker vi å foran infinitiven finne." },
  { prompt: "Barna gleder seg til ___ besøke bestemor.", answer: "å", explanation: "I uttrykket gleder seg til å besøke bruker vi infinitivsmerket å." },
  { prompt: "Jeg tar på meg jakken ___ går ut.", answer: "og", explanation: "Og binder sammen de to handlingene tar på meg jakken og går ut." },
  { prompt: "Både Sara ___ Amir kommer på besøk.", answer: "og", explanation: "Det faste uttrykket både … og binder sammen de to navnene." },
  { prompt: "Det er hyggelig ___ spise sammen.", answer: "å", explanation: "Å står foran infinitiven spise." },
  { prompt: "Vi trenger brød ___ melk til frokost.", answer: "og", explanation: "Og binder sammen varene brød og melk." },
  { prompt: "Han prøver ___ åpne døren med nøkkelen.", answer: "å", explanation: "Etter prøver bruker vi her å foran infinitiven åpne." },
  { prompt: "Søsteren min synger ___ spiller gitar.", answer: "og", explanation: "Og binder sammen handlingene synger og spiller gitar." },
  { prompt: "De har lyst til ___ gå en tur.", answer: "å", explanation: "I uttrykket har lyst til å gå bruker vi infinitivsmerket å." },
] as const;

/** A fresh editable copy in the ordinary grammar format; opening never generates or saves content. */
export function createOgAaPractice(count=12): GrammarTest {
  if(!validGrammarTaskCount(count))throw Error("Ugyldig antall oppgaver.");
  return {
    version: 1, title: "Og eller å", language: "nb", level: "A2", focus: "og_aa",
    topic: "Og eller å i hverdagen", audioEnabled: false,
    tasks: OG_AA_SENTENCES.slice(0,count).map((sentence, index) => ({
      id: `og-aa-${index + 1}`, order: index + 1, type: "mcq", focus: "og_aa",
      prompt: sentence.prompt, options: index % 3 === 1 ? ["å", "og"] : ["og", "å"],
      correctAnswer: sentence.answer, explanation: sentence.explanation,
    })),
  };
}

export function createPracticeWorksheet(selection: PracticeSelection): GrammarTest | null {
  if(selection.language === "pt-BR"){
    if(selection.area!=="grammar"||selection.focus!=="adjective"||!PT_BR_PRACTICE_LEVELS.includes(selection.level as typeof PT_BR_PRACTICE_LEVELS[number])||!validGrammarTaskCount(selection.count))return null;
    const rows=PT_BR_ADJECTIVE_BANK[selection.level as keyof typeof PT_BR_ADJECTIVE_BANK];
    return {version:1,title:"Adjetivos – gênero e número",language:"pt-BR",level:selection.level,focus:"adjective",topic:"Dia a dia",audioEnabled:false,
      tasks:rows.slice(0,selection.count).map(([prompt,correctAnswer,explanation,...distractors],index)=>{
        const options=[correctAnswer,...distractors],offset=[1,0,2,1,2,0,0,2,1,2,0,1,0,1,2][index]%options.length;
        return {id:`pt-br-adjective-${index+1}`,order:index+1,type:"mcq",focus:"adjective",prompt,correctAnswer,explanation,options:[...options.slice(offset),...options.slice(0,offset)]};
      })};
  }
  if(selection.language!=="nb"||!isPracticeLevel(selection.level)||!validGrammarTaskCount(selection.count))return null;
  const level=selection.level;
  const makeTasks=(focus:Exclude<GrammarFocus,"mixed_words">):GrammarTask[]=>{
    if(level==="A2"&&focus==="og_aa")return createOgAaPractice(15).tasks;
    const rows=focus==="adjective"?ADJECTIVE_BANK[level].map(row=>[row.prompt,row.correctAnswer,row.explanation,...row.alternatives] as const):level==="A2"?PRACTICE_BANK[focus as Exclude<GrammarFocus,"og_aa"|"mixed_words"|"adjective">]:PRACTICE_LEVEL_BANK[level][focus];
    return rows.map(([prompt,correctAnswer,explanation,...distractors],index)=>{
      const options=focus==="den_det"?["den","det"]:focus==="og_aa"?["og","å"]:[correctAnswer,...distractors],offset=[1,0,2,1,2,0,0,2,1,2,0,1,0,1,2][index]%options.length;
      return {id:`${focus==="og_aa"?"og-aa":focus}-${index+1}`,order:index+1,type:"mcq",focus,prompt,correctAnswer,explanation,options:[...options.slice(offset),...options.slice(0,offset)]};
    });
  };
  const bank=selection.focus==="mixed_words"?[...makeTasks("og_aa").slice(0,Math.ceil(selection.count/2)),...makeTasks("den_det").slice(0,Math.floor(selection.count/2))]:makeTasks(selection.focus).slice(0,selection.count);
  const titles:Record<GrammarFocus,string>={og_aa:"Og eller å",den_det:"Den eller det",verb:"Riktig form av verbet",noun:"Riktig form av substantivet",adjective:"Riktig form av adjektivet",mixed_words:"Blandet ordvalg"};
  return {version:1,title:titles[selection.focus],language:"nb",level,focus:selection.focus,topic:level==="B2"?"Samfunn og arbeidsliv":"Hverdag",audioEnabled:false,tasks:bank.map((task,index)=>({...task,order:index+1}))};
}
