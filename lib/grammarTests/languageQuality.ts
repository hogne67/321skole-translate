import type { GrammarTask } from "./types";

// Closed-class words cannot be brands/acronyms such as iPad or NTNU. Check these
// conservatively; spelling and naturalness of the remaining text need review.
const FUNCTION_WORDS = new Set("før etter allerede aldri alltid ikke ofte snart nå da når mens siden fordi hvis dersom selv om at som og eller men for så å den det de denne dette disse en et ei jeg du han hun vi dere dem min mitt mine din ditt dine sin sitt sine vår vårt våre til fra på av med uten hos over under mellom gjennom i har hadde skal skulle kan kunne må måtte vil ville bør burde er var blir ble være vært ha også bare både hver alle noen noe mange flere mest litt mer meget her der hvor hva hvem hvorfor hvordan hvilken hvilket hvilke".split(" "));
export type GrammarLanguageIssue = { taskId:string; code:"capitalization"|"answer_revealed"; reason:string };
export function canonicalSentence(value:string){return value.normalize("NFC").trim().replace(/\s+/gu," ");}

export function grammarLanguageIssues(tasks:Pick<GrammarTask,"id"|"prompt"|"explanation"|"focus"|"correctAnswer">[]):GrammarLanguageIssue[]{
  const issues:GrammarLanguageIssue[]=[];
  for(const task of tasks){
    for(const text of [task.prompt,task.explanation]){
      const malformed=Array.from(text.normalize("NFC").matchAll(/\p{L}+/gu),match=>match[0]).find(word=>{
        const lower=word.toLocaleLowerCase("nb"),capital=lower[0].toLocaleUpperCase("nb")+lower.slice(1);
        return FUNCTION_WORDS.has(lower)&&word!==lower&&word!==capital;
      });
      if(malformed)issues.push({taskId:task.id,code:"capitalization",reason:`Rett utilsiktet stor bokstav i «${malformed}». Bruk vanlig bokmålsrettskriving.`});
    }
    // Common function words may legitimately recur in og/å and den/det items.
    // In verb/noun items, copying the exact inflected answer into the context
    // gives away the form we are asking the learner to choose.
    if(task.focus==="verb"||task.focus==="noun"){
      const answer=task.correctAnswer.normalize("NFC").toLocaleLowerCase("nb");
      const context:string[]=task.prompt.normalize("NFC").toLocaleLowerCase("nb").match(/\p{L}+/gu)??[];
      if(context.includes(answer))issues.push({taskId:task.id,code:"answer_revealed",reason:`Fasitformen «${task.correctAnswer}» står allerede i setningen. Skriv en ny sammenheng uten å røpe svaret.`});
    }
  }
  return issues;
}
