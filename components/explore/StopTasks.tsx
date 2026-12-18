import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Check, ChevronDown, Pencil, Plus, Trash2, X } from "lucide-react";
import { useLocale } from "next-intl";
import { POST_FIELDS } from "@/lib/explore/localization";
import {
  blankTaskText, CHOICE_LENGTH, completeTask, DEFAULT_RESPONSE, HINT_LENGTH, MAX_CHOICES,
  MAX_TASKS, RESPONSE_TYPES, TASK_TYPES, taskLabel, type StopTask, type TaskText, type TaskType,
} from "@/lib/explore/tasks";
import { taskCopy } from "./taskCopy";

type Props = {
  tasks: StopTask[]; number: number; translation?: string; children: ReactNode;
  onChange: (tasks: StopTask[]) => void;
};

export default function StopTasks({ tasks, number, translation, children, onChange }: Props) {
  const ui = taskCopy(useLocale());
  const [open, setOpen] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  function add(kind: TaskType) {
    const id = crypto.randomUUID();
    onChange([...tasks, { id, kind, response: DEFAULT_RESPONSE[kind], ...blankTaskText(kind === "choice" ? 2 : 0) }]);
    setOpen(id);
    setPicking(false);
  }
  function move(from: number, to: number) {
    const next = tasks.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  }

  return <div className="stop-tasks">
    {children}
    {translation && <p className="explore-language-caption">{ui.manual}</p>}
    {!tasks.length && !translation && <div><strong>{ui.empty}</strong><p>{ui.intro}</p></div>}
    {tasks.map((task, i) => {
      const label = taskLabel(number, i);
      const current = translation ? task.translations?.[translation] ?? blankTaskText(task.options.length) : task;
      const expanded = open === task.id;
      function patch(values: Partial<StopTask>) {
        onChange(tasks.map(item => item.id === task.id ? { ...item, ...values } : item));
      }
      function write(changes: Partial<TaskText>) {
        if (!translation) return patch(changes);
        patch({ translations: { ...task.translations, [translation]: { ...current, ...changes } } });
      }
      function changeOptions(resize: (options: string[]) => string[]) {
        return {
          options: resize(task.options),
          translations: Object.fromEntries(Object.entries(task.translations ?? {}).map(([code, text]) =>
            [code, { ...text, options: resize(text.options) }])),
        };
      }
      function changeKind(kind: TaskType) {
        if (task.kind === "choice" && !window.confirm(ui.clear)) return;
        patch({ kind, response: DEFAULT_RESPONSE[kind], correct: undefined,
          ...changeOptions(() => kind === "choice" ? ["", ""] : []) });
      }
      function removeChoice(index: number) {
        if (!window.confirm(ui.removeOption + " " + (index + 1) + "?")) return;
        const correct = task.correct;
        patch({ ...changeOptions(options => options.filter((_, j) => j !== index)),
          correct: correct === undefined || correct === index ? undefined : correct > index ? correct - 1 : correct });
      }
      const toggle = () => { setOpen(expanded ? null : task.id); setPicking(false); };
      return <section className="stop-task" key={task.id}>
        <div className="stop-task-bar">
          <button className="stop-task-title" type="button" onClick={toggle} aria-expanded={expanded}
            aria-label={ui.edit + " " + label}>
            <span>{label}</span>
            <span><b>{ui.kinds[task.kind]}</b><small dir="auto">{current.prompt || task.prompt || ui.prompt}</small></span>
            {expanded ? <ChevronDown size={16} /> : <Pencil size={15} />}
          </button>
          {!translation && <div className="explore-stop-tools">
            <button type="button" title={ui.up} aria-label={ui.up + " " + label} disabled={!i}
              onClick={() => move(i, i - 1)}><ArrowUp size={16} /></button>
            <button type="button" title={ui.down} aria-label={ui.down + " " + label} disabled={i === tasks.length - 1}
              onClick={() => move(i, i + 1)}><ArrowDown size={16} /></button>
            <button type="button" title={ui.remove} aria-label={ui.remove + " " + label} onClick={() => {
              if (window.confirm(ui.confirm)) onChange(tasks.filter(item => item.id !== task.id));
            }}><Trash2 size={16} /></button>
          </div>}
        </div>
        {!completeTask(current) && <p className="task-warning">{translation ? ui.fallback : ui.incomplete}</p>}
        {expanded && <div className="stop-task-fields">
          {!translation && <div className="task-pair">
            <label>{ui.type}
              <select value={task.kind} onChange={e => changeKind(e.target.value as TaskType)}>
                {TASK_TYPES.map(kind => <option key={kind} value={kind}>{ui.kinds[kind]}</option>)}
              </select>
            </label>
            {task.kind !== "choice" && <label>{ui.space}
              <select value={task.response} onChange={e => patch({ response: e.target.value as StopTask["response"] })}>
                {RESPONSE_TYPES.map(type => <option key={type} value={type}>{ui.responses[type]}</option>)}
              </select>
            </label>}
          </div>}
          <label>{ui.prompt}
            <textarea rows={3} dir="auto" value={current.prompt} maxLength={POST_FIELDS.clue}
              placeholder={translation ? task.prompt : undefined} onChange={e => write({ prompt: e.target.value })} />
          </label>
          {task.kind === "choice" && <div className="task-options">
            {current.options.map((option, j) => <div className="task-option" key={j}>
              <label>{ui.option} {j + 1}
                <input dir="auto" value={option} placeholder={translation ? task.options[j] : undefined}
                  maxLength={CHOICE_LENGTH} onChange={e => write({ options: current.options.map((v, k) => j === k ? e.target.value : v) })} />
              </label>
              {!translation && <button type="button" title={ui.correct} aria-pressed={task.correct === j}
                aria-label={ui.correct + " " + (j + 1)} onClick={() => patch({ correct: task.correct === j ? undefined : j })}>
                <Check size={16} />{task.correct === j && ui.correct}
              </button>}
              {!translation && current.options.length > 2 && <button type="button" aria-label={ui.removeOption + " " + (j + 1)}
                onClick={() => removeChoice(j)}><X size={16} /></button>}
            </div>)}
            {!translation && task.options.length < MAX_CHOICES && <button type="button"
              onClick={() => patch(changeOptions(options => [...options, ""]))}><Plus size={16} />{ui.more}</button>}
          </div>}
          <div className="task-pair">
            <label>{ui.hint} ({ui.optional})
              <textarea rows={2} dir="auto" value={current.hint} maxLength={HINT_LENGTH}
                placeholder={translation ? task.hint : undefined} onChange={e => write({ hint: e.target.value })} />
            </label>
            <label>{ui.solution} ({ui.optional})
              <textarea rows={2} dir="auto" value={current.solution} maxLength={POST_FIELDS.answer}
                placeholder={translation ? task.solution : undefined} onChange={e => write({ solution: e.target.value })} />
            </label>
          </div>
          <div className="explore-actions">
            <p className="explore-language-caption">{ui.visible}</p>
            <button type="button" onClick={toggle} disabled={!translation && !completeTask(current)}>{ui.done}</button>
          </div>
        </div>}
      </section>;
    })}
    {!translation && tasks.length < MAX_TASKS && <div>
      <button type="button" className="stop-task-add" aria-expanded={picking}
        onClick={() => { setPicking(!picking); setOpen(null); }}><Plus size={17} />{ui.add}</button>
      {picking && <div className="task-kinds">
        {TASK_TYPES.map(kind => <button type="button" key={kind} onClick={() => add(kind)}>{ui.kinds[kind]}</button>)}
      </div>}
    </div>}
  </div>;
}
