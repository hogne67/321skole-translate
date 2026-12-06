"use client";
import { useEffect, useId, useRef, type Ref } from "react";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import { formatSequencesValue, getSequencesCopy, gradeSequencesTask, gradeSequencesWorksheet, parseSequencesNumber, readSequencesAnswer, sequencesAnswerText, sequencesExpected, sequencesFamily, sequencesFieldLabel, sequencesSolution, sequencesTaskPrompt, sequencesValues, type SequencesAnswer, type SequencesWorksheet } from "@/lib/math/sequences/worksheet";
import { sequencesPrintPages } from "@/lib/math/sequences/printLayout";
import SequenceSupport, { PatternFigures } from "./SequenceSupport";
import MathText from "../MathTextSupport";
import { numberLineAnswerParts, type NumberLineAnswer } from "@/lib/math/number-line/worksheet";
import NumberLineAnswerInput, { NumberLineText } from "../number-line/NumberLineAnswerInput";
import "../length/length.css";
import "../number-line/numberLine.css";
import "./sequences.css";

function FractionTermPreview({answer,language}:{answer:NumberLineAnswer;language:string}){
  if(!parseSequencesNumber(answer.value))return <>?</>;
  const format=answer.format??(/[.,]/.test(answer.value)?"decimal":"fraction");
  const parts=numberLineAnswerParts(answer,format,language,6);
  return <NumberLineText text={format==="decimal"?parts.decimal:`${parts.numerator}/${parts.denominator}`} language={language}/>;
}
function DrawingGrid({answer,label,readOnly,printMode,onChange,descriptionId}:{answer:SequencesAnswer;label:string;readOnly:boolean;printMode:boolean;onChange:(next:Partial<SequencesAnswer>)=>void;descriptionId?:string}){
  return <div className="sequences-drawing" role="group" aria-label={label} aria-describedby={descriptionId}>{Array.from({length:36},(_,i)=>printMode?<span key={i}/>:<button type="button" key={i} aria-label={`${label}: ${Math.floor(i/6)+1}, ${i%6+1}`} aria-pressed={answer.cells.includes(i)} disabled={readOnly} onClick={()=>onChange({cells:answer.cells.includes(i)?answer.cells.filter(n=>n!==i):[...answer.cells,i]})}/>)}</div>;
}
export default function SequencesWorksheetView({worksheet,answersByTaskId={},onAnswerChange,readOnly=false,showAutoCheck=false,printMode=false,printRef,showSummary=true,feedbackRequest=0}:{worksheet:SequencesWorksheet;answersByTaskId?:Record<string,unknown>;onAnswerChange?:(id:string,value:SequencesAnswer)=>void;readOnly?:boolean;showAutoCheck?:boolean;printMode?:boolean;printRef?:Ref<HTMLDivElement>;showSummary?:boolean;feedbackRequest?:number}){
  const summaryRef = useRef<HTMLElement>(null);
  const handledRequest = useRef(0);
  const feedbackId = useId();
  useEffect(() => {
    if (!feedbackRequest) { handledRequest.current = 0; return; }
    if (!showAutoCheck || !showSummary || printMode || feedbackRequest === handledRequest.current || !summaryRef.current) return;
    handledRequest.current = feedbackRequest;
    summaryRef.current.focus({ preventScroll: true });
    summaryRef.current.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [feedbackRequest, showAutoCheck, showSummary, printMode]);
  const common=getMeasurementCopy(worksheet.language),copy=getSequencesCopy(worksheet.language),grade=gradeSequencesWorksheet(worksheet,answersByTaskId);
  const pages=printMode?sequencesPrintPages(worksheet.tasks,worksheet.settings.taskType,worksheet.settings.showSupport):[{tasks:worksheet.tasks,startIndex:0}];
  return <div ref={printRef} className={`length-sheet sequences-sheet${printMode?" length-paper":""}${worksheet.settings.showSupport?" sequences-with-support":""}`}>
    {pages.map(({tasks,startIndex},page)=><section className="length-page" key={startIndex}>
      {page===0?<><div className="length-brand"><img src="/logo321ny.png" alt={worksheet.language==="nb"?"321 skole":"321 school"} width={40} height={40}/><div><strong>{worksheet.language==="nb"?"321 skole":"321 school"}</strong><small>321school.com</small></div><span>{common.worksheet}</span></div>
      <h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions}/></div>
      {printMode?<div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div>:<p className="sequences-note">{copy.checkNote}</p>}
      {showAutoCheck&&showSummary&&!printMode?<section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary">
        <h3>{common.autoSummaryTitle}</h3>
        <p>{common.correct}: {grade.correctAuto} · {copy.partialCount}: {grade.partialAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p>
        <div className="length-summary-cards sequences-summary-cards">{[[common.correct,grade.correctAuto],[copy.partialCount,grade.partialAuto],[common.wrong,grade.wrongAuto],[common.unanswered,grade.unansweredAuto],[common.score,grade.percentAuto==null?"—":grade.percentAuto+"%"]].map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      </section>:null}</>:<h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks sequences-tasks">{tasks.map((task,i)=>{
        const number=startIndex+i+1,label=`${common.task} ${number}`,answer=readSequencesAnswer(printMode?undefined:answersByTaskId[task.id]),result=gradeSequencesTask(task,answersByTaskId[task.id]);
        const change=(next:Partial<SequencesAnswer>)=>onAnswerChange?.(task.id,{...answer,...next});
        const showFeedback=showAutoCheck&&!printMode;
        const status=!result.isAnswered?"unanswered":result.isCorrect?"correct":result.isPartial?"partial":"wrong";
        const statusLabel=!result.isAnswered?common.unanswered:result.isCorrect?common.correct:result.isPartial?copy.partialCount:common.wrong;
        const descriptionId=feedbackId+"-"+number;
        const fractionTerms=task.notation==="fraction"&&task.type!=="figures";
        function field(key:string,className="sequences-field",blankClass="sequences-blank"){
          const fieldLabel=sequencesFieldLabel(task,key,worksheet.language),value=answer.fields[key]??"";
          const fieldStatus=!value.trim()?"unanswered":result.fields[key]?"correct":"wrong";
          const expected=result.correctAnswer[key];
          const correctValue=formatSequencesValue(expected,task.type==="rule"?(expected.d===1?"whole":"fraction"):task.notation,worksheet.language);
          const fractionField=fractionTerms||task.type==="rule"&&expected.d!==1;
          return <div className={className} key={key} data-field-status={showFeedback?fieldStatus:undefined}><span>{fieldLabel}</span>{printMode?fractionField?<span className={`sequences-paper-fraction ${blankClass}`}><span/><span/></span>:<span className={blankClass}/>:fractionField?<div className="number-line-answer"><NumberLineAnswerInput answer={{value,format:answer.formats?.[key]}} language={worksheet.language} label={`${label}: ${fieldLabel}`} readOnly={readOnly} invalid={showFeedback&&fieldStatus==="wrong"} describedBy={showFeedback?descriptionId+"-"+key:undefined} decimalPlaces={6} onChange={next=>change({fields:{...answer.fields,[key]:next.value},formats:{...answer.formats,[key]:next.format??"fraction"}})}/></div>:<input type="text" inputMode="text" aria-label={`${label}: ${fieldLabel}`} aria-invalid={showFeedback&&fieldStatus==="wrong"?true:undefined} aria-describedby={showFeedback?descriptionId+"-"+key:undefined} maxLength={40} autoComplete="off" readOnly={readOnly} value={value} onChange={event=>change({fields:{...answer.fields,[key]:event.target.value}})}/>}{showFeedback?<small id={descriptionId+"-"+key}>{fieldStatus==="correct"?common.correct:<>{fieldStatus==="unanswered"?common.unanswered:common.wrong} · {common.correctAnswer}: <NumberLineText text={correctValue} language={worksheet.language}/></>}</small>:null}</div>;
        }
        return <div className={`length-task sequences-task sequences-notation-${task.notation}${task.type==="figures"?" sequences-figure-task":""}${showFeedback?" length-marked length-status-"+status:""}`} role="group" aria-label={label+(showFeedback?" — "+statusLabel:"")} aria-describedby={showFeedback?descriptionId:undefined} data-answer-status={showFeedback?status:undefined} key={task.id} data-task-type={task.type}>
          <div className="sequences-heading"><span className="length-number">{number}</span><strong><MathText text={sequencesTaskPrompt(task,worksheet.language)}><NumberLineText text={sequencesTaskPrompt(task,worksheet.language)} language={worksheet.language}/></MathText></strong></div>
          {task.type==="figures"?<><PatternFigures task={task} language={worksheet.language}/><div className="sequences-figure-answer"><div><span>{copy.draw}</span><DrawingGrid answer={answer} label={`${label}: ${copy.draw}`} printMode={printMode} readOnly={readOnly} onChange={change} descriptionId={!printMode?descriptionId+"-drawing":undefined}/>{!printMode?<small id={descriptionId+"-drawing"} className="sequences-manual-note">{copy.teacherAssessed}</small>:null}</div><div className="sequences-answer-fields">{Object.keys(sequencesExpected(task)).map(key=>field(key))}</div></div></>:<>
            <p className="sequences-family"><MathText text={sequencesFamily(task,worksheet.language)}/></p>
            <div className="sequences-strip" role="group" aria-label={label}>{sequencesValues(task).map((v,index)=>task.hidden.includes(index)?fractionTerms&&!printMode?<span key={index} className="sequences-slot"><span>{sequencesFieldLabel(task,String(index),worksheet.language)}</span><span className="sequences-answer-preview"><FractionTermPreview answer={{value:answer.fields[String(index)]??"",format:answer.formats?.[String(index)]}} language={worksheet.language}/></span></span>:field(String(index),"sequences-slot","sequences-box"):<span className="sequences-given" key={index}><NumberLineText text={formatSequencesValue(v,task.notation,worksheet.language)} language={worksheet.language}/></span>)}</div>
            {task.type==="rule"||fractionTerms&&!printMode?<div className="sequences-answer-fields sequences-fraction-answers">{Object.keys(sequencesExpected(task)).map(key=>field(key))}</div>:null}
            {worksheet.settings.showSupport?<SequenceSupport task={task} language={worksheet.language}/>:null}
          </>}
          {printMode?<div className="sequences-working"><span>{copy.explanation}:</span><span/></div>:<label className="sequences-explanation">{copy.explanation}<textarea aria-label={`${label}: ${copy.explanation}`} rows={2} maxLength={2000} readOnly={readOnly} value={answer.working} onChange={event=>change({working:event.target.value})}/></label>}
          {showFeedback?<p id={descriptionId} className={"length-result "+(result.isCorrect?"length-correct":result.isPartial?"sequences-partial":result.isAnswered?"length-wrong":"length-unanswered")}><strong>{statusLabel}{result.isPartial?` (${Math.round(result.points*100)}%)`:""}</strong>{result.isPartial?<span> · {copy.partial}</span>:null}{!result.isCorrect?<span> · {common.correctAnswer}: <NumberLineText text={sequencesAnswerText(task,worksheet.language)} language={worksheet.language}/></span>:null}</p>:null}
        </div>;
      })}</div>
    </section>)}
    {printMode&&worksheet.showAnswerKey?<section className="length-key sequences-key"><h2>{common.answerKey}</h2><div>{worksheet.tasks.map((task,i)=><div key={task.id}><strong>{i+1}. <NumberLineText text={sequencesAnswerText(task,worksheet.language)} language={worksheet.language}/></strong><p><NumberLineText text={sequencesSolution(task,worksheet.language)} language={worksheet.language}/></p></div>)}</div></section>:null}
  </div>;
}
