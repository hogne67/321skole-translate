"use client";
import { useState, type RefObject } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { MarketingDialog } from "./MarketingDialog";
import examples from "./readingExamples.json";
type Topic = "dinosaurs" | "football" | "space";
type Level = "short" | "long";
export function ParentExampleDialog({ open, onClose, openerRef }: {
    open: boolean;
    onClose: () => void;
    openerRef: RefObject<HTMLButtonElement | null>;
}) {
    const t = useTranslations("publicPages.parents"), locale = useLocale();
    const [topic, setTopic] = useState<Topic>("dinosaurs"), [level, setLevel] = useState<Level>("short");
    const reading = examples[locale as keyof typeof examples][topic][level];
    return <MarketingDialog open={open} onClose={onClose} openerRef={openerRef} title={reading.title} closeLabel={t("close")}><div className="dialog-body">
 <p className="dialog-intro">{t("demoNote")}</p>
 <fieldset className="topic-picker"><legend>{t("p_create_interest")}</legend><div>{(["dinosaurs", "football", "space"] as const).map(item => <button key={item} type="button" aria-pressed={topic === item} onClick={() => setTopic(item)}>{t(`p_create_topics_${item}`)}</button>)}</div></fieldset>
 <label className="reading-level"><span>{t("p_create_level")}</span><select value={level} onChange={e => setLevel(e.target.value as Level)}><option value="short">{t("p_create_short")}</option><option value="long">{t("p_create_long")}</option></select></label>
 <article className="reading-example" aria-live="polite" aria-atomic="true">{reading.paragraphs.map(p => <p key={p}>{p}</p>)}<h3>{t("p_create_questionHeading")}</h3><ol>{reading.questions.map(q => <li key={q}>{q}</li>)}</ol></article>
 <Link className="button primary" href={`/${locale}/login?mode=signup&next=${encodeURIComponent(`/${locale}/parent`)}`}>{t("p_create_start")}</Link>
 </div></MarketingDialog>;
}
export function ParentGoalExample() {
    const t = useTranslations("publicPages.parents"), [count, setCount] = useState(2);
    return <div className="goal-demo"><span className="example-badge">{t("p_goals_example")}</span><h3>{t("p_goals_goal")}</h3><div className="goal-books" aria-hidden="true">{[0, 1, 2, 3, 4].map(n => <span key={n} className={n < count ? "done" : ""}><BookOpen className="icon"/></span>)}</div><p id="goal-status" aria-live="polite" aria-atomic="true">{t("p_goals_progress", { count, total: 5 })}{count === 5 ? ` · ${t("p_goals_complete")}` : ""}</p><button type="button" className="button secondary" onClick={() => setCount(n => n === 5 ? 2 : n + 1)}>{t(count === 5 ? "p_goals_reset" : "p_goals_step")}</button></div>;
}
