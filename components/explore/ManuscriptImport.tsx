"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { FileUp } from "lucide-react";
import { HEADING_FIELDS, POST_FIELDS } from "@/lib/explore/localization";
import { countWords } from "@/lib/writingStation/levels";
import { divideManuscript, importIssue, MAX_SOURCE_TEXT, type ImportMode, type Manuscript, type ManuscriptPart } from "@/lib/explore/manuscriptImport";
import { manuscriptCopy } from "./manuscriptCopy";
import "./manuscriptImport.css";

type Row = ManuscriptPart & { id: string; included: boolean };
const row = (part: ManuscriptPart): Row => ({ ...part, id: crypto.randomUUID(), included: true });

export default function ManuscriptImport({ mode, capacity, onApply, onClose }: {
  mode: ImportMode; capacity: number; onApply: (draft: Manuscript) => void; onClose: () => void;
}) {
  const c = manuscriptCopy(useLocale());
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const request = useRef<AbortController | null>(null);
  const scripts = useRef(new Map<string, HTMLTextAreaElement>());
  const [source, setSource] = useState("");
  const [parsedSource, setParsedSource] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [intro, setIntro] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const selected = rows.filter(r => r.included);
  const draft = { title, introduction: intro, stops: selected };
  const issue = importIssue(mode, draft, capacity);
  const invalidRow = issue && "index" in issue ? selected[issue.index] : null;
  const invalidField = issue && "excess" in issue;
  function issueMessage() {
    if (!issue) return "";
    if (!("excess" in issue)) return c[issue.kind];
    const prefix = invalidRow ? c.stop + " " + (rows.indexOf(invalidRow) + 1) + " · " : "";
    return (issue.excess ? c.tooLong : c.required)
      .replace("{field}", prefix + c[issue.kind]).replace("{count}", String(issue.excess));
  }

  function focusInvalidField() {
    const field = dialog.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
  }

  function selectAll(included: boolean) {
    setRows(current => current.map(item => ({ ...item, included })));
    setError("");
  }

  function counter(value: string, limit: number) {
    const words = countWords(value);
    return <small className="tour-import-length" data-exceeded={value.length > limit}>
      {words} {words === 1 ? c.word : c.words} · {value.length} / {limit} {c.characters}
    </small>;
  }

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => { request.current?.abort(); node.close(); };
  }, []);
  useEffect(() => { titleRef.current?.focus(); }, [review]);

  function fail(reason: unknown) {
    const code = reason instanceof Error ? reason.message : "";
    const errors = ["format", "scan", "unreadable", "empty", "tooLarge", "tooManyPages", "tooMany", "guideSize"] as const;
    setError(c[errors.find(key => key === code) ?? "unreadable"]);
  }

  function showReview(text: string) {
    if (parsedSource !== text) {
      const result = divideManuscript(text);
      setTitle(result.title); setIntro(result.introduction);
      setRows(result.stops.map(row));
      setParsedSource(text);
    }
    setError(""); setReview(true);
  }

  async function openFile(file: File) {
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    setBusy(true); setError("");
    try {
      const { readManuscriptFile } = await import("@/lib/explore/readManuscript.client");
      const text = await readManuscriptFile(file, controller.signal);
      if (controller.signal.aborted) return;
      setSource(text); showReview(text);
    } catch (reason) { if (!controller.signal.aborted) fail(reason); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }

  function edit(id: string, patch: Partial<ManuscriptPart & { included: boolean }>) {
    setRows(items => items.map(r => r.id === id ? { ...r, ...patch } : r));
  }

  function split(index: number) {
    const current = rows[index];
    const field = scripts.current.get(current.id);
    const at = field?.selectionStart ?? 0;
    const tail = current.text.slice(at).trim();
    if (!tail || !current.text.slice(0, at).trim()) { setError(c.splitHelp); field?.focus(); return; }
    const nl = tail.indexOf("\n");
    const hasHeading = nl > 0 && nl <= 120;
    const next = row({ title: hasHeading ? tail.slice(0, nl) : "", text: hasHeading ? tail.slice(nl).trim() : tail });
    next.included = current.included;
    setRows([...rows.slice(0, index), { ...current, text: current.text.slice(0, at).trimEnd() }, next, ...rows.slice(index + 1)]);
    setError("");
  }

  function merge(index: number) {
    const prev = rows[index - 1], current = rows[index];
    const text = [prev.text, current.title, current.text].filter(Boolean).join("\n\n");
    setRows([...rows.slice(0, index - 1), { ...prev, text }, ...rows.slice(index + 1)]);
    setError("");
  }

  return <dialog className="tour-import" ref={dialog} aria-labelledby="tour-import-title" onCancel={e => { e.preventDefault(); onClose(); }}>
    <div className="tour-import-inner">
      <h2 id="tour-import-title" tabIndex={-1} ref={titleRef}>{review ? c.review : mode === "new" ? c.start : c.append}</h2>
      {!review ? <>
        <div className="tour-import-file">
          <button type="button" disabled={busy} onClick={() => fileInput.current?.click()}><FileUp size={17} aria-hidden/>{c.source}</button>
          <small>{c.formats}</small>
          <input ref={fileInput} hidden type="file" accept=".docx,.pdf" onChange={e => {
            const file = e.target.files?.[0]; e.target.value = ""; if (file) void openFile(file);
          }}/>
        </div>
        <label><span>{c.paste}{counter(source, MAX_SOURCE_TEXT)}</span>
          <textarea aria-label={c.paste} rows={9} value={source} disabled={busy} placeholder={c.example} dir="auto"
          onChange={e => { setSource(e.target.value); setError(""); }} /></label>
        {source.length > MAX_SOURCE_TEXT && <p role="alert">{c.tooLarge}</p>}
        {busy && <p role="status">{c.reading}</p>}
      </> : <>
        {mode === "new" ? <section className="tour-import-cover">
          <label><span>{c.title}{title.length >= HEADING_FIELDS.title && counter(title, HEADING_FIELDS.title)}</span>
            <input value={title} aria-label={c.title} aria-invalid={issue?.kind === "title"} dir="auto" onChange={e => setTitle(e.target.value)} />
          </label>
          <label><span>{c.intro}{counter(intro, HEADING_FIELDS.description)}</span>
            <textarea aria-label={c.intro} aria-invalid={issue?.kind === "intro"} rows={3} value={intro} dir="auto" onChange={e => setIntro(e.target.value)} />
          </label>
        </section> : <>
          <p>{c.appendHelp}</p>
          {(intro || title) && <details><summary>{c.preface}</summary><strong dir="auto">{title}</strong><p dir="auto">{intro}</p>
            {intro && <button type="button" onClick={() => { setRows([row({ title, text: intro }), ...rows]); setIntro(""); }}>{c.useIntro}</button>}
          </details>}
        </>}
        <div className="tour-import-selection">
          <div aria-live="polite">
            <strong>{c.selected} · {selected.length} / {rows.length}</strong>
            {(mode === "append" || rows.length > capacity) && <small>{c.free} · {capacity}</small>}
          </div>
          <button type="button" disabled={selected.length === rows.length} onClick={() => selectAll(true)}>{c.selectAll}</button>
          <button type="button" disabled={!selected.length} onClick={() => selectAll(false)}>{c.selectNone}</button>
        </div>
        {rows.map((r, i) => <section key={r.id} className="tour-import-stop" data-selected={r.included} aria-label={c.stop + " " + (i + 1)}>
          <header><h3>{c.stop} {i + 1}</h3>
            <label className="tour-import-check">
              <input type="checkbox" checked={r.included} aria-label={c.include + " · " + c.stop + " " + (i + 1)}
                onChange={e => edit(r.id, { included: e.target.checked })} />
              {r.included ? c.included : c.include}
            </label>
          </header>
          <label><span>{c.name}{r.title.length >= POST_FIELDS.title && counter(r.title, POST_FIELDS.title)}</span>
            <input dir="auto" value={r.title} aria-label={c.name} aria-invalid={invalidRow === r && issue?.kind === "name"} onChange={e => edit(r.id, { title: e.target.value })} />
          </label>
          <label><span>{c.text}{counter(r.text, POST_FIELDS.text)}</span>
            <textarea aria-label={c.text} aria-invalid={invalidRow === r && issue?.kind === "text"} dir="auto" rows={3} value={r.text} ref={el => { if (el) scripts.current.set(r.id, el); else scripts.current.delete(r.id); }}
            onChange={e => edit(r.id, { text: e.target.value })} /></label>
          <div className="tour-import-tools">
            <button type="button" title={c.splitHelp} onClick={() => split(i)}>{c.split}</button>
            {i > 0 && <button type="button" onClick={() => merge(i)}>{c.merge}</button>}
          </div>
        </section>)}
      </>}
      <footer>
        {error && <p role="alert">{error}</p>}
        {review && issue && <div className="tour-import-issue">
          <span role="status">{issueMessage()}</span>
          {invalidField && <button type="button" onClick={focusInvalidField}>{c.goTo}</button>}
        </div>}
        <button type="button" onClick={onClose}>{c.cancel}</button>
        {review && <button type="button" onClick={() => { setError(""); setReview(false); }}>{c.back}</button>}
        {review ? <button type="button" className="tour-import-primary" disabled={!!issue} onClick={() => { try { onApply(draft); } catch (reason) { fail(reason); } }}>
          {mode === "new" ? c.create : c.add}<span aria-hidden="true">({selected.length})</span></button>
          : <button type="button" className="tour-import-primary" disabled={busy || !source.trim() || source.length > MAX_SOURCE_TEXT}
            onClick={() => { try { showReview(source); } catch (reason) { fail(reason); } }}>{c.review}</button>}
      </footer>
    </div>
  </dialog>;
}
