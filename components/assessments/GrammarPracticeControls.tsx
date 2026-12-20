"use client";
import Link from "next/link";
import {getGrammarEditorCopy,editorLanguageLabel,editorFocusLabel,editorLevelLabel} from "@/lib/grammarTests/editorCopy";
import { GRAMMAR_TASK_COUNTS } from "@/lib/grammarTests/types";
import { GRAMMAR_PRACTICE_HREF,PRACTICE_AREAS,PRACTICE_LANGUAGES,practiceTopics,practiceLevels,selectPracticeLanguage,canFetchPreparedWorksheet,type PracticeSelection } from "@/lib/grammarTests/catalog";
import { PORTUGUESE_PRACTICE_CREATION_ENABLED } from "@/lib/grammarTests/availability";

export default function GrammarPracticeControls({selection,onChange,topic,onTopicChange,onPrepared,onGenerate,busy,hasWorksheet,locale}:{
  selection:PracticeSelection;onChange:(selection:PracticeSelection)=>void;topic:string;onTopicChange:(value:string)=>void;
  onPrepared:()=>void;onGenerate:()=>void;busy:boolean;hasWorksheet:boolean;locale:string;
}){
  const copy=getGrammarEditorCopy(locale);
  const topics=practiceTopics(selection.language),levels=practiceLevels(selection.language),areas=PRACTICE_AREAS.filter(area=>topics.some(topic=>topic.area===area.id));
  return <section aria-labelledby="grammar-selection-title">
    <h2 id="grammar-selection-title">{copy.selection}</h2>
    <fieldset className="grammar-selection" disabled={busy||hasWorksheet}>
      <legend className="grammar-sr">{copy.settings}</legend>
      <label htmlFor="grammar-language">{copy.language}</label><select id="grammar-language" value={selection.language} onChange={event=>onChange(selectPracticeLanguage(selection,event.target.value as PracticeSelection["language"]))}>{PRACTICE_LANGUAGES.filter(language=>language.id==="nb"||PORTUGUESE_PRACTICE_CREATION_ENABLED||hasWorksheet&&selection.language===language.id).map(language=><option value={language.id} key={language.id}>{editorLanguageLabel(language.id,locale)}</option>)}</select>
      <p className="grammar-help">{copy.languageHelp}{selection.language==="pt-BR"?` ${copy.pilotHelp}`:""}</p>
      <label htmlFor="grammar-area">{copy.area}</label><select id="grammar-area" value={selection.area} onChange={event=>{const area=event.target.value as PracticeSelection["area"];onChange({...selection,area,focus:topics.find(item=>item.area===area)!.id});}}>{areas.map(area=><option value={area.id} key={area.id}>{area.id==="grammar"?copy.grammar:copy.spelling}</option>)}</select>
      <label htmlFor="grammar-focus">{copy.focus}</label><select id="grammar-focus" value={selection.focus} onChange={event=>onChange({...selection,focus:event.target.value as PracticeSelection["focus"]})}>{topics.filter(item=>item.area===selection.area).map(item=><option value={item.id} key={item.id}>{editorFocusLabel(item.id,selection.language,locale)}</option>)}</select>
      <div className="grammar-grid"><div><label htmlFor="grammar-level">{copy.level}</label><select id="grammar-level" value={selection.level} onChange={event=>onChange({...selection,level:event.target.value as PracticeSelection["level"]})}>{levels.map(level=><option value={level} key={level}>{editorLevelLabel(level,locale)}</option>)}{hasWorksheet&&!levels.includes(selection.level)&&<option value={selection.level}>{selection.level} – {copy.savedSet}</option>}</select></div>
      <div><label htmlFor="grammar-count">{copy.count}</label><select id="grammar-count" value={selection.count} onChange={event=>onChange({...selection,count:Number(event.target.value)})}>{GRAMMAR_TASK_COUNTS.map(count=><option value={count} key={count}>{count}</option>)}</select></div></div>
      <p className="grammar-help">{copy.levelHelp}</p>
    </fieldset>
    {!hasWorksheet?<>
      <p className="grammar-help">{copy.preparedHelp}</p>
      <div className="grammar-source-actions"><button type="button" className="grammar-primary" disabled={busy||!canFetchPreparedWorksheet(selection)} onClick={onPrepared}>{copy.prepared}</button></div>
      {selection.language==="nb"?<fieldset className="grammar-selection grammar-ai-selection" disabled={busy}>
        <legend className="grammar-sr">{copy.aiLegend}</legend>
        <label htmlFor="grammar-topic">{copy.topic}</label><textarea id="grammar-topic" value={topic} maxLength={1500} placeholder={copy.topicPlaceholder} onChange={event=>onTopicChange(event.target.value)}/>
        <div className="grammar-source-actions"><button type="button" disabled={busy||!levels.includes(selection.level)} onClick={onGenerate}>{copy.generate}</button></div>
      </fieldset>:<p className="grammar-help">{copy.pilotNoAI}</p>}
    </>:<div className="grammar-open-status"><p role="status">{copy.opened}</p><Link href={`/${locale}${GRAMMAR_PRACTICE_HREF}`} target="_blank" rel="noopener noreferrer">{copy.newTab}</Link><p className="grammar-help">{copy.keepDraft}</p></div>}
  </section>;
}
