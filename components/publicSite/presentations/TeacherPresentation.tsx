"use client";
import type {CSSProperties} from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { MarketingDialog } from "./MarketingDialog";
import "./teacher.css";
export function TeacherPresentation() { const t = useTranslations("publicPages.teacher"); const locale = useLocale(); const [open, setOpen] = useState(false); const openerRef = useRef<HTMLButtonElement>(null); return <div className="marketing-page marketing-teacher" id="top">
<svg className="sprite" aria-hidden="true">
<defs>
<symbol id="i-spark" viewBox="0 0 24 24">
<path d="m12 3 2.7 6.3L21 12l-6.3 2.7L12 21l-2.7-6.3L3 12l6.3-2.7Z">
</path>
<path d="M20 2v4M18 4h4">
</path>
</symbol>
<symbol id="i-book" viewBox="0 0 24 24">
<path d="M12 6v15M3 3h4a5 5 0 0 1 5 3 5 5 0 0 1 5-3h4v15h-4a5 5 0 0 0-5 3 5 5 0 0 0-5-3H3Z">
</path>
</symbol>
<symbol id="i-math" viewBox="0 0 24 24">
<rect x="4" y="2" width="16" height="20" rx="2">
</rect>
<path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h.01M16 19h.01">
</path>
</symbol>
<symbol id="i-chart" viewBox="0 0 24 24">
<path d="M3 20V4M3 20h18M8 16v-4M13 16V8M18 16V4">
</path>
</symbol>
<symbol id="i-poster" viewBox="0 0 24 24">
<rect x="3" y="3" width="18" height="18" rx="2">
</rect>
<circle cx="8" cy="8" r="1">
</circle>
<path d="m21 15-5-5-7 8-3-3-3 3">
</path>
</symbol>
<symbol id="i-headphones" viewBox="0 0 24 24">
<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3">
</path>
</symbol>
<symbol id="i-printer" viewBox="0 0 24 24">
<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2">
</path>
<path d="M6 14h12v8H6zM18 12h.01">
</path>
</symbol>
<symbol id="i-door" viewBox="0 0 24 24">
<path d="M3 21h18M6 21V4a1 1 0 0 1 .8-1L14 1v20M14 3h4v18M10 12h.01">
</path>
</symbol>
<symbol id="i-arrow" viewBox="0 0 24 24">
<path d="M5 12h14m-6-6 6 6-6 6">
</path>
</symbol>
<symbol id="i-layers" viewBox="0 0 24 24">
<path d="m12 2 10 5-10 5L2 7Z M2 12l10 5 10-5M2 17l10 5 10-5">
</path>
</symbol>
<symbol id="i-quiz" viewBox="0 0 24 24">
<path d="M9 9a3 3 0 1 1 5 2c-1 .6-2 1-2 3M12 17h.01">
</path>
<path d="M4 3h16v18H4z">
</path>
</symbol>
</defs>
</svg>
<main id="main">
<section className="hero" aria-labelledby="teacher-title">
<div className="hero-copy">
<p className="eyebrow">{t("heroLabel")}</p>
<h1 id="teacher-title">
<span>{t("heroTitle")}</span>
<span className="accent">{t("heroAccent")}</span>
</h1>
<p className="lead">{t("heroBody")}</p>
<div className="actions">
<a className="button primary" href={`/${locale}/pricing`}>{t("plans")}</a>
<a className="button secondary" href={"#modules"}>{t("explore")}</a>
</div>
</div>
<div className="hero-art">
<Image src="/marketing/20261205/teacher-hero-v1.webp" alt={t("heroAlt")} width={1536} height={1024} sizes="(max-width: 760px) 100vw, 66vw" priority/>
<span className="photo-symbol" aria-hidden="true">
<svg className="icon " aria-hidden="true">
<use href={"#i-spark"}>
</use>
</svg>
</span>
</div>
</section>
<div className="module-grid" id="modules">
<section className="module generator span8" aria-labelledby="gen-title">
<div className="generator-layout">
<div>
<p className="eyebrow">{t("genLabel")}</p>
<h2 id="gen-title">{t("genTitle")}</h2>
<p className="body">{t("genBody")}</p>
<button className="button lavender" type="button" aria-haspopup="dialog" ref={openerRef} onClick={() => setOpen(true)}>
<span>{t("genAction")}</span>
<svg className="icon " aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
</button>
</div>
<div className="idea-art" aria-hidden="true">
<div className="idea-center">
<svg className="icon " aria-hidden="true">
<use href={"#i-spark"}>
</use>
</svg>
<span>{t("idea")}</span>
</div>
<div className="idea-node node0">
<svg className="icon " aria-hidden="true">
<use href={"#i-book"}>
</use>
</svg>
<span>{t("reading")}</span>
</div>
<div className="idea-node node1">
<svg className="icon " aria-hidden="true">
<use href={"#i-math"}>
</use>
</svg>
<span>{t("math")}</span>
</div>
<div className="idea-node node2">
<svg className="icon " aria-hidden="true">
<use href={"#i-quiz"}>
</use>
</svg>
<span>{t("quiz")}</span>
</div>
<div className="idea-node node3">
<svg className="icon " aria-hidden="true">
<use href={"#i-poster"}>
</use>
</svg>
<span>{t("posters")}</span>
</div>
</div>
</div>
</section>
<section className="module quote span4" aria-labelledby="quote-title">
<span className="asterisk" aria-hidden="true">{"✳"}</span>
<h2 id="quote-title">{t("quoteTitle")}</h2>
<p className="quote-accent">{t("quoteAccent")}</p>
<details>
<summary>
<span>{t("quoteMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("quoteDetail")}</p>
</div>
</details>
</section>
<section className="module levels span4" aria-labelledby="level-title">
<div className="level-art" aria-hidden="true">
<span style={{ "--step": "0" } as CSSProperties}>
<small>{"A1 start"}</small>
</span>
<span style={{ "--step": "1" } as CSSProperties}>
<small>{"A1"}</small>
</span>
<span style={{ "--step": "2" } as CSSProperties}>
<small>{"A2"}</small>
</span>
<span style={{ "--step": "3" } as CSSProperties}>
<small>{"B1"}</small>
</span>
<span style={{ "--step": "4" } as CSSProperties}>
<small>{"B2"}</small>
</span>
<span style={{ "--step": "5" } as CSSProperties}>
<small>{"C1"}</small>
</span>
<span style={{ "--step": "6" } as CSSProperties}>
<small>{"C2"}</small>
</span>
</div>
<p className="eyebrow">{t("levelLabel")}</p>
<h2 id="level-title">{t("levelTitle")}</h2>
<p className="body">{t("levelBody")}</p>
<details>
<summary>
<span>{t("levelMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("levelDetail")}</p>
</div>
</details>
</section>
<section className="module live span8" aria-labelledby="live-title">
<div className="live-layout">
<div>
<p className="eyebrow">{t("liveLabel")}</p>
<h2 id="live-title">{t("liveTitle")}</h2>
<p className="body">{t("liveBody")}</p>
<details>
<summary>
<span>{t("liveMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("liveDetail")}</p>
</div>
</details>
</div>
<div className="live-art" role="img" aria-label={t("liveGraphicAlt")}>
<div className="bubble bubble-a">{"?"}</div>
<div className="bubble bubble-b">{"!"}</div>
<div className="bubble bubble-c">{"✦"}</div>
<svg className="live-lines" viewBox="0 0 300 260" aria-hidden="true">
<path d="M35 125C40 210 230 70 265 215M56 215Q140 100 240 50">
</path>
</svg>
<div className="people" aria-hidden="true">
<span>
</span>
<span>
</span>
<span>
</span>
</div>
</div>
</div>
</section>
<section className="module photo-story span8" aria-labelledby="class-title">
<div className="class-photo">
<Image src="/marketing/20261205/teacher-classroom-v1.webp" alt={t("classAlt")} width={1672} height={941} sizes="(max-width: 760px) 100vw, 66vw"/>
</div>
<div className="story-copy">
<p className="eyebrow">{t("classLabel")}</p>
<h2 id="class-title">{t("classTitle")}</h2>
<p className="body">{t("classBody")}</p>
<details>
<summary>
<span>{t("classMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("classDetail")}</p>
</div>
</details>
</div>
</section>
<section className="module spaces span4" aria-labelledby="space-title">
<div className="space-art" aria-hidden="true">
<span className="space-orbit">
</span>
<span className="room">
<svg className="icon " aria-hidden="true">
<use href={"#i-door"}>
</use>
</svg>
</span>
<span className="avatar av1">
</span>
<span className="avatar av2">
</span>
<span className="avatar av3">
</span>
</div>
<p className="eyebrow">{t("spaceLabel")}</p>
<h2 id="space-title">{t("spaceTitle")}</h2>
<p className="body">{t("spaceBody")}</p>
<details>
<summary>
<span>{t("spaceMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("spaceDetail")}</p>
</div>
</details>
</section>
<section className="module paper span6" aria-labelledby="paper-title">
<div className="paper-art">
<span className="paper-circle" aria-hidden="true">
</span>
<Image src="/marketing/20261205/authentic-geometry-sheet.png" alt={t("paperAlt")} width={582} height={827} sizes="(max-width: 760px) 100vw, 66vw"/>
<span className="print-symbol" aria-hidden="true">
<svg className="icon " aria-hidden="true">
<use href={"#i-printer"}>
</use>
</svg>
</span>
</div>
<div className="paper-copy">
<p className="eyebrow">{t("paperLabel")}</p>
<h2 id="paper-title">{t("paperTitle")}</h2>
<p className="body">{t("paperBody")}</p>
<details>
<summary>
<span>{t("paperMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("paperDetail")}</p>
<a className="text-link" href={"/marketing/20261205/authentic-geometry-sheet.png"} target="_blank" rel="noopener">{t("paperOriginal")}</a>
</div>
</details>
</div>
</section>
<section className="module support span6" aria-labelledby="support-title">
<div className="support-art" aria-hidden="true">
<svg className="icon " aria-hidden="true">
<use href={"#i-headphones"}>
</use>
</svg>
<div className="sound-bars">
<span style={{ "height": "30px" } as CSSProperties}>
</span>
<span style={{ "height": "54px" } as CSSProperties}>
</span>
<span style={{ "height": "78px" } as CSSProperties}>
</span>
<span style={{ "height": "42px" } as CSSProperties}>
</span>
<span style={{ "height": "96px" } as CSSProperties}>
</span>
<span style={{ "height": "64px" } as CSSProperties}>
</span>
<span style={{ "height": "35px" } as CSSProperties}>
</span>
<span style={{ "height": "72px" } as CSSProperties}>
</span>
<span style={{ "height": "46px" } as CSSProperties}>
</span>
</div>
</div>
<p className="eyebrow">{t("supportLabel")}</p>
<h2 id="support-title">{t("supportTitle")}</h2>
<p className="body">{t("supportBody")}</p>
<details>
<summary>
<span>{t("supportMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("supportDetail")}</p>
</div>
</details>
</section>
</div>
<section className="closer" aria-labelledby="closing-title">
<div>
<h2 id="closing-title">{t("closingTitle")}</h2>
<p>{t("closingBody")}</p>
</div>
<a className="button primary" href={`/${locale}/pricing`}>{t("closingAction")}</a>
</section>
</main>
<MarketingDialog open={open} onClose={() => setOpen(false)} openerRef={openerRef} title={t("dialogTitle")} closeLabel={t("close")}> <div className="dialog-body">
<p className="dialog-intro">{t("dialogIntro")}</p>
<div className="tool-list">
<div className="tool-item">
<svg className="icon " aria-hidden="true">
<use href={"#i-book"}>
</use>
</svg>
<div>
<h3>{t("toolReading")}</h3>
<p>{t("toolReadingBody")}</p>
</div>
</div>
<div className="tool-item">
<svg className="icon " aria-hidden="true">
<use href={"#i-math"}>
</use>
</svg>
<div>
<h3>{t("toolMath")}</h3>
<p>{t("toolMathBody")}</p>
</div>
</div>
<div className="tool-item">
<svg className="icon " aria-hidden="true">
<use href={"#i-quiz"}>
</use>
</svg>
<div>
<h3>{t("toolQuiz")}</h3>
<p>{t("toolQuizBody")}</p>
</div>
</div>
<div className="tool-item">
<svg className="icon " aria-hidden="true">
<use href={"#i-poster"}>
</use>
</svg>
<div>
<h3>{t("toolPosters")}</h3>
<p>{t("toolPostersBody")}</p>
</div>
</div>
<div className="tool-item">
<svg className="icon " aria-hidden="true">
<use href={"#i-chart"}>
</use>
</svg>
<div>
<h3>{t("toolTests")}</h3>
<p>{t("toolTestsBody")}</p>
</div>
</div>
<div className="tool-item">
<svg className="icon " aria-hidden="true">
<use href={"#i-layers"}>
</use>
</svg>
<div>
<h3>{t("toolPlans")}</h3>
<p>{t("toolPlansBody")}</p>
</div>
</div>
</div>
<p className="dialog-note">{t("dialogNote")}</p>
<a className="button primary" href={`/${locale}/321lessons`}>{t("library")}</a>
</div>
</MarketingDialog>
</div>; }
