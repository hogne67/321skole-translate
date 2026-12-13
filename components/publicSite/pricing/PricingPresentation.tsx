"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowDown, ArrowRight, BookOpen, Check, ChevronDown, GraduationCap, Heart, Headphones, KeyRound, Layers, Sparkles, X } from "lucide-react";
import { PublicDisclosure, PublicModule } from "@/components/publicSite/PublicModules";
import { formatPublicPrice, type PublicPricing } from "@/lib/billing/publicPricing";
import "./pricing.css";

export type TierKey = "free" | "basic" | "plus" | "pro";
export type RoleKey = "teacher" | "student" | "parent";
export type FeatureRow = { labelKey: string; values: Record<TierKey, string> };
export type RoleSection = { id: RoleKey; titleKey: string; rows: FeatureRow[] };

type Props = { pricing: PublicPricing; role: RoleSection; roles: RoleSection[]; onRoleChange: (role: RoleKey) => void; isLoggedIn: boolean; onClose: () => void };
const roleIcons = { teacher: GraduationCap, student: BookOpen, parent: Heart };
const highlights: Record<RoleKey, string[]> = {
  teacher: ["features.studentCount", "features.createSpaces", "features.premiumGenerator"],
  student: ["features.premiumGenerator", "features.aiTaskFeedback", "features.pdfPrints"],
  parent: ["features.premiumGenerator", "features.aiChildFeedbackSupport", "features.pdfPrints"],
};

function plansFor(role: RoleKey): TierKey[] { return role === "teacher" ? ["free", "basic", "plus", "pro"] : ["free", "pro"]; }

function Price({ tier, role, pricing, compact = false }: { tier: TierKey; role: RoleKey; pricing: PublicPricing; compact?: boolean }) {
  const locale = useLocale();
  const t = useTranslations("pricing");
  const price = tier === "free" ? { unitAmount: 0, currency: pricing.currency } : pricing.plans[role][tier];
  return <p className={"pricing-price" + (compact ? " pricing-price-compact" : "")}>
    {price ? <><strong>{formatPublicPrice(price, locale)}</strong>{tier !== "free" ? <span>{t("perMonth")}</span> : <span>{t("design.freePeriod")}</span>}</> : <span className="pricing-unavailable">{t("priceUnavailable")}</span>}
  </p>;
}

function FeatureValue({ value }: { value: string }) {
  const t = useTranslations("pricing.design");
  return value === "CHECK" ? <span className="pricing-included"><Check size={18} aria-hidden="true" /><span className="pricing-sr-only">{t("included")}</span></span> : <span>{value}</span>;
}

function PlanCards({ role, pricing, isLoggedIn }: Pick<Props, "role" | "pricing" | "isLoggedIn">) {
  const t = useTranslations("pricing");
  const locale = useLocale();
  const href = isLoggedIn ? "/" + locale + "/account/billing" : "/" + locale + "/login?mode=signup&next=" + encodeURIComponent("/" + locale + "/account/billing");
  return <div className={"pricing-plans pricing-plans-" + role.id}>
    {plansFor(role.id).map(tier => <article className={"pricing-plan pricing-plan-" + tier} key={tier} aria-labelledby={"price-plan-" + tier}>
      <span className="pricing-eyebrow">{t("design.planIntro." + role.id + "." + tier)}</span>
      <h3 id={"price-plan-" + tier}>{t("tiers." + tier + ".name")}</h3>
      <Price tier={tier} role={role.id} pricing={pricing} />
      <p className="pricing-plan-description">{t("design.planBody." + role.id + "." + tier)}</p>
      <dl className="pricing-plan-facts">{highlights[role.id].map(key => {
        const row = role.rows.find(r => r.labelKey === key);
        return row ? <div key={key}><dt>{t(key)}</dt><dd><FeatureValue value={row.values[tier]} /></dd></div> : null;
      })}</dl>
      <Link className="pricing-button pricing-plan-action" href={href} aria-label={t("compare.choose") + ": " + t("tiers." + tier + ".name")}>{t(tier === "free" ? "design.startFree" : "compare.choose")}<ArrowRight size={18} aria-hidden="true" /></Link>
    </article>)}
  </div>;
}

function FullComparison({ role, pricing }: Pick<Props, "role" | "pricing">) {
  const t = useTranslations("pricing");
  const plans = plansFor(role.id);
  // Browsers may restore the native open attribute when revisiting this page.
  return <details className="pricing-comparison" key={role.id} suppressHydrationWarning>
    <summary><div><span className="pricing-eyebrow">{t("design.compare.eyebrow")}</span><h3>{t("design.compare.title")}</h3><p>{t("design.compare.body")}</p></div><span className="pricing-disclosure-icon"><ChevronDown size={22} aria-hidden="true" /></span></summary>
    <div className="pricing-comparison-desktop"><table><caption className="pricing-sr-only">{t("design.compare.caption", { role: t("design.roles." + role.id) })}</caption><thead><tr><th scope="col">{t("compare.function")}</th>{plans.map(plan => <th scope="col" key={plan}>{t("tiers." + plan + ".name")}</th>)}</tr></thead><tbody>{role.rows.map(row => <tr key={row.labelKey}><th scope="row">{t(row.labelKey)}</th>{plans.map(plan => <td key={plan}><FeatureValue value={row.values[plan]} /></td>)}</tr>)}</tbody></table></div>
    <div className="pricing-comparison-mobile">{plans.map(plan => <details key={plan} className="pricing-mobile-plan"><summary><span>{t("tiers." + plan + ".name")}</span><ChevronDown size={18} aria-hidden="true" /></summary><Price tier={plan} role={role.id} pricing={pricing} compact /><dl>{role.rows.map(row => <div key={row.labelKey}><dt>{t(row.labelKey)}</dt><dd><FeatureValue value={row.values[plan]} /></dd></div>)}</dl></details>)}</div>
  </details>;
}

export function PricingPresentation({ pricing, role, roles, onRoleChange, isLoggedIn, onClose }: Props) {
  const t = useTranslations("pricing");
  const locale = useLocale();
  const Icon = roleIcons[role.id];
  const tone = role.id === "teacher" ? "blue" : role.id === "parent" ? "mint" : "violet";
  return <main className="pricing-page" data-pricing-currency={pricing.currency}>
    <div className="pricing-wrap">
      <div className="pricing-close-row"><button type="button" onClick={onClose} className="pricing-close"><X size={16} aria-hidden="true" />{t("buttons.close")}</button></div>
      <header className="pricing-hero"><div><span className="pricing-eyebrow">{t("design.hero.eyebrow")}</span><h1>{t("hero.title")}</h1><p>{t("design.hero.body")}</p><a href="#pricing-plans" className="pricing-text-link">{t("design.hero.action")}<ArrowDown size={18} aria-hidden="true" /></a></div><div className="pricing-free-note"><span className="pricing-free-art" aria-hidden="true"><Sparkles size={44} strokeWidth={1.4} /><span /><span /><span /></span><h2>{t("design.freeNote.title")}</h2><p>{t("design.freeNote.body")}</p></div></header>

      <section id="pricing-plans" className="pricing-role-section" aria-labelledby="pricing-role-title">
        <div className="pricing-role-selector" role="group" aria-label={t("design.chooseRole")}>{roles.map(item => {
          const RoleIcon = roleIcons[item.id];
          return <button key={item.id} type="button" aria-pressed={role.id === item.id} onClick={() => onRoleChange(item.id)}><RoleIcon size={20} aria-hidden="true" />{t("design.roles." + item.id)}</button>;
        })}</div>
        <PublicModule tone={tone} className="pricing-role-spotlight" labelledBy="pricing-role-title">
          <div className="pricing-role-symbol" aria-hidden="true"><Icon size={64} strokeWidth={1.25} /></div><div><span className="pricing-eyebrow">{t("design.roleIntro." + role.id + ".eyebrow")}</span><h2 id="pricing-role-title">{t("design.roleIntro." + role.id + ".title")}</h2><p>{t("design.roleIntro." + role.id + ".body")}</p></div>
          <ul className="pricing-role-benefits">{["one", "two", "three"].map(key => <li key={key}><Check size={18} aria-hidden="true" />{t("design.roleIntro." + role.id + "." + key)}</li>)}</ul>
        </PublicModule>
        {role.id === "student" ? <p className="pricing-school-short"><GraduationCap size={21} aria-hidden="true" />{t("design.school.short")}<a href="#school-access">{t("design.school.shortAction")}<ArrowDown size={15} aria-hidden="true" /></a></p> : null}
        <PlanCards role={role} pricing={pricing} isLoggedIn={isLoggedIn} />
        <FullComparison role={role} pricing={pricing} />
      </section>

      <div className="pricing-context-grid">
        <PublicModule tone="mint" id="school-access" labelledBy="pricing-school-title" className="pricing-school-module">
          <div className="pricing-school-photo"><Image src="/marketing/20261205/school-learning-v1.webp" alt="" width={1536} height={1024} sizes="(max-width: 760px) 100vw, 48vw" /><span aria-hidden="true"><GraduationCap size={34} /></span></div>
          <div className="pricing-school-copy"><span className="pricing-eyebrow">{t("design.school.eyebrow")}</span><h2 id="pricing-school-title">{t("design.school.title")}</h2><p>{t("design.school.body")}</p><PublicDisclosure label={t("design.school.expand")}><p>{t("design.school.expanded")}</p></PublicDisclosure><div className="pricing-school-links"><Link href={"/" + locale + "/join?method=code"}><KeyRound size={17} aria-hidden="true" />{t("design.school.code")}</Link><Link href={"/" + locale + "/skoler"}>{t("design.school.action")}<ArrowRight size={17} aria-hidden="true" /></Link></div></div>
        </PublicModule>
        <PublicModule tone="navy" className="pricing-support-module" labelledBy="pricing-support-title"><div className="pricing-support-art" aria-hidden="true"><Headphones size={66} strokeWidth={1.2} /><Layers size={42} strokeWidth={1.4} /></div><span className="pricing-eyebrow">{t("design.support.eyebrow")}</span><h2 id="pricing-support-title">{t("design.support.title")}</h2><p>{t("design.support.body")}</p><PublicDisclosure label={t("design.support.expand")}><p>{t("design.support.expanded")}</p></PublicDisclosure></PublicModule>
      </div>

      <section className="pricing-faq" aria-labelledby="pricing-faq-title"><div><span className="pricing-eyebrow">{t("design.faq.eyebrow")}</span><h2 id="pricing-faq-title">{t("design.faq.title")}</h2></div><div>{["free", "role", "payment"].map(key => <PublicDisclosure key={key} label={t("design.faq." + key + ".question")}><p>{t("design.faq." + key + ".answer")}</p></PublicDisclosure>)}</div></section>
      <footer className="pricing-legal"><p>{t("footer.note")}</p><nav aria-label={t("design.terms")}><Link href={"/" + locale + "/sales-terms"}>{t("footer.salesTerms")}</Link><Link href={"/" + locale + "/privacy"}>{t("footer.privacy")}</Link><Link href={"/" + locale + "/contact"}>{t("footer.contact")}</Link></nav></footer>
    </div>
  </main>;
}
