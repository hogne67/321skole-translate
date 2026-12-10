"use client";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { studentEntryLinks } from "@/lib/publicSite/studentEntryLinks";
import { MarketingDialog } from "./MarketingDialog";
import "./home.css";
export function HomePresentation() {
const t = useTranslations("publicPages.home");
const landing = useTranslations("landing.hero");
const locale = useLocale();
const [open, setOpen] = useState(false);
const openerRef = useRef<HTMLButtonElement>(null);
return <div className="marketing-page marketing-home" id="top">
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
<section className="hero home-hero" aria-labelledby="home-title">
<div className="hero-copy">
<p className="eyebrow">{t("heroLabel")}</p>
<h1 id="home-title">
<span>{t("heroTitle")}</span>
<span className="accent">{t("heroAccent")}</span>
</h1>
<p className="lead">{t("heroBody")}</p>
<p className="hero-tagline">{t("heroTagline")}</p>
<div className="actions">
<a className="button primary" href={"#entry"}>{t("entryAction")}</a>
<a className="button secondary" href={"#modules"}>{t("explore")}</a>
</div>
{process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED === "true" ? (
<Link className="text-link min-h-11 py-3 underline-offset-4" href={studentEntryLinks(locale).code}>
{landing("ctaStudentCode")}
</Link>
) : null}
</div>
<div className="hero-universe">
<span className="orbit orbit-one" aria-hidden="true">
</span>
<span className="orbit orbit-two" aria-hidden="true">
</span>
<div className="hero-collage">
<div className="collage-teacher">
<Image src="/marketing/20261205/teacher-hero-v1.webp" alt={t("heroTeacherAlt")} width={1536} height={1024} sizes="(max-width: 760px) 100vw, 66vw" priority/>
</div>
<div className="collage-student">
<Image src="/marketing/20261205/student-mastery-v1.webp" alt={t("heroStudentAlt")} width={1536} height={1024} sizes="(max-width: 760px) 100vw, 66vw"/>
</div>
<div className="collage-family">
<Image src="/marketing/20261205/family-learning-v1.webp" alt={t("heroFamilyAlt")} width={1536} height={1024} sizes="(max-width: 760px) 100vw, 66vw"/>
</div>
</div>
<span className="universe-star" aria-hidden="true">
<svg className="icon " aria-hidden="true">
<use href={"#i-spark"}>
</use>
</svg>
</span>
<span className="universe-math" aria-hidden="true">
<svg className="icon " aria-hidden="true">
<use href={"#i-math"}>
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
<section className="module quote curiosity span4" aria-labelledby="curiosity-title">
<span className="asterisk" aria-hidden="true">{"✳"}</span>
<h2 id="curiosity-title">{t("quoteTitle")}</h2>
<p className="curiosity-copy">{t("quoteBody")}</p>
</section>
</div>
<section className="role-section" id="entry" aria-labelledby="roles-title">
<p className="eyebrow">{t("rolesLabel")}</p>
<h2 id="roles-title">{t("rolesTitle")}</h2>
<div className="entry-grid">
<a className="entry teacher-entry" id="for-teachers" href={`/${locale}/for/teachers`}>
<span className="entry-icon">
<svg className="icon " aria-hidden="true">
<use href={"#i-book"}>
</use>
</svg>
</span>
<span className="entry-copy">
<h3>{t("roleTeacherTitle")}</h3>
<p>{t("roleTeacherBody")}</p>
</span>
<svg className="icon entry-arrow" aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
</a>
<a className="entry student-entry" href={`/${locale}/for/students`}>
<span className="entry-icon">
<svg className="icon " aria-hidden="true">
<use href={"#i-layers"}>
</use>
</svg>
</span>
<span className="entry-copy">
<h3>{t("roleStudentTitle")}</h3>
<p>{t("roleStudentBody")}</p>
</span>
<svg className="icon entry-arrow" aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
</a>
<a className="entry parent-entry" href={`/${locale}/for/parents`}>
<span className="entry-icon">
<svg className="icon " aria-hidden="true">
<use href={"#i-spark"}>
</use>
</svg>
</span>
<span className="entry-copy">
<h3>{t("roleParentTitle")}</h3>
<p>{t("roleParentBody")}</p>
</span>
<svg className="icon entry-arrow" aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
</a>
<a className="entry school-entry" href={`/${locale}/skoler`}>
<span className="entry-icon">
<svg className="icon " aria-hidden="true">
<use href={"#i-door"}>
</use>
</svg>
</span>
<span className="entry-copy">
<h3>{t("roleSchoolTitle")}</h3>
<p>{t("roleSchoolBody")}</p>
</span>
<svg className="icon entry-arrow" aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
</a>
</div>
</section>
<div className="module-grid discovery-grid">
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
<section className="module listen span4" aria-labelledby="audio-title">
<div className="audio-art" aria-hidden="true">
<svg className="icon " aria-hidden="true">
<use href={"#i-headphones"}>
</use>
</svg>
<div className="audio-bars">
<span style={{ "height": "38px" }}>
</span>
<span style={{ "height": "68px" }}>
</span>
<span style={{ "height": "105px" }}>
</span>
<span style={{ "height": "54px" }}>
</span>
<span style={{ "height": "87px" }}>
</span>
<span style={{ "height": "42px" }}>
</span>
</div>
</div>
<p className="eyebrow">{t("audioLabel")}</p>
<h2 id="audio-title">{t("audioTitle")}</h2>
<p className="body">{t("audioBody")}</p>
<details>
<summary>
<span>{t("audioMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("audioDetail")}</p>
</div>
</details>
</section>
<section className="module photo-story family-story span8" aria-labelledby="family-title">
<div className="class-photo">
<Image src="/marketing/20261205/family-learning-v1.webp" alt={t("classAlt")} width={1536} height={1024} sizes="(max-width: 760px) 100vw, 66vw"/>
</div>
<div className="story-copy">
<p className="eyebrow">{t("classLabel")}</p>
<h2 id="family-title">{t("classTitle")}</h2>
<p className="body">{t("classBody")}</p>
<details>
<summary>
<span>{t("classMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("classDetail")}</p>
<a className="text-link" href={`/${locale}/for/parents`}>{t("parentAction")}</a>
</div>
</details>
</div>
</section>
<section className="module self-study span4" aria-labelledby="self-title">
<div className="self-photo">
<Image src="/marketing/20261205/adult-hijab-study-v1.webp" alt={t("selfAlt")} width={1536} height={1024} sizes="(max-width: 760px) 100vw, 66vw"/>
</div>
<div className="self-copy">
<p className="eyebrow">{t("selfLabel")}</p>
<h2 id="self-title">{t("selfTitle")}</h2>
<p className="body">{t("selfBody")}</p>
<details>
<summary>
<span>{t("selfMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("selfDetail")}</p>
<a className="text-link" href={`/${locale}/for/students`}>{t("selfAction")}</a>
</div>
</details>
</div>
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
<section className="module trust-story span6" aria-labelledby="trust-title">
<div className="trust-art" aria-hidden="true">
<span className="trust-halo">
</span>
<svg className="icon " aria-hidden="true">
<use href={"#i-shield"}>
</use>
</svg>
</div>
<p className="eyebrow">{t("trustLabel")}</p>
<h2 id="trust-title">{t("trustTitle")}</h2>
<p className="body">{t("trustBody")}</p>
<details>
<summary>
<span>{t("trustMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("trustDetail")}</p>
<a className="text-link" href={`/${locale}/school/trust`}>{t("trustAction")}</a>
</div>
</details>
</section>
</div>
<section className="closer home-closer" aria-labelledby="closing-title">
<div>
<h2 id="closing-title">{t("closingTitle")}</h2>
<p>{t("closingBody")}</p>
</div>
<div className="actions">
<a className="button primary" href={"#entry"}>{t("entryAction")}</a>
<a className="button secondary" href={`/${locale}/pricing`}>{t("closingAction")}</a>
</div>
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
