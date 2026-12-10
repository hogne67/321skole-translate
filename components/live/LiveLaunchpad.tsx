"use client";

import { ArrowDown, ArrowRight, Check, Circle, Diamond, ImageIcon, Layers3, Radio, Square, Triangle, X } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import "./liveLaunchpad.css";

export type LiveActivity = "quiz" | "wordwall" | "poll" | "image" | "clock";
const activities = ["quiz", "wordwall", "poll", "image"] as const;

function ActivityArtwork({ activity }: { activity: LiveActivity }) {
  const t = useTranslations("teacherBoardIndex.launchpad");
  if (activity === "quiz") return (
    <div className="live-art live-art-quiz" aria-hidden="true">
      <div className="live-art-question">?</div>
      <div className="live-art-answers"><span><Triangle /></span><span><Diamond /></span><span><Circle /></span><span><Square /></span></div>
    </div>
  );
  if (activity === "wordwall") return (
    <div className="live-art live-art-words" aria-hidden="true">
      <span>{t("words.0")}</span><strong>{t("words.1")}</strong><span>{t("words.2")}</span><b>{t("words.3")}</b><span>{t("words.4")}</span>
    </div>
  );
  if (activity === "poll") return (
    <div className="live-art live-art-poll" aria-hidden="true">
      <div className="live-art-bars"><span /><span /><span /><span /></div><span className="live-art-check"><Check /></span>
    </div>
  );
  return (
    <div className="live-art live-art-image" aria-hidden="true"><span className="live-art-sun" /><span className="live-art-mountain back" /><span className="live-art-mountain" /><span className="live-art-picture-icon"><ImageIcon /></span></div>
  );
}

export default function LiveLaunchpad({ selected, onSelect }: { selected: LiveActivity | null; onSelect: (activity: LiveActivity) => void }) {
  const t = useTranslations("teacherBoardIndex.launchpad");
  const locale = useLocale();
  return (
    <section aria-labelledby="live-activity-heading">
      <div className="live-launchpad-label"><h2 id="live-activity-heading">{t("choose")}</h2><span>{t("chooseHint")}</span></div>
      <div className="live-launchpad-grid">
        {activities.map((activity) => (
          <button key={activity} type="button" id={"live-choice-" + activity} className={"live-module live-module-" + activity} aria-expanded={selected === activity} aria-controls={"live-setup-" + activity} onClick={() => onSelect(activity)}>
            <ActivityArtwork activity={activity} />
            <span className="live-module-copy"><span className="live-module-eyebrow">{t(activity + ".eyebrow")}</span><span className="live-module-title">{t(activity + ".title")}</span><span className="live-module-text">{t(activity + ".text")}</span><span className="live-module-action">{t(activity + ".action")}<span className="live-module-arrow">{selected === activity ? <ArrowDown /> : <ArrowRight />}</span></span></span>
          </button>
        ))}
        <Link href={"/" + locale + "/teacher/board/sort"} className="live-module live-module-sort">
          <span className="live-art live-art-sort" aria-hidden="true"><span><Circle /><Square /></span><Layers3 /><span><Triangle /><Diamond /></span></span>
          <span className="live-module-copy"><span className="live-module-eyebrow">{t("sort.eyebrow")}</span><span className="live-module-title">{t("sort.title")}</span><span className="live-module-text">{t("sort.text")}</span><span className="live-module-action">{t("sort.action")}<span className="live-module-arrow"><ArrowRight /></span></span></span>
        </Link>
      </div>
    </section>
  );
}

export function LiveActivityPanel({ activity, active, onClose, title, text, children }: { activity: LiveActivity; active: boolean; onClose: () => void; title: string; text: string; children: ReactNode }) {
  const t = useTranslations("teacherBoardIndex.launchpad");
  return (
    <section hidden={!active} id={"live-setup-" + activity} className="live-setup" aria-labelledby={"live-setup-title-" + activity}>
      <div className="live-setup-heading"><div><span className="live-setup-kicker"><Radio size={14} aria-hidden="true" />{t("setup")}</span><h2 tabIndex={-1} id={"live-setup-title-" + activity}>{title}</h2><p>{text}</p></div><button type="button" onClick={onClose} aria-label={t("close")} className="live-setup-close"><X size={18} aria-hidden="true" /><span>{t("close")}</span></button></div>
      {children}
    </section>
  );
}
