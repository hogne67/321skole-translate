"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { ParentExampleDialog, ParentGoalExample } from "./ParentExamples";
import "./parents.css";
export function ParentsPresentation() { const t = useTranslations("publicPages.parents"); const locale = useLocale(); const [open, setOpen] = useState(false); const openerRef = useRef<HTMLButtonElement>(null); return <div className="marketing-page marketing-parents" id="top">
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
<symbol id="i-heart" viewBox="0 0 24 24">
<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z">
</path>
</symbol>
<symbol id="i-rocket" viewBox="0 0 24 24">
<path d="M14 5c3-3 7-3 7-3s0 4-3 7l-7 7-4-4ZM14 5H8L3 10l4 2M18 9v6l-5 5-2-4M6 16l-3 5 5-3">
</path>
<circle cx="16" cy="7" r="1">
</circle>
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
<section className="hero parents-hero" aria-labelledby="parents-title">
<div>
<p className="eyebrow">{t("p_hero_eyebrow")}</p>
<h1 id="parents-title">
<span>{t("heroTitle")}</span>
<span className="accent">{t("heroAccent")}</span>
</h1>
<p className="lead">{t("p_hero_description")}</p>
<div className="actions">
<a className="button primary" href={`/${locale}/login?mode=signup&next=${encodeURIComponent(`/${locale}/parent`)}`}>{t("p_hero_start")}</a>
<a className="button secondary" href={"#modules"}>{t("explore")}</a>
</div>
</div>
<div className="parents-photo">
<Image src="/marketing/20261205/family-learning-v1.webp" alt={t("heroAlt")} width={1536} height={1024} sizes="(max-width: 760px) 100vw, 66vw" priority/>
<span className="hero-heart" aria-hidden="true">
<svg className="icon" aria-hidden="true">
<use href={"#i-heart"}>
</use>
</svg>
</span>
<span className="hero-star" aria-hidden="true">
<svg className="icon" aria-hidden="true">
<use href={"#i-spark"}>
</use>
</svg>
</span>
</div>
</section>
<div className="module-grid" id="modules">
<section className="module create span8" aria-labelledby="create-title">
<div className="create-layout">
<div>
<p className="eyebrow">{t("createLabel")}</p>
<h2 id="create-title">{t("createTitle")}</h2>
<p className="body">{t("createBody")}</p>
<button type="button" className="button lavender" aria-haspopup="dialog" ref={openerRef} onClick={() => setOpen(true)}>
<span>{t("createAction")}</span>
<svg className="icon" aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
</button>
</div>
<div className="interest-art" aria-hidden="true">
<span className="interest-orbit">
</span>
<span className="interest-rocket">
<svg className="icon" aria-hidden="true">
<use href={"#i-rocket"}>
</use>
</svg>
</span>
<span className="interest-ball">
<svg viewBox="0 0 60 60">
<circle cx="30" cy="30" r="24">
</circle>
<path d="m30 19 10 7-4 12H24l-4-12ZM30 6v13M54 27l-14-1M44 49l-8-11M16 49l8-11M6 27l14-1">
</path>
</svg>
</span>
<span className="interest-spark">
<svg className="icon" aria-hidden="true">
<use href={"#i-spark"}>
</use>
</svg>
</span>
</div>
</div>
</section>
<section className="module parent-quote span4" aria-labelledby="quote-title">
<span className="quote-heart" aria-hidden="true">
<svg className="icon" aria-hidden="true">
<use href={"#i-heart"}>
</use>
</svg>
</span>
<h2 id="quote-title">{t("quoteTitle")}</h2>
<p className="body">{t("quoteBody")}</p>
</section>
<section className="module together span8" aria-labelledby="together-title">
<div className="together-photo">
<Image src="/marketing/20261205/parents-study.webp" alt={t("togetherAlt")} width={1000} height={642} sizes="(max-width: 760px) 100vw, 66vw"/>
</div>
<div className="together-copy">
<p className="eyebrow">{t("togetherLabel")}</p>
<h2 id="together-title">{t("togetherTitle")}</h2>
<p className="body">{t("togetherBody")}</p>
<details>
<summary>
<span>{t("togetherMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("togetherDetail")}</p>
</div>
</details>
</div>
</section>
<section className="module parent-library span4" aria-labelledby="library-title">
<div className="library-art" aria-hidden="true">
<span>
<svg className="icon" aria-hidden="true">
<use href={"#i-book"}>
</use>
</svg>
</span>
<span>
<svg className="icon" aria-hidden="true">
<use href={"#i-math"}>
</use>
</svg>
</span>
<span>
<svg className="icon" aria-hidden="true">
<use href={"#i-spark"}>
</use>
</svg>
</span>
</div>
<h2 id="library-title">{t("libraryTitle")}</h2>
<p className="body">{t("libraryBody")}</p>
<a className="text-link" href={`/${locale}/321lessons`}>{t("p_library_action")}</a>
</section>
<section className="module parent-goals span6" aria-labelledby="goals-title">
<div className="steps-art" aria-hidden="true">
<span>
</span>
<span>
</span>
<span>
</span>
<i>
<svg className="icon" aria-hidden="true">
<use href={"#i-spark"}>
</use>
</svg>
</i>
</div>
<h2 id="goals-title">{t("goalTitle")}</h2>
<p className="body">{t("goalBody")}</p>
<details>
<summary>
<span>{t("p_goals_detailsTitle")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("p_goals_details")}</p>
<ParentGoalExample />
</div>
</details>
</section>
<section className="module parent-room span6" aria-labelledby="room-title">
<div className="room-art" aria-hidden="true">
<span className="room-door">
<svg className="icon" aria-hidden="true">
<use href={"#i-door"}>
</use>
</svg>
</span>
<span className="room-token token-book">
<svg className="icon" aria-hidden="true">
<use href={"#i-book"}>
</use>
</svg>
</span>
<span className="room-token token-heart">
<svg className="icon" aria-hidden="true">
<use href={"#i-heart"}>
</use>
</svg>
</span>
<span className="room-token token-chart">
<svg className="icon" aria-hidden="true">
<use href={"#i-chart"}>
</use>
</svg>
</span>
</div>
<h2 id="room-title">{t("familyTitle")}</h2>
<p className="body">{t("familyBody")}</p>
<details>
<summary>
<span>{t("familyMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<ol className="family-steps">
<li>
<span aria-hidden="true">{"01"}</span>
<div>
<h3>{t("p_family_steps_0_title")}</h3>
<p>{t("p_family_steps_0_text")}</p>
</div>
</li>
<li>
<span aria-hidden="true">{"02"}</span>
<div>
<h3>{t("p_family_steps_1_title")}</h3>
<p>{t("p_family_steps_1_text")}</p>
</div>
</li>
<li>
<span aria-hidden="true">{"03"}</span>
<div>
<h3>{t("p_family_steps_2_title")}</h3>
<p>{t("p_family_steps_2_text")}</p>
</div>
</li>
</ol>
<a className="button secondary" href={`/${locale}/login?mode=signup&next=${encodeURIComponent(`/${locale}/parent`)}`}>{t("p_closing_start")}</a>
</div>
</details>
</section>
<section className="module greetings span4" aria-labelledby="greeting-title">
<span className="big-quote" aria-hidden="true">{"“"}</span>
<h2 id="greeting-title">{t("greetingTitle")}</h2>
<p className="body">{t("p_greetings_copy")}</p>
<blockquote className="greeting-quote">{t("p_greetings_quote")}</blockquote>
</section>
<section className="module parent-audio span4" aria-labelledby="audio-title">
<div className="audio-art" aria-hidden="true">
<svg className="icon" aria-hidden="true">
<use href={"#i-headphones"}>
</use>
</svg>
<span>
</span>
<span>
</span>
<span>
</span>
<span>
</span>
</div>
<h2 id="audio-title">{t("audioTitle")}</h2>
<p className="body">{t("audioBody")}</p>
<details>
<summary>
<span>{t("p_audio_detailsTitle")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("p_audio_details")}</p>
</div>
</details>
</section>
<section className="module parent-trust span4" aria-labelledby="trust-title">
<div className="trust-art" aria-hidden="true">
<svg className="icon" aria-hidden="true">
<use href={"#i-shield"}>
</use>
</svg>
</div>
<h2 id="trust-title">{t("trustTitle")}</h2>
<p className="body">{t("p_trust_copy")}</p>
<details>
<summary>
<span>{t("trustMore")}</span>
<span className="plus" aria-hidden="true">
</span>
</summary>
<div className="expanded">
<p>{t("trustDetail")}</p>
<a className="text-link" href={`/${locale}/school/trust`}>{t("p_trust_action")}</a>
</div>
</details>
</section>
</div>
<section className="closer parents-closer" aria-labelledby="closing-title">
<div>
<h2 id="closing-title">{t("closingTitle")}</h2>
<p>{t("p_closing_copy")}</p>
</div>
<div className="actions">
<a className="button primary" href={`/${locale}/login?mode=signup&next=${encodeURIComponent(`/${locale}/parent`)}`}>{t("p_closing_start")}</a>
<a className="button secondary" href={`/${locale}/pricing`}>{t("p_closing_pricing")}</a>
</div>
</section>
</main>
<ParentExampleDialog open={open} onClose={() => setOpen(false)} openerRef={openerRef}/>
</div>; }
