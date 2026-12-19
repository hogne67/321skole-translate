"use client";

import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import ManuscriptField, { ManuscriptCount } from "./ManuscriptField";
import type { Guide } from "@/lib/explore/guide";
import { guideLanguage, POST_FIELDS, updatePostTranslation } from "@/lib/explore/localization";
import { tourLanguageName as languageName } from "@/lib/explore/languageNames";
import { pendingNarrations } from "@/lib/explore/narration";
import { canReview, markReviews, reviewKey, type Reviews } from "@/lib/explore/reviews";
import { pendingGuideTranslations } from "@/lib/explore/translation";
import type { ExploreCopy } from "./copy";
import EditorTabs from "./EditorTabs";
import { useGuideLanguageJobs } from "./useGuideLanguageJobs";

type Tab = "overview" | "translations" | "audio";


function toggle(selection: string[], code: string) {
  return selection.includes(code) ? selection.filter(item => item !== code) : [...selection, code];
}

export default function GuideProduction({ guide, languages, copy, busy, reviews, onChange, onBusy, onReview, onLanguages, children }: {
  guide: Guide; languages: string[]; copy: ExploreCopy; busy: boolean; reviews: Reviews;
  onChange: Dispatch<SetStateAction<Guide>>; onBusy: (busy: boolean) => void;
  onReview: (reviews: Reviews) => void; onLanguages: () => void; children: ReactNode;
}) {
  const [tab, setTab] = useState<Tab>("overview");
  const [selected, setSelected] = useState(languages);
  const [audioSelection, setAudioSelection] = useState<string[] | null>(null);
  const [reviewLanguage, setReviewLanguage] = useState(languages[0]);
  const jobs = useGuideLanguageJobs(guide, copy, onChange, onBusy);
  const audioLanguages = audioSelection ?? (languages.length ? selected : [guide.language]);
  const rows = [guide.language, ...languages].map(code => {
    const original = code === guide.language;
    const variants = guide.stops.map(stop => original ? stop : stop.translations?.[code]);
    const scripts = variants.filter(item => item?.text.trim()).length;
    const tracks = variants.filter(item => item?.audio).length;
    const pending = pendingNarrations(guide, code);
    const reviewed = guide.stops.filter(stop => reviews[reviewKey(stop, code)] === "reviewed").length;
    return { code, original, scripts, tracks, pending, reviewed };
  });
  const batches = tab !== "translations" ? [] : selected.flatMap(language =>
    pendingGuideTranslations(guide, language, "posts").map(batch => ({ ...batch, language })));
  const audioJobs = rows.flatMap(row => audioLanguages.includes(row.code) && guideLanguage(row.code)
    ? row.pending.map(job => ({ ...job, language: row.code })) : []);
  const unchecked = audioJobs.filter(job => job.language !== guide.language &&
    reviews[reviewKey({ id: job.stopId }, job.language)] !== "reviewed").length;
  const reviewable = guide.stops.filter(stop => canReview(stop, reviewLanguage));
  const total = guide.stops.length;
  const audioTab = tab === "audio";
  const summary = <table className="explore-production-table">
    <thead><tr>
      <th scope="col">{copy.language}</th>
      <th scope="col">{copy.scriptStatus}</th>
      <th scope="col">{copy.audio}</th>
      {audioTab && <th scope="col">{copy.audioRemaining}</th>}
    </tr></thead>
    <tbody>{rows.map(({ code, original, scripts, tracks, pending }) => {
      const name = languageName(code);
      return <tr key={code}>
        <th scope="row">{audioTab ? <label className="explore-choice">
          <input type="checkbox" checked={audioLanguages.includes(code)} disabled={busy || !guideLanguage(code)}
            onChange={() => { jobs.reset(); setAudioSelection(toggle(audioLanguages, code)); }} />
          {name}
        </label> : name}
          {original && <small>{copy.originalLanguage}</small>}
        </th>
        <td data-complete={scripts === total}>{scripts}/{total}</td>
        <td data-complete={tracks === total}>{tracks}/{total}</td>
        {audioTab && <td>{pending.length}</td>}
      </tr>;
    })}</tbody>
  </table>;

  return <div className="explore-production">
    <EditorTabs<Tab> label={copy.productionTabs} disabled={busy} active={tab}
      tabs={{ overview: copy.overviewTab, translations: copy.translationsTab, audio: copy.audioTab }}
      onChange={next => { if (next !== tab) { jobs.reset(); setTab(next); } }}>
      {tab === "overview" && <>
        {languages.length > 0 && summary}
        {children}
      </>}
      {tab === "translations" && <>
        <section className="explore-translation-toolbar">
          <div className="explore-translation-heading">
            <h3>{copy.selectedLanguages}</h3>
            <button type="button" className="explore-quiet-action" disabled={busy} onClick={onLanguages}>{copy.manageLanguages}</button>
          </div>
          {languages.length ? <>
            <div className="explore-actions">
              {languages.map(code => <label key={code} className="explore-choice explore-language-check">
                <input type="checkbox" checked={selected.includes(code)} disabled={busy}
                  onChange={() => { jobs.reset(); setSelected(toggle(selected, code)); }} />
                {languageName(code)}
              </label>)}
            </div>
            <p className="explore-language-caption">{copy.missingOnly}</p>
            <div className="explore-actions">
              <button type="button" className="explore-produce" disabled={busy || !guideLanguage(guide.language) || !batches.length}
                onClick={() => { setReviewLanguage(batches[0].language); void jobs.translate(batches); }}>{copy.translateStops}</button>
              {selected.length > 0 && !batches.length && !jobs.status && <span className="explore-language-caption">{copy.completePosts}</span>}
            </div>
            {jobs.feedback()}
          </> : <p className="explore-language-caption">{copy.noSelectedLanguages}</p>}
        </section>
        {languages.length > 0 && <>
          <div className="explore-translation-heading">
            <h3>{copy.reviewScripts}</h3>
            <button type="button" className="explore-quiet-action"
              disabled={busy || !reviewable.some(stop => reviews[reviewKey(stop, reviewLanguage)] !== "reviewed")}
              onClick={() => onReview(markReviews(reviews, reviewable, reviewLanguage, true))}>{copy.reviewAll}</button>
          </div>
          <div role="group" aria-label={copy.reviewScripts} className="explore-language-options">
            {rows.filter(row => !row.original).map(({ code, reviewed }) => (
              <button type="button" key={code} aria-pressed={reviewLanguage === code} disabled={busy}
                onClick={() => setReviewLanguage(code)}>
                {languageName(code)}
                <small>{copy.reviewed} {reviewed}/{total}</small>
              </button>
            ))}
          </div>
          <p className="explore-language-caption">{copy.coverNamesReview} {copy.reviewHelp}</p>
          {guide.stops.map((stop, index) => {
            const variant = stop.translations?.[reviewLanguage];
            const status = reviews[reviewKey(stop, reviewLanguage)];
            const update = (patch: { title?: string; text?: string }) => {
              jobs.reset();
              onChange(current => updatePostTranslation(current, stop.id, reviewLanguage, patch));
            };
            return <section className="explore-review-card" key={reviewKey(stop, reviewLanguage)}
              aria-label={copy.stop + " " + (index + 1)} data-reviewed={status === "reviewed"}>
              <div className="explore-translation-heading">
                <h3>{copy.stop} {index + 1}</h3>
                <label className="explore-choice">
                  <input type="checkbox" checked={status === "reviewed"} disabled={busy || !canReview(stop, reviewLanguage)}
                    onChange={event => onReview(markReviews(reviews, [stop], reviewLanguage, event.target.checked))} />
                  {copy.reviewed}
                </label>
              </div>
              {status === "changed" && <p className="explore-review-warning">{copy.sourceChanged}</p>}
              <div className="explore-review-columns">
                <div className="explore-review-source">
                  <small>{languageName(guide.language)} · {copy.originalPost}</small>
                  <strong lang={guide.language} dir="auto">{stop.title || "–"}</strong>
                  <p lang={guide.language} dir="auto">{stop.text || "–"}</p>
                  <ManuscriptCount script audio={stop.audio} value={stop.text} limit={POST_FIELDS.text} />
                </div>
                <div className="explore-language-form">
                  <label>{copy.translatedStop}
                    <input lang={reviewLanguage} dir="auto" value={variant?.title ?? ""} maxLength={POST_FIELDS.title}
                      onChange={event => update({ title: event.target.value })} />
                  </label>
                  <ManuscriptField script audio={variant?.audio} label={copy.translatedScript} lang={reviewLanguage} rows={5} value={variant?.text ?? ""}
                    maxLength={POST_FIELDS.text} onChange={event => update({ text: event.target.value })} />
                  {variant?.generatedAudio && <small>{copy.trackUpdate}</small>}
                </div>
              </div>
            </section>;
          })}
        </>}
      </>}
      {audioTab && <>
        {summary}
        <p className="explore-language-caption">{copy.preserveAudio} {copy.languageHelp}</p>
        {unchecked > 0 && <p className="explore-review-warning">{copy.unreviewed} · {unchecked}</p>}
        {!rows.some(row => row.scripts) && <p className="explore-language-caption">{copy.emptyScripts}</p>}
        <div className="explore-actions">
          <button type="button" className="explore-produce" disabled={busy || !audioJobs.length}
            onClick={() => jobs.generateAudio(audioJobs, true)}>{copy.generateAudio}</button>
          <strong>{copy.audioCount} · {audioJobs.length}</strong>
        </div>
        {jobs.feedback()}
      </>}
    </EditorTabs>
  </div>;
}
