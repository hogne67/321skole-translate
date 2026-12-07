"use client";
import Link from "next/link";
import { GRAMMAR_TASK_COUNTS } from "@/lib/grammarTests/types";
import { GRAMMAR_PRACTICE_HREF,PRACTICE_AREAS,PRACTICE_LANGUAGES,PRACTICE_TOPICS,PRACTICE_LEVELS,isPracticeLevel,type PracticeSelection } from "@/lib/grammarTests/catalog";

export default function GrammarPracticeControls({selection,onChange,topic,onTopicChange,onPrepared,onGenerate,busy,hasWorksheet,locale}:{
  selection:PracticeSelection;onChange:(selection:PracticeSelection)=>void;topic:string;onTopicChange:(value:string)=>void;
  onPrepared:()=>void;onGenerate:()=>void;busy:boolean;hasWorksheet:boolean;locale:string;
}){
  return <section aria-labelledby="grammar-selection-title">
    <h2 id="grammar-selection-title">1. Velg oppgaveark</h2>
    <fieldset className="grammar-selection" disabled={busy||hasWorksheet}>
      <legend className="grammar-sr">Innstillinger for neste oppgaveark</legend>
      <label htmlFor="grammar-language">Øvingsspråk</label><select id="grammar-language" value={selection.language} onChange={()=>onChange({...selection,language:"nb"})}>{PRACTICE_LANGUAGES.map(language=><option value={language.id} key={language.id}>{language.label}</option>)}</select>
      <p className="grammar-help">Øvingsspråket velges uavhengig av språket i plattformen. Bokmål er tilgjengelig nå.</p>
      <label htmlFor="grammar-area">Område</label><select id="grammar-area" value={selection.area} onChange={event=>{const area=event.target.value as PracticeSelection["area"];onChange({...selection,area,focus:PRACTICE_TOPICS.find(item=>item.area===area)!.id});}}>{PRACTICE_AREAS.map(area=><option value={area.id} key={area.id}>{area.label}</option>)}</select>
      <label htmlFor="grammar-focus">Emne</label><select id="grammar-focus" value={selection.focus} onChange={event=>onChange({...selection,focus:event.target.value as PracticeSelection["focus"]})}>{PRACTICE_TOPICS.filter(item=>item.area===selection.area&&(hasWorksheet||item.id!=="adjective")).map(item=><option value={item.id} key={item.id}>{item.label}</option>)}</select>
      <div className="grammar-grid"><div><label htmlFor="grammar-level">Nivå</label><select id="grammar-level" value={selection.level} onChange={event=>onChange({...selection,level:event.target.value as PracticeSelection["level"]})}>{PRACTICE_LEVELS.map(level=><option value={level} key={level}>{level==="A1Start"?"A1 Start":level}</option>)}{hasWorksheet&&!isPracticeLevel(selection.level)&&<option value={selection.level}>{selection.level} – lagret sett</option>}</select></div>
      <div><label htmlFor="grammar-count">Antall oppgaver</label><select id="grammar-count" value={selection.count} onChange={event=>onChange({...selection,count:Number(event.target.value)})}>{GRAMMAR_TASK_COUNTS.map(count=><option value={count} key={count}>{count}</option>)}</select></div></div>
      <p className="grammar-help">Nivået gjelder språket i setningene.</p>
    </fieldset>
    {!hasWorksheet?<>
      <p className="grammar-help">Hent et ferdig oppgaveark på valgt nivå.</p>
      <div className="grammar-source-actions"><button type="button" className="grammar-primary" disabled={busy||!isPracticeLevel(selection.level)} onClick={onPrepared}>Hent oppgaveark</button></div>
      <fieldset className="grammar-selection grammar-ai-selection" disabled={busy}>
        <legend className="grammar-sr">Lag et tematilpasset oppgaveark med KI</legend>
        <label htmlFor="grammar-topic">Tema for KI (valgfritt)</label><textarea id="grammar-topic" value={topic} maxLength={1500} placeholder="For eksempel bursdag, skole eller arbeid." onChange={event=>onTopicChange(event.target.value)}/>
        <div className="grammar-source-actions"><button type="button" disabled={busy||!isPracticeLevel(selection.level)} onClick={onGenerate}>Lag med KI</button></div>
      </fieldset>
    </>:<div className="grammar-open-status"><p role="status">Oppgavearket er åpent. Du kan tilpasse det nedenfor.</p><Link href={`/${locale}${GRAMMAR_PRACTICE_HREF}`} target="_blank" rel="noopener noreferrer">Lag et nytt oppgaveark i en ny fane</Link><p className="grammar-help">Det åpne utkastet blir bevart i denne fanen.</p></div>}
  </section>;
}
