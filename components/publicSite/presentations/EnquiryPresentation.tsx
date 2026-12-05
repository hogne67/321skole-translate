"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { SchoolEnquiry } from "./SchoolEnquiry";
import "./enquiry.css";
export function EnquiryPresentation() { const t = useTranslations("publicPages.enquiry"); const locale = useLocale(); return <div className="marketing-page marketing-enquiry" id="top">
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
<a className="back-link" href={`/${locale}/skoler`}>
<svg className="icon" aria-hidden="true">
<use href={"#i-arrow"}>
</use>
</svg>
<span>{t("back")}</span>
</a>
<div className="enquiry-layout">
<section className="enquiry-intro" aria-labelledby="enquiry-title">
<p className="eyebrow">{t("eyebrow")}</p>
<h1 id="enquiry-title">
<span>{t("title")}</span>
<span className="accent">{t("accent")}</span>
</h1>
<p className="lead">{t("lead")}</p>
</section>
<div className="enquiry-panel">
<SchoolEnquiry />
</div>
<section className="benefits" aria-label="321school">
<div className="benefit-card">
<span className="benefit-mark" aria-hidden="true">
<svg className="icon" aria-hidden="true">
<use href={"#i-book"}>
</use>
</svg>
</span>
<h2>
<span>{t("benefitTitle")}</span>
<span>{t("benefitAccent")}</span>
</h2>
<p>{t("benefitBody")}</p>
<div className="support-line">
<span aria-hidden="true">
<svg className="icon" aria-hidden="true">
<use href={"#i-spark"}>
</use>
</svg>
</span>
<div>
<h3>{t("supportTitle")}</h3>
<p>{t("supportBody")}</p>
</div>
</div>
</div>
<div className="learning-photo">
<Image src="/marketing/20261205/school-learning-v1.webp" alt={t("photoAlt")} width={1536} height={1024} sizes="(max-width: 760px) 100vw, 66vw"/>
</div>
</section>
</div>
<aside className="trust-note">
<span className="trust-icon" aria-hidden="true">
<svg className="icon" aria-hidden="true">
<use href={"#i-shield"}>
</use>
</svg>
</span>
<div>
<h2>{t("trustTitle")}</h2>
<p>{t("trustBody")}</p>
</div>
<a className="button secondary" href={`/${locale}/school/trust`}>{t("trustAction")}</a>
</aside>
</main>
</div>; }
