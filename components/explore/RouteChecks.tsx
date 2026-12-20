import { useMemo } from "react";
import { useLocale } from "next-intl";
import { AlertTriangle, CheckCircle2, ChevronDown, ClipboardCheck, ImageIcon, MapPin, Volume2 } from "lucide-react";
import type { Guide } from "@/lib/explore/guide";
import type { Reviews } from "@/lib/explore/reviews";
import { tourLanguageName } from "@/lib/explore/languageNames";
import { routeChecks, type CheckTarget } from "@/lib/explore/routeChecks";
import { routeMapChecks } from "@/lib/explore/routeMapChecks";
import { routeOverviewCopy } from "./routeOverviewCopy";
import { rebusEditorCopy } from "./rebusEditorCopy";
import { answerBookCopy } from "./answerBookCopy";
import { waypointCopy, waypointLabel } from "./waypointCopy";
import type { ExploreCopy } from "./copy";

export default function RouteChecks({ guide, language, reviews, copy, disabled, open, onToggle, onOpen }: {
  guide: Guide; language: string; reviews: Reviews; copy: ExploreCopy; disabled: boolean;
  open: boolean; onToggle: (open: boolean) => void; onOpen: (target: CheckTarget) => void;
}) {
  const locale = useLocale();
  const ui = routeOverviewCopy(locale);
  const waypointUI = waypointCopy(locale);
  const map = useMemo(() => routeMapChecks(guide), [guide]);
  const { positions, finished, tasks, findings, withoutAudio, withoutImages } = routeChecks(guide, language, reviews, map);
  const total = guide.stops.length;
  const status = findings.length ? ui.notes + " (" + findings.length + ")" : ui.clear;

  function links(targets: CheckTarget[]) {
    return <div className="route-check-links">
      {targets.map(target => {
        if (target.tab === "map" && target.waypointId) {
          const waypoint = guide.waypoints?.find(item => item.id === target.waypointId);
          if (waypoint) return <button key={waypoint.id} disabled={disabled} type="button" onClick={() => onOpen(target)}>
            {waypointLabel(waypoint, waypointUI)}
          </button>;
        }
        const index = guide.stops.findIndex(stop => stop.id === target.id);
        const title = index >= 0 ? (index + 1) + " · " + (guide.stops[index].title.trim() || copy.stop)
          : target.tab === "map" ? copy.goToMap : target.tab === "translations" ? copy.translationsTab
          : target.tab === "ending" ? rebusEditorCopy(locale).open : copy.editCoverText;
        return <button key={target.id ?? target.tab} disabled={disabled} type="button"
          onClick={() => onOpen(target)}>{title}</button>;
      })}
    </div>;
  }

  return <details className="route-check" open={open} onToggle={event => onToggle(event.currentTarget.open)}>
    <summary>
      <ClipboardCheck size={19} aria-hidden /><strong>{ui.check}</strong>
      <span className="tour-language-name">{tourLanguageName(language)}</span>
      <span className="route-check-status" data-attention={!!findings.length}>
        {findings.length ? <AlertTriangle size={15} aria-hidden /> : <CheckCircle2 size={15} aria-hidden />}{status}
      </span>
      <ChevronDown className="route-chevron" size={17} aria-hidden />
    </summary>
    <div className="route-check-body">
      <div className="route-check-counts">
        <span><MapPin size={15} aria-hidden />{ui.positions} <b>{positions}/{total}</b></span>
        <span><ClipboardCheck size={15} aria-hidden />{tasks ? ui.completed : ui.tasks} <b>{tasks ? finished + "/" + tasks : 0}</b></span>
        <span><Volume2 size={15} aria-hidden />{language === guide.language ? copy.audio : ui.audioHere} <b>{total - withoutAudio.length}/{total}</b></span>
        <span><ImageIcon size={15} aria-hidden />{copy.imagesTab} <b>{total - withoutImages.length}/{total}</b></span>
      </div>
      {findings.length > 0 && <ul>
        {findings.map(({ reason, links: targets }) => <li key={reason + ":" + targets[0].id + ":" + targets[1]?.id}>
          <div>{reason === "unfinishedRebus" ? answerBookCopy(locale).unfinished : ui[reason]}</div>{links(targets)}
        </li>)}
      </ul>}
      {withoutAudio.length > 0 && <details key={language}>
        <summary>{ui.noAudio} ({withoutAudio.length}) · {ui.optional}</summary>
        {links(withoutAudio)}
      </details>}
      {withoutImages.length > 0 && <details>
        <summary>{ui.noImages} ({withoutImages.length}) · {ui.optional}</summary>
        {links(withoutImages)}
      </details>}
    </div>
  </details>;
}
