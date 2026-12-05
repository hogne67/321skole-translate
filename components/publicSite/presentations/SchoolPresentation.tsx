"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { MarketingDialog } from "./MarketingDialog";
import "./school.css";
export function SchoolPresentation() { const t = useTranslations("publicPages.school"); const locale = useLocale(); const [open, setOpen] = useState(false); const openerRef = useRef<HTMLButtonElement>(null); return <div className="marketing-page marketing-school" id="top">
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
<symbol id="i-shield" viewBox="0 0 24 24">
<path d="m12 2 8 3v6c0 7-8 11-8 11S4 18 4 11V5Z">
</path>
<path d="m9 12 2 2 4-4">
</path>
</symbol>
</defs>
</svg>
<main id="main">
<section className="hero school-hero" aria-labelledby="school-title">
<div>
<p className="eyebrow">{t("heroLabel")}</p>
<h1 id="school-title">
<span>{t("heroTitle")}</span>
<span className="accent">{t("heroAccent")}</span>
</h1>
<p className="lead">{t("heroBody")}</p>
<p className="tagline">{t("heroTagline")}</p>
<div className="actions">
<a className="button primary" href={"#start"}>{t("startAction")}</a>
<a className="button secondary" href={"#trust"}>{t("trustAction")}</a>
</div>
</div>
<div className="school-photo">
<Image src="/marketing/20261205/school-learning-v1.webp" alt={t("heroAlt")} width={1536} height={1024} sizes="(max-width: 760px) 100vw, 66vw" priority/>
<span className="photo-badge badge-spark">
<svg className="icon" aria-hidden="true">
<use href={"#i-spark"}>
</use>
</svg>
</span>
<span className="photo-badge badge-shield">
<svg className="icon" aria-hidden="true">
<use href={"#i-shield"}>
</use>
</svg>
</span>
</div>
</section>
<aside className="country-note" hidden={true}>
<p>{t("countryNote")}</p>
<a className="text-link" href={`/${locale}/contact`}>{t("contact")}</a>
</aside>
<div className="module-grid" id="modules">
<section className="module teaching span8" aria-labelledby="teach-title">
<p className="eyebrow">{t("teachLabel")}</p>
<h2 id="teach-title">{t("teachTitle")}</h2>
<p className="body">{t("teachBody")}</p>
<div className="tool-ribbon" aria-hidden="true">
<span>
<svg className="icon" aria-hidden="true">
<use href={"#i-book"}>
</use>
</svg>
<span>{t("reading")}</span>
</span>
<span>
<svg className="icon" aria-hidden="true">
<use href={"#i-math"}>
</use>
</svg>
<span>{t("math")}</span>
</span>
<span>
<svg className="icon" aria-hidden="true">
<use href={"#i-quiz"}>
</use>
</svg>
<span>{t("quiz")}</span>
</span>
<span>
<svg className="icon" aria-hidden="true">
<use href={"#i-poster"}>
</use>
</svg>
<span>{t("posters")}</span>
</span>
</div>
<details>
<summary>
<span>{t("teachMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("teachDetail")}</p>
<a className="text-link" href={`/${locale}/for/teachers`}>{t("teacherAction")}</a>
</div>
</details>
</section>
<section className="module school-quote span4" aria-labelledby="quote-title">
<span className="asterisk" aria-hidden="true">{"✳"}</span>
<h2 id="quote-title">{t("quoteTitle")}</h2>
<p className="body">{t("quoteBody")}</p>
</section>
<section className="module classroom span8" aria-labelledby="class-title">
<div className="class-photo">
<Image src="/marketing/20261205/teacher-classroom-v1.webp" alt={t("classAlt")} width={1536} height={1024} sizes="(max-width: 760px) 100vw, 66vw"/>
</div>
<div className="class-copy">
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
<section className="module school-spaces span4" aria-labelledby="spaces-title">
<div className="rooms-art" aria-hidden="true">
<span>
<svg className="icon" aria-hidden="true">
<use href={"#i-door"}>
</use>
</svg>
</span>
<span>
<svg className="icon" aria-hidden="true">
<use href={"#i-book"}>
</use>
</svg>
</span>
<span>
<svg className="icon" aria-hidden="true">
<use href={"#i-chart"}>
</use>
</svg>
</span>
<i>
</i>
</div>
<p className="eyebrow">{t("spaceLabel")}</p>
<h2 id="spaces-title">{t("spaceTitle")}</h2>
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
</div>
<section className="trust-intro" id="trust" aria-labelledby="trust-title">
<p className="eyebrow">{t("trustLabel")}</p>
<div>
<h2 id="trust-title">{t("trustTitle")}</h2>
<p className="lead">{t("trustBody")}</p>
</div>
</section>
<div className="module-grid trust-grid">
<section className="module documents span8" aria-label="Trust Center">
<div className="doc-visual" aria-hidden="true">
<span className="doc-orbit">
</span>
<span className="big-shield">
<svg className="icon" aria-hidden="true">
<use href={"#i-shield"}>
</use>
</svg>
</span>
<span className="little-spark">
<svg className="icon" aria-hidden="true">
<use href={"#i-spark"}>
</use>
</svg>
</span>
</div>
<div className="doc-actions">
<button type="button" className="button dark" aria-haspopup="dialog" ref={openerRef} onClick={() => setOpen(true)}>
<span>{t("docsAction")}</span>
<svg className="icon" aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
</button>
<a className="text-link" href={`/${locale}/school/trust`}>{t("trustLink")}</a>
</div>
<div className="doc-tabs">
<a className="text-link" href={`/${locale}/school/privacy`}>{t("docPrivacy")}</a>
<a className="text-link" href={`/${locale}/school/dpa`}>{t("docDpa")}</a>
<a className="text-link" href={`/${locale}/school/subprocessors`}>{t("docProviders")}</a>
</div>
</section>
<section className="module school-ai span4" aria-labelledby="ai-title">
<div className="ai-symbol" aria-hidden="true">
<svg className="icon" aria-hidden="true">
<use href={"#i-spark"}>
</use>
</svg>
</div>
<p className="eyebrow">{t("aiLabel")}</p>
<h2 id="ai-title">{t("aiTitle")}</h2>
<p className="body">{t("aiBody")}</p>
<details>
<summary>
<span>{t("aiMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("aiDetail")}</p>
<a className="text-link" href={`/${locale}/school/ai-guidelines`}>{t("aiLink")}</a>
</div>
</details>
</section>
<section className="module storage span4" aria-labelledby="storage-title">
<div className="data-art" aria-hidden="true">
<span>
</span>
<span>
</span>
<span>
</span>
<i>
<svg className="icon" aria-hidden="true">
<use href={"#i-shield"}>
</use>
</svg>
</i>
</div>
<p className="eyebrow">{t("storageLabel")}</p>
<h2 id="storage-title">{t("storageTitle")}</h2>
<p className="body">{t("storageBody")}</p>
<details>
<summary>
<span>{t("storageMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("storageDetail")}</p>
<a className="text-link" href={`/${locale}/school/subprocessors`}>{t("providersLink")}</a>
</div>
</details>
</section>
<section className="module agreement span4" aria-labelledby="dpa-title">
<div className="agreement-art" aria-hidden="true">
<span>
<i>
</i>
<i>
</i>
<i>
</i>
<b>{"✓"}</b>
</span>
</div>
<p className="eyebrow">{t("dpaLabel")}</p>
<h2 id="dpa-title">{t("dpaTitle")}</h2>
<p className="body">{t("dpaBody")}</p>
<details>
<summary>
<span>{t("dpaMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("dpaDetail")}</p>
<a className="text-link" href={`/${locale}/school/dpa`}>{t("dpaLink")}</a>
</div>
</details>
</section>
<section className="module security span4" aria-labelledby="security-title">
<div className="access-art" aria-hidden="true">
<svg className="icon" aria-hidden="true">
<use href={"#i-door"}>
</use>
</svg>
<span>
<svg className="icon" aria-hidden="true">
<use href={"#i-shield"}>
</use>
</svg>
</span>
</div>
<p className="eyebrow">{t("securityLabel")}</p>
<h2 id="security-title">{t("securityTitle")}</h2>
<p className="body">{t("securityBody")}</p>
<details>
<summary>
<span>{t("securityMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("securityDetail")}</p>
<a className="text-link" href={`/${locale}/school/privacy`}>{t("securityLink")}</a>
</div>
</details>
</section>
</div>
<section className="start-section" id="start" aria-labelledby="start-title">
<div className="start-copy">
<p className="eyebrow">{t("startLabel")}</p>
<h2 id="start-title">{t("startTitle")}</h2>
<p className="lead">{t("startBody")}</p>
<div className="actions">
<a className="button primary" href={`/${locale}/skoler/bestilling`}>{t("orderAction")}</a>
</div>
<p className="order-note">{t("orderNote")}</p>
<details>
<summary>
<span>{t("costMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("costDetail")}</p>
</div>
</details>
</div>
<ol className="steps">
<li>
<span className="step-number" aria-hidden="true">{"01"}</span>
<div>
<h3>{t("step1")}</h3>
<p>{t("step1Body")}</p>
</div>
</li>
<li>
<span className="step-number" aria-hidden="true">{"02"}</span>
<div>
<h3>{t("step2")}</h3>
<p>{t("step2Body")}</p>
</div>
</li>
<li>
<span className="step-number" aria-hidden="true">{"03"}</span>
<div>
<h3>{t("step3")}</h3>
<p>{t("step3Body")}</p>
</div>
</li>
</ol>
</section>
</main>
<MarketingDialog open={open} onClose={() => setOpen(false)} openerRef={openerRef} title={t("dialogTitle")} closeLabel={t("close")}> <div className="dialog-body">
<p className="dialog-intro">{t("dialogIntro")}</p>
<div className="document-list">
<a href={`/${locale}/school/trust`}>
<svg className="icon" aria-hidden="true">
<use href={"#i-shield"}>
</use>
</svg>
<span>
<h3>{t("docTrust")}</h3>
<p>{t("docTrustBody")}</p>
</span>
<svg className="icon" aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
</a>
<a href={`/${locale}/school/privacy`}>
<svg className="icon" aria-hidden="true">
<use href={"#i-book"}>
</use>
</svg>
<span>
<h3>{t("docPrivacy")}</h3>
<p>{t("docPrivacyBody")}</p>
</span>
<svg className="icon" aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
</a>
<a href={`/${locale}/school/dpa`}>
<svg className="icon" aria-hidden="true">
<use href={"#i-layers"}>
</use>
</svg>
<span>
<h3>{t("docDpa")}</h3>
<p>{t("docDpaBody")}</p>
</span>
<svg className="icon" aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
</a>
<a href={`/${locale}/school/subprocessors`}>
<svg className="icon" aria-hidden="true">
<use href={"#i-door"}>
</use>
</svg>
<span>
<h3>{t("docProviders")}</h3>
<p>{t("docProvidersBody")}</p>
</span>
<svg className="icon" aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
</a>
<a href={`/${locale}/school/ai-guidelines`}>
<svg className="icon" aria-hidden="true">
<use href={"#i-spark"}>
</use>
</svg>
<span>
<h3>{t("docAi")}</h3>
<p>{t("docAiBody")}</p>
</span>
<svg className="icon" aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
</a>
<a href={`/${locale}/school/data-rights`}>
<svg className="icon" aria-hidden="true">
<use href={"#i-chart"}>
</use>
</svg>
<span>
<h3>{t("docRights")}</h3>
<p>{t("docRightsBody")}</p>
</span>
<svg className="icon" aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
</a>
</div>
</div>
</MarketingDialog>
</div>; }
