import { useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { Clock3, Footprints, ImagePlus, Route } from "lucide-react";
import { IMAGE_TYPES, type Guide } from "@/lib/explore/guide";
import type { ExplorePlan } from "@/lib/explore/generation";
import { tourLanguageName } from "@/lib/explore/languageNames";
import { NARRATION_WORDS_PER_MINUTE, WALKING_KMH, narrationSeconds, routeManuscriptStats, routeNarration, tourTiming } from "@/lib/explore/manuscriptTiming";
import { walkingDistanceText, walkingMeters } from "@/lib/explore/walkingRoute";
import { NarrationTime, durationText } from "./ManuscriptField";
import { useAudioDurations } from "./AudioTiming";
import { manuscriptCopy } from "./manuscriptCopy";
import { ExploreImage } from "./ExploreStopMedia";
import type { ExploreCopy } from "./copy";

export default function RouteOverview({ guide, plan, languages, copy, disabled, onChoose, onRemove, onEdit, onPlan, onMap }: {
  guide: Guide; plan: ExplorePlan; languages: string[]; copy: ExploreCopy; disabled: boolean;
  onChoose: (file: File) => void; onRemove: () => void; onEdit: () => void; onPlan: () => void; onMap: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const locale = useLocale();
  const c = manuscriptCopy(locale);
  const [selection, setSelection] = useState(guide.language);
  const language = languages.includes(selection) ? selection : guide.language;
  const stats = routeManuscriptStats(guide, language);
  const durations = useAudioDurations();
  const timing = routeNarration(guide, language, durations);
  const meters = useMemo(() => guide.walkingRoute?.length ? walkingMeters(guide.walkingRoute) : 0, [guide.walkingRoute]);
  const trip = tourTiming(meters, timing);
  const tripNote = timing.unresolved ? copy.tourTimingMissing :
    !timing.pending && !timing.seconds ? copy.tourTimingOnlyWalking : copy.tourTimingNote;
  function estimate(seconds: number) {
    const rounded = seconds < 60 ? seconds : Math.round(seconds / 60) * 60;
    return c.approx + " " + durationText(rounded, locale);
  }
  const label = !timing.measured ? c.duration : timing.estimated ? c.combined : c.audioTime;
  const pace = String(NARRATION_WORDS_PER_MINUTE);
  return <section className="explore-route-summary">
    <section className="explore-narration-summary" aria-label={c.narration}>
      <div className="explore-narration-header">
        <h3>{c.narration}</h3>
        {languages.length > 0 && <select className="tour-language-name" aria-label={c.statsLanguage}
          value={language} onChange={event => setSelection(event.target.value)}>
          {[guide.language, ...languages].map(code => <option key={code} value={code}>{tourLanguageName(code)}</option>)}
        </select>}
      </div>
      <dl aria-live="polite" aria-atomic="true">
        <div><dt>{c.withScript}</dt><dd>{stats.scripts} / {guide.stops.length}</dd></div>
        <div><dt>{c.scriptWords}</dt><dd>{stats.scriptWords.toLocaleString(locale)}</dd></div>
        <div><dt>{c.totalWords}</dt><dd>{stats.totalWords.toLocaleString(locale)}</dd></div>
        <div><dt>{timing.pending ? c.combined : label}</dt><dd>{timing.pending ? c.measuring :
          <NarrationTime seconds={timing.seconds} estimate={timing.estimated > 0} />}</dd></div>
      </dl>
      {!timing.pending && <small className="explore-duration-details">
        {timing.measured > 0 ? <>
          <span>{c.measured} {timing.measured} / {guide.stops.length}
            {timing.estimated > 0 && " · " + durationText(timing.recordedSeconds, locale)}</span>
          {timing.estimated > 0 && <span>+ {c.fromScript} {durationText(narrationSeconds(timing.estimatedWords), locale)} ({c.rate.replace("{pace}", pace)})</span>}
        </> : timing.estimated > 0 && <span>{c.pace.replace("{pace}", pace)}</span>}
        {timing.unknown > 0 && <span>{c.unknown} ({timing.unknown}). {c.fallback}</span>}
      </small>}
      {trip ? <div className="explore-trip-timing" aria-live="polite" aria-atomic="true">
        <dl>
          <div>
            <dt><Route size={15} aria-hidden />{copy.walkingLength}</dt>
            <dd>{walkingDistanceText(meters, locale)}</dd>
          </div>
          <div>
            <dt><Footprints size={15} aria-hidden />{copy.walkingTime}</dt>
            <dd>{estimate(trip.walkingSeconds)}</dd>
          </div>
          <div className="explore-trip-total">
            <dt><Clock3 size={15} aria-hidden />{copy.tourDuration}</dt>
            <dd>{timing.pending ? c.measuring : trip.totalSeconds === null ? "—" : estimate(trip.totalSeconds)}</dd>
          </div>
        </dl>
        <small>{tripNote.replace("{speed}", String(WALKING_KMH))}</small>
      </div> : <div className="explore-trip-map">
        <small>{copy.tourTimingMap}</small>
        <button type="button" disabled={disabled} onClick={onMap}>{copy.goToMap}</button>
      </div>}
    </section>
    <div className="explore-summary-cover">
      {guide.coverImage ? <div className="explore-cover-picture"><ExploreImage source={guide.coverImage} alt="" /></div>
        : <button type="button" className="explore-cover-empty" disabled={disabled} onClick={() => input.current?.click()}>
          <ImagePlus size={26} aria-hidden />{copy.addCover}<small>16:9</small>
        </button>}
      <input hidden type="file" aria-label={copy.coverLabel} ref={input} accept={IMAGE_TYPES} disabled={disabled}
        onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) onChoose(file); }} />
      {guide.coverImage && <div className="explore-actions">
        <button type="button" disabled={disabled} onClick={() => input.current?.click()}>{copy.changeCover}</button>
        <button type="button" disabled={disabled} onClick={onRemove}>{copy.removeMedia}</button>
      </div>}
      <small>{copy.imageFormats}</small>
    </div>
    <div className="explore-summary-body">
      <h2 dir="auto">{guide.title.trim() || copy.untitled}</h2>
      {guide.description.trim() && <p dir="auto">{guide.description}</p>}
      <button type="button" disabled={disabled} onClick={onEdit}>{copy.editCoverText}</button>
    </div>
    <dl className="explore-summary-facts">
      <div><dt>{copy.stops}</dt><dd>{guide.stops.length}</dd></div>
      <div><dt>{copy.level}</dt><dd>{guide.level}</dd></div>
      <div><dt>{copy.planCategories}</dt><dd>{plan.categories.map(c => copy.categoryLabels[c]).join(", ") || copy.noCategory}</dd></div>
      <div><dt>{copy.languagesCount} ({1 + languages.length})</dt><dd className="explore-summary-languages">
        {[guide.language, ...languages].map(code => <span key={code} className="tour-language-name">{tourLanguageName(code)}</span>)}
      </dd></div>
    </dl>
    <button className="explore-summary-plan" type="button" disabled={disabled} onClick={onPlan}>{copy.planTab}</button>
  </section>;
}
