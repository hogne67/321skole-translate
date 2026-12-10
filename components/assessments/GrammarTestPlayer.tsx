"use client";
import { useId } from "react";
import { gradeGrammar,type GrammarTask } from "@/lib/grammarTests/types";
import { useGrammarAudio } from "@/lib/grammarTests/useGrammarAudio";
import type { GrammarAudioSource } from "@/lib/grammarTests/audio";
import { getGrammarCopy,grammarLanguage } from "@/lib/grammarTests/copy";

export default function GrammarTestPlayer({tasks,answers,onChange,disabled=false,showResults=false,audioEnabled=false,audioSource,language="nb"}:{tasks:GrammarTask[];answers:Record<string,unknown>;onChange?:(answers:Record<string,unknown>)=>void;disabled?:boolean;showResults?:boolean;audioEnabled?:boolean;audioSource?:GrammarAudioSource;language?:string}){
  const id=useId(),grade=showResults?gradeGrammar(tasks,answers):null;
  const audio=useGrammarAudio(audioEnabled?audioSource:undefined,showResults);
  const copy=getGrammarCopy(language);
  return <section className="grammar-player" lang={grammarLanguage(language)} aria-label={copy.title}>
    <p>{copy.instructions}</p>
    {audioEnabled&&<div className="grammar-audio-bar"><p>{showResults?copy.solutionHelp:copy.gapHelp}</p>{!audioSource&&<p>{copy.saveAudio}</p>}{audio.active&&<button type="button" onClick={audio.stop}>{copy.stop}</button>}{audio.error&&<p role="alert">{audio.error}</p>}</div>}
    {grade&&<p role="status" className="grammar-notice">{grade.correctAuto} {copy.of} {grade.totalAuto} {copy.correctPlural} · {grade.wrongAuto} {copy.wrongPlural} · {grade.unansweredAuto} {copy.unanswered}</p>}
    <ol>{tasks.map((task,index)=>{
      const [before,after]=task.prompt.split("___"),value=typeof answers[task.id]==="string"?answers[task.id] as string:"",entry=grade?.byTask[task.id];
      return <li key={task.id}><label htmlFor={`${id}-${task.id}`}><span className="grammar-sr">{copy.sentence} {index+1}: </span>{before}<select id={`${id}-${task.id}`} aria-label={`${copy.chooseWord} ${index+1}: ${task.prompt}`} value={task.options.includes(value)?value:""} disabled={disabled} onChange={event=>onChange?.({...answers,[task.id]:event.target.value})}><option value="">{copy.choose}</option>{task.options.map(option=><option key={option} value={option}>{option}</option>)}</select>{after}</label>
        {audioEnabled&&<button type="button" className="grammar-audio-button" disabled={!audioSource} aria-label={`${showResults?copy.listenSolution:copy.listenGap} ${index+1}`} aria-pressed={audio.active===task.id} onClick={()=>void audio.play(task.id)}>{audio.active===task.id?`◼ ${copy.playing}`:"🔊 " + (showResults?copy.listenSolution:copy.listenGap)}</button>}
        {entry&&<div className={`grammar-result ${entry.isCorrect?"grammar-correct":"grammar-wrong"}`}><strong>{!entry.studentAnswer?(language==="pt-BR"?"Em branco":"Ubesvart"):entry.isCorrect?copy.correct:copy.wrong}</strong> · {copy.answer}: {task.correctAnswer}<p>{task.explanation}</p></div>}
      </li>;
    })}</ol>
  </section>;
}
