"use client";

import { useRef } from "react";
import { useLocale } from "next-intl";
import { ArrowRight, CaseUpper, CheckCircle2, CircleAlert, Hash, ImagePlus, Route, Shuffle } from "lucide-react";
import { IMAGE_TYPES, MAX_STOPS, type Guide, type GuideStop } from "@/lib/explore/guide";
import { MAX_REBUS_SOLUTION, MAX_REBUS_TEXT, type Rebus, type RebusClue } from "@/lib/explore/rebus";
import { canRequireCorrect, eligibleRebusTasks, rebusIssue, rebusSymbols } from "@/lib/explore/rebusGame";
import { stopTasks, taskLabel } from "@/lib/explore/tasks";
import { ExploreImage } from "./ExploreStopMedia";
import { exploreCopy } from "./copy";
import { rebusEditorCopy } from "./rebusEditorCopy";
import "./rebusEditor.css";

type Props = { guide: Guide; onChange: (next: Guide) => void };

function clueRow(rebus: Rebus, stop: GuideStop, index: number) {
  const clue = rebus.clues.find(item => item.stopId === stop.id);
  const tasks = eligibleRebusTasks(stop);
  const task = tasks.find(item => item.id === clue?.taskId);
  const allowCorrect = Boolean(task && canRequireCorrect(task));
  const invalid = Boolean(clue && (!task || (clue.when === "correct" && !allowCorrect)));
  return { stop, number: index + 1, clue, tasks, task, allowCorrect, invalid };
}

type Row = ReturnType<typeof clueRow>;

function nextSymbol(rebus: Rebus) {
  const remaining = rebusSymbols(rebus.solution);
  for (const clue of rebus.clues) {
    const index = remaining.indexOf(rebusSymbols(clue.symbol).join(""));
    if (index >= 0) remaining.splice(index, 1);
  }
  return remaining[0] ?? "";
}

// Keep the teacher's task choices. Fill unused stops only until every character has a home.
function distribute(rows: Row[], symbols: string[]): RebusClue[] {
  let spaces = symbols.length - rows.filter(row => row.clue).length;
  const clues: RebusClue[] = [];
  for (const { stop, tasks, clue } of rows) {
    const symbol = symbols[clues.length];
    if (clue) clues.push({ ...clue, symbol });
    else if (spaces > 0 && tasks.length) {
      clues.push({ stopId: stop.id, taskId: tasks[0].id, symbol, when: "answered" });
      spaces--;
    }
  }
  return clues;
}

function shuffle(clues: RebusClue[]) {
  const symbols = clues.map(clue => clue.symbol);
  for (let i = symbols.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [symbols[i], symbols[j]] = [symbols[j], symbols[i]];
  }
  if (clues.every((clue, i) => clue.symbol === symbols[i])) symbols.push(symbols.shift()!);
  return clues.map((clue, i) => ({ ...clue, symbol: symbols[i] }));
}

function ClueRow({ row, rebus, onChange, onOpenStop, single }: {
  row: Row; rebus: Rebus; onChange: (clues: RebusClue[]) => void; onOpenStop?: (id: string) => void; single?: boolean;
}) {
  const locale = useLocale();
  const ui = rebusEditorCopy(locale);
  const { stop, number, clue, tasks, task, allowCorrect, invalid } = row;
  const title = exploreCopy(locale).stop + " " + number;
  const symbols = [...new Set(rebusSymbols(rebus.solution))];
  const current = rebusSymbols(clue?.symbol ?? "").join("");
  const label = rebus.kind === "word" ? ui.letter : ui.digit;
  const allTasks = stopTasks(stop);
  function chooseTask(taskId: string) {
    const others = rebus.clues.filter(item => item.stopId !== stop.id);
    if (taskId) others.push({ stopId: stop.id, taskId, symbol: clue?.symbol || nextSymbol(rebus), when: "answered" });
    onChange(others);
  }
  function patch(values: Partial<RebusClue>) {
    onChange(rebus.clues.map(item => item.stopId === stop.id ? { ...item, ...values } : item));
  }
  return <div className="rebus-row" data-invalid={invalid} data-active={Boolean(clue)} data-single={single}>
    {!single && <div className="rebus-title">
      <span className="explore-number">{number}</span>
      <bdi>{stop.title.trim() || title}</bdi>
    </div>}
    {!tasks.length && !clue ? <div className="rebus-no-task">
      <small>{ui.empty}</small>
      {onOpenStop && <button type="button" className="explore-quiet-action" onClick={() => onOpenStop(stop.id)}
        aria-label={ui.edit + " · " + title}>{ui.edit}<ArrowRight size={14} aria-hidden /></button>}
    </div> : <>
      <label className="rebus-task">
        <span>{ui.task}</span>
        <select value={clue ? task?.id ?? ":" : ""} onChange={e => chooseTask(e.target.value)}
          aria-label={ui.task + " · " + title} aria-invalid={Boolean(clue && !task)}>
          <option value="">{ui.none}</option>
          {clue && !task && <option value=":" disabled>{ui.choose}</option>}
          {tasks.map(item => <option key={item.id} value={item.id}>
            {taskLabel(number, allTasks.findIndex(t => t.id === item.id))} · {item.prompt}
          </option>)}
        </select>
      </label>
      {clue && <>
        <label className="rebus-symbol">
          <span>{label}</span>
          <select value={current} onChange={e => patch({ symbol: e.target.value })}
            disabled={!symbols.length} aria-label={label + " · " + title} aria-invalid={!symbols.includes(current)}>
            <option value="">–</option>
            {current && !symbols.includes(current) && <option value={current} disabled>{current}</option>}
            {symbols.map(symbol => <option key={symbol}>{symbol}</option>)}
          </select>
        </label>
        <label className="rebus-when">
          <span>{ui.when}</span>
          <select value={clue.when} onChange={e => patch({ when: e.target.value as RebusClue["when"] })}
            aria-label={ui.when + " · " + title} aria-invalid={!allowCorrect && clue.when === "correct"}>
            <option value="answered">{task?.response === "check" && task.kind !== "choice" ? ui.checked : ui.answered}</option>
            <option value="correct" disabled={!allowCorrect}>{ui.correct}</option>
          </select>
        </label>
      </>}
    </>}
  </div>;
}

function exactAnswer(row: Row) {
  return row.task && row.task.kind !== "choice" && row.task.response !== "check"
    && (!row.allowCorrect || row.clue?.when === "correct");
}

export function RebusStopEditor({ guide, stop, onChange, onOpenEnding }: Props & {
  stop: GuideStop; onOpenEnding?: () => void;
}) {
  const ui = rebusEditorCopy(useLocale());
  const rebus = guide.rebus;
  const row = rebus && clueRow(rebus, stop, guide.stops.findIndex(item => item.id === stop.id));
  return <section className="rebus-stop">
    <div className="rebus-header">
      {rebus ? <strong>{ui.clue}</strong> : <small>{ui.noRebus}</small>}
      {onOpenEnding && <button type="button" className="explore-quiet-action" onClick={onOpenEnding}>
        {ui.open}<ArrowRight size={15} aria-hidden />
      </button>}
    </div>
    {rebus && row && <>
      <ClueRow single row={row} rebus={rebus} onChange={clues => onChange({ ...guide, rebus: { ...rebus, clues } })} />
      {exactAnswer(row) && <small>{ui.exact}</small>}
    </>}
  </section>;
}

export function RebusEditor({ guide, onChange, onChoose, onOpenStop, disabled }: Props & {
  onChoose: (file: File) => void; onOpenStop?: (id: string) => void; disabled: boolean;
}) {
  const locale = useLocale();
  const ui = rebusEditorCopy(locale);
  const copy = exploreCopy(locale);
  const input = useRef<HTMLInputElement>(null);
  const rebus = guide.rebus;
  const modes = [["normal", Route], ["word", CaseUpper], ["code", Hash]] as const;
  function changeKind(kind: typeof modes[number][0]) {
    if (kind === (rebus?.kind ?? "normal")) return;
    if (kind === "normal") {
      if (!rebus || !(rebus.solution || rebus.clues.length || rebus.text || rebus.image) || window.confirm(ui.remove)) {
        onChange({ ...guide, rebus: undefined });
      }
      return;
    }
    if ((rebus?.solution || rebus?.clues.some(clue => clue.symbol)) && !window.confirm(ui.replace)) return;
    onChange({ ...guide, rebus: { text: "", ...rebus, kind, solution: "",
      clues: rebus?.clues.map(clue => ({ ...clue, symbol: "" })) ?? [] } });
  }
  const switcher = <div className="rebus-modes" role="group" aria-label={ui.tab}>
    {modes.map(([kind, Icon]) => <button key={kind} type="button" aria-pressed={(rebus?.kind ?? "normal") === kind}
      onClick={() => changeKind(kind)}><Icon size={17} aria-hidden />{ui[kind]}</button>)}
  </div>;
  if (!rebus) return <section className="rebus-editor">{switcher}<p>{ui.intro}</p></section>;

  const update = (values: Partial<Rebus>) => onChange({ ...guide, rebus: { ...rebus, ...values } });
  const rows = guide.stops.map((stop, index) => clueRow(rebus, stop, index));
  const symbols = rebusSymbols(rebus.solution);
  const word = rebus.kind === "word";
  const issue = rebusIssue(guide);
  const missingTasks = rows.filter(row => row.tasks.length).length < symbols.length;
  const extra = rebus.clues.length > symbols.length;
  const invalid = rows.some(row => row.invalid);
  const count = rebus.clues.filter(clue => clue.symbol && clue.taskId).length;
  const status = !issue ? ui.ready : symbols.length > MAX_STOPS ? ui.tooLong.replace("{max}", String(MAX_STOPS))
    : issue === "solution" ? (word ? ui.wordFormat : ui.codeFormat)
    : invalid ? ui.invalid : missingTasks ? ui.needTasks : extra ? ui.extras
    : count < symbols.length ? ui.missing : ui.mismatch;
  return <fieldset className="rebus-editor" disabled={disabled}>
    {switcher}
    <div className="rebus-controls">
      <label>{ui[rebus.kind]}
        <input dir="auto" autoComplete="off" spellCheck={false} inputMode={word ? "text" : "numeric"}
          placeholder={word ? ui.wordPlaceholder : ui.codePlaceholder} maxLength={MAX_REBUS_SOLUTION}
          value={rebus.solution} onChange={e => update({ solution: e.target.value })} />
      </label>
      <button type="button" disabled={issue === "solution" || missingTasks || extra || invalid || !symbols.length}
        onClick={() => update({ clues: distribute(rows, symbols) })}>{ui.distribute}</button>
      <button type="button" disabled={Boolean(issue) || new Set(symbols).size < 2}
        onClick={() => update({ clues: shuffle(rebus.clues) })}><Shuffle size={15} aria-hidden />{ui.shuffle}</button>
    </div>
    <p>{ui.help}</p>
    <div role="status" className="rebus-state" data-ready={!issue} data-empty={!rebus.solution.trim()}>
      {issue ? <CircleAlert size={17} aria-hidden /> : <CheckCircle2 size={17} aria-hidden />}
      <span>{status}</span>
      {symbols.length > 0 && <strong>{ui.count.replace("{count}", String(count)).replace("{total}", String(symbols.length))}</strong>}
    </div>
    <div className="rebus-rows">
      {rows.map(row => <ClueRow key={row.stop.id} row={row} rebus={rebus} onOpenStop={onOpenStop}
        onChange={clues => update({ clues })} />)}
    </div>
    {rows.some(exactAnswer) && <small>{ui.exact}</small>}
    <section className="rebus-ending">
      <h3>{ui.ending}</h3>
      <label>{ui.finish}
        <textarea rows={4} maxLength={MAX_REBUS_TEXT} dir="auto" value={rebus.text}
          onChange={e => update({ text: e.target.value })} />
      </label>
      <div className="explore-summary-cover">
        {rebus.image ? <>
          <div className="explore-cover-picture"><ExploreImage source={rebus.image} alt="" /></div>
          <div className="explore-actions">
            <button type="button" onClick={() => input.current?.click()}>{copy.replaceImage}</button>
            <button type="button" onClick={() => update({ image: undefined })}>{copy.removeImage}</button>
          </div>
        </> : <button type="button" className="explore-cover-empty" onClick={() => input.current?.click()}>
          <ImagePlus size={22} aria-hidden />{copy.addImage}<small>16:9</small>
        </button>}
        <input type="file" hidden aria-label={ui.image} ref={input} accept={IMAGE_TYPES}
          onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) onChoose(file); }} />
        <small>{copy.imageFormats}</small>
      </div>
    </section>
  </fieldset>;
}
