import { useRef } from "react";
import { ImagePlus } from "lucide-react";
import { IMAGE_TYPES, type Guide } from "@/lib/explore/guide";
import type { ExplorePlan } from "@/lib/explore/generation";
import { tourLanguageName } from "@/lib/explore/languageNames";
import { ExploreImage } from "./ExploreStopMedia";
import type { ExploreCopy } from "./copy";

export default function RouteOverview({ guide, plan, languages, copy, disabled, onChoose, onRemove, onEdit, onPlan }: {
  guide: Guide; plan: ExplorePlan; languages: string[]; copy: ExploreCopy; disabled: boolean;
  onChoose: (file: File) => void; onRemove: () => void; onEdit: () => void; onPlan: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return <section className="explore-route-summary">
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
