"use client";

import { useEffect, useId, useRef, useState, type Ref } from "react";
import MathText from "../MathTextSupport";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import { coordinatesAnswerPoints, coordinatesClosed, coordinatesExpected, coordinatesLabel, coordinatesTaskAnswer, coordinatesTaskPrompt, getCoordinatesCopy, gradeCoordinatesTask, gradeCoordinatesWorksheet, readCoordinatesAnswer, type CoordinatesAnswer, type CoordinatesSettings, type CoordinatesTask, type CoordinatesWorksheet } from "@/lib/math/coordinates/worksheet";
import { coordinatesPrintPages } from "@/lib/math/coordinates/printLayout";
import CoordinatesGrid from "./CoordinatesGrid";
import "../length/length.css";
import "./coordinates.css";

function CoordinatesTaskCard({ task, settings, language, number, value, onChange, readOnly, printMode, showAutoCheck }: {
  task: CoordinatesTask; settings: CoordinatesSettings; language: string; number: number; value: unknown; onChange?: (value: CoordinatesAnswer) => void;
  readOnly: boolean; printMode: boolean; showAutoCheck: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const feedbackId = useId();
  const copy = getCoordinatesCopy(language), common = getMeasurementCopy(language), answer = readCoordinatesAnswer(printMode ? undefined : value, task.points.length);
  const label = `${common.task} ${number}`, reflected = task.type === "reflect", plot = task.type !== "read_points", result = gradeCoordinatesTask(task, value);
  const showFeedback = showAutoCheck && !printMode;
  const expected = coordinatesExpected(task);
  const status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : result.isPartial ? "partial" : "wrong";
  const statusLabel = !result.isAnswered ? common.unanswered : result.isCorrect ? common.correct : result.isPartial ? copy.partial : common.wrong;
  const descriptionId = feedbackId + "-result";
  function update(index: number, point: { x: string; y: string }) { onChange?.({ points: answer.points.map((p, i) => i === index ? point : p) }); }
  return <div className={"length-task coordinates-task" + (showFeedback ? " length-marked length-status-" + status : "")} role="group" aria-label={label + (showFeedback ? " — " + statusLabel : "")} aria-describedby={showFeedback ? descriptionId : undefined} data-answer-status={showFeedback ? status : undefined} data-task-type={task.type}>
    <div className="coordinates-heading"><span className="length-number">{number}</span><strong><MathText text={coordinatesTaskPrompt(task, language)} /></strong></div>
    {task.type === "place_points" || task.type === "draw_figure" ? <p className="coordinates-targets">{task.points.map((p, i) => <span key={i}>{coordinatesLabel(i)} = ({p.x}, {p.y})</span>)}</p> : null}
    {plot && !printMode && !readOnly ? <div className="coordinates-point-picker"><span>{copy.activePoint}:</span>{task.points.map((_, i) => <button type="button" key={i} aria-label={`${label}: ${copy.activePoint} ${coordinatesLabel(i, reflected)}`} aria-pressed={activeIndex === i} onClick={() => setActiveIndex(i)}>{coordinatesLabel(i, reflected)}</button>)}</div> : null}
    <CoordinatesGrid settings={settings} language={language} label={label} sourcePoints={task.type === "read_points" || reflected ? task.points : []} sourceClosed={reflected && coordinatesClosed(task)}
      answerPoints={plot && !printMode ? coordinatesAnswerPoints(value, task.points.length) : []} answersClosed={coordinatesClosed(task)} reflected={reflected} reflectionAxis={reflected ? task.axis : undefined} activeIndex={activeIndex}
      feedback={plot && showFeedback ? { expected, correctByPoint: result.byPoint.map(point => point.isCorrect) } : undefined}
      onSelect={plot && !printMode && !readOnly ? point => update(activeIndex, { x: String(point.x), y: String(point.y) }) : undefined} />
    <p className="coordinates-scale">{copy.gridStep.replace("{step}", String(settings.step))}</p>
    {settings.showSupport ? <p className="coordinates-hint"><MathText text={reflected ? copy.reflectHint : copy.readHint} /></p> : null}
    {plot && !printMode && !readOnly ? <p className="coordinates-hint">{copy.plotHint}</p> : null}
    {!printMode || task.type === "read_points" ? <div className="coordinates-answer-fields">{answer.points.map((p, i) => <div className="coordinates-answer-row" key={i}><strong>{coordinatesLabel(i, reflected)}</strong><span>= (</span>{(["x", "y"] as const).map((axis, j) => {
      const fieldStatus = !p[axis].trim() ? "unanswered" : result.byPoint[i][axis === "x" ? "xCorrect" : "yCorrect"] ? "correct" : "wrong";
      const fieldId = feedbackId + "-" + i + "-" + axis;
      return <span className="coordinates-coordinate" key={axis}>{j === 1 ? <span>,</span> : null}{printMode ? <span className="coordinates-blank" /> : <span className="coordinates-field" data-coordinate-status={showFeedback ? fieldStatus : undefined}><input type="text" inputMode="text" autoComplete="off" maxLength={20} aria-label={`${label}: ${copy.point} ${coordinatesLabel(i, reflected)}, ${axis}`} aria-invalid={showFeedback && fieldStatus === "wrong" ? true : undefined} aria-describedby={showFeedback ? fieldId : undefined} value={p[axis]} readOnly={readOnly} onChange={event => update(i, { ...p, [axis]: event.target.value })} />{showFeedback ? <small id={fieldId}>{fieldStatus === "correct" ? common.correct : <>{fieldStatus === "unanswered" ? common.unanswered : common.wrong}<br />{common.correctAnswer}: {expected[i][axis]}</>}</small> : null}</span>}</span>;
    })}<span>)</span></div>)}</div> : null}
    {showFeedback ? <p id={descriptionId} className={"length-result " + (result.isCorrect ? "length-correct" : result.isPartial ? "coordinates-partial" : result.isAnswered ? "length-wrong" : "length-unanswered")}><strong>{statusLabel}{result.isPartial ? ` (${Math.round(result.points * 100)}%)` : ""}</strong>{!result.isCorrect ? <span> · {common.correctAnswer}: {coordinatesTaskAnswer(task)}</span> : null}</p> : null}
  </div>;
}
export default function CoordinatesWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: {
  showSummary?: boolean; feedbackRequest?: number;
  worksheet: CoordinatesWorksheet; answersByTaskId?: Record<string, unknown>; onAnswerChange?: (id: string, value: CoordinatesAnswer) => void;
  readOnly?: boolean; showAutoCheck?: boolean; printMode?: boolean; printRef?: Ref<HTMLDivElement>;
}) {
  const summaryRef = useRef<HTMLElement>(null);
  const handledRequest = useRef(0);
  useEffect(() => {
    if (!feedbackRequest) { handledRequest.current = 0; return; }
    if (!showAutoCheck || !showSummary || printMode || feedbackRequest === handledRequest.current || !summaryRef.current) return;
    handledRequest.current = feedbackRequest;
    summaryRef.current.focus({ preventScroll: true });
    summaryRef.current.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  }, [feedbackRequest, showAutoCheck, showSummary, printMode]);
  const common = getMeasurementCopy(worksheet.language), copy = getCoordinatesCopy(worksheet.language), grade = gradeCoordinatesWorksheet(worksheet, answersByTaskId);
  const pages = printMode ? coordinatesPrintPages(worksheet.tasks) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  return <div ref={printRef} data-point-count={worksheet.settings.pointCount} className={`length-sheet coordinates-sheet${worksheet.settings.showSupport ? " coordinates-with-support" : ""}${printMode ? " length-paper" : ""}`}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page" key={page}>
      {page === 0 ? <>
        <div className="length-brand"><img src="/logo321ny.png" alt="321 skole" width={40} height={40} /><div><strong>321 skole</strong><small>321school.com</small></div><span>{common.worksheet}</span></div>
        <h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions} /></div>
        {printMode ? <div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div> : null}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary">
          <h3>{common.autoSummaryTitle}</h3>
          <p>{common.correct}: {grade.correctAuto} · {copy.partial}: {grade.partialAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p>
          <div className="length-summary-cards coordinates-summary-cards">{[[common.correct, grade.correctAuto], [copy.partial, grade.partialAuto], [common.wrong, grade.wrongAuto], [common.unanswered, grade.unansweredAuto], [common.score, grade.percentAuto == null ? "—" : grade.percentAuto + "%"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        </section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks coordinates-tasks">{tasks.map((task, i) => <CoordinatesTaskCard key={task.id} task={task} settings={worksheet.settings} language={worksheet.language} number={startIndex + i + 1} value={answersByTaskId[task.id]} onChange={value => onAnswerChange?.(task.id, value)} readOnly={readOnly} printMode={printMode} showAutoCheck={showAutoCheck} />)}</div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key coordinates-key"><h2>{common.answerKey}</h2><div>{worksheet.tasks.map((task, i) => <div className="coordinates-key-item" key={task.id}><p><strong>{i + 1}.</strong> {coordinatesTaskAnswer(task)}</p>{coordinatesClosed(task) || task.type === "reflect" ? <CoordinatesGrid settings={worksheet.settings} language={worksheet.language} sourcePoints={task.type === "reflect" ? task.points : []} sourceClosed={task.type === "reflect" && coordinatesClosed(task)} answerPoints={coordinatesExpected(task)} answersClosed={coordinatesClosed(task)} reflected={task.type === "reflect"} reflectionAxis={task.type === "reflect" ? task.axis : undefined} /> : null}</div>)}</div></section> : null}
  </div>;
}
