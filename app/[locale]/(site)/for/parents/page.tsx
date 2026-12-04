import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, BookOpen, Calculator, Check, FileText, Headphones, Heart, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { ModuleGrid, PublicDisclosure, PublicModule } from "@/components/publicSite/PublicModules";
import { FamilyExample, GoalExample, InterestExample } from "@/components/publicSite/parents/ParentDemos";
import styles from "@/components/publicSite/parents/parents.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("parentsLanding");
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function ParentsLandingPage() {
  const locale = await getLocale();
  const t = await getTranslations("parentsLanding");
  const startHref = `/${locale}/login?mode=signup&next=${encodeURIComponent(`/${locale}/parent`)}`;

  return (
    <main className={styles.page} lang={locale}>
      <div className={styles.container}>
        <PublicModule tone="blue" className={styles.hero} labelledBy="parents-title">
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}><Heart size={15} aria-hidden="true" />{t("hero.eyebrow")}</span>
            <h1 id="parents-title">{t("hero.titleStart")}<br />{t("hero.titleEnd")}</h1>
            <p className={styles.heroLead}>{t("hero.description")}</p>
            <div className={styles.actions}>
              <Link href={startHref} className={`${styles.button} ${styles.primary}`}>{t("hero.start")}<ArrowRight size={16} aria-hidden="true" /></Link>
              <a href="#lag-selv" className={`${styles.button} ${styles.secondary}`}>{t("hero.demo")}</a>
            </div>
            <div className={styles.heroNote}><span><Check size={13} aria-hidden="true" />{t("hero.interests")}</span><span><Check size={13} aria-hidden="true" />{t("hero.level")}</span><span><Check size={13} aria-hidden="true" />{t("hero.format")}</span></div>
          </div>
          <div className={styles.heroPhoto}><Image src="/landing/parents_study.jpg" alt={t("hero.imageAlt")} fill priority sizes="(max-width: 700px) 95vw, 48vw" /></div>
        </PublicModule>

        <ModuleGrid columns={3}>
          <PublicModule tone="violet" span={2} id="lag-selv" labelledBy="create-title"><InterestExample startHref={startHref} /></PublicModule>
          <PublicModule tone="mint" labelledBy="library-title">
            <span className={styles.icon}><BookOpen size={23} aria-hidden="true" /></span>
            <h2 id="library-title" className={styles.title}>{t("library.title")}</h2>
            <p className={styles.copy}>{t("library.lead")}</p>
            <div className={styles.libraryStack} aria-hidden="true"><div className={styles.libraryItem}><FileText size={20} />{t("library.reading")}</div><div className={styles.libraryItem}><Calculator size={20} />{t("library.math")}</div><div className={styles.libraryItem}><Sparkles size={20} />{t("library.words")}</div></div>
            <Link href={`/${locale}/321lessons`} className={styles.textLink}>{t("library.action")}<ArrowRight size={17} aria-hidden="true" /></Link>
          </PublicModule>
        </ModuleGrid>

        <ModuleGrid columns={2}>
          <PublicModule tone="peach" labelledBy="goals-title"><GoalExample /></PublicModule>
          <PublicModule tone="blue" labelledBy="family-title"><FamilyExample startHref={startHref} /></PublicModule>
        </ModuleGrid>

        <ModuleGrid columns={3}>
          <PublicModule tone="peach" labelledBy="greetings-title">
            <span className={styles.icon}><MessageCircle size={23} aria-hidden="true" /></span>
            <h2 id="greetings-title" className={styles.smallTitle}>{t("greetings.title")}</h2>
            <p className={styles.copy}>{t("greetings.copy")}</p>
            <blockquote className={styles.quote}>«{t("greetings.quote")}»</blockquote>
          </PublicModule>
          <PublicModule tone="mint" labelledBy="audio-title">
            <span className={styles.icon}><Headphones size={23} aria-hidden="true" /></span>
            <h2 id="audio-title" className={styles.smallTitle}>{t("audio.title")}</h2>
            <p className={styles.copy}>{t("audio.copy")}</p>
            <div className={styles.audioArt} aria-hidden="true"><Headphones size={24} /><div className={styles.audioBars}>{[12,22,32,18,27,14].map((height, index) => <span key={index} style={{ height }} />)}</div><small>{t("audio.visual")}</small></div>
            <PublicDisclosure label={t("audio.detailsTitle")}><p>{t("audio.details")}</p></PublicDisclosure>
          </PublicModule>
          <PublicModule tone="white" labelledBy="trust-title">
            <span className={styles.icon}><ShieldCheck size={23} aria-hidden="true" /></span>
            <h2 id="trust-title" className={styles.smallTitle}>{t("trust.title")}</h2>
            <p className={styles.copy}>{t("trust.copy")}</p>
            <div className={styles.actions}><Link href={`/${locale}/school/trust`} className={styles.textLink}>{t("trust.action")}<ArrowRight size={17} aria-hidden="true" /></Link></div>
          </PublicModule>
        </ModuleGrid>

        <PublicModule tone="navy" className={styles.bottom} labelledBy="closing-title">
          <div><h2 id="closing-title">{t("closing.title")}</h2><p>{t("closing.copy")}</p></div>
          <div className={styles.actions}><Link href={startHref} className={`${styles.button} ${styles.light}`}>{t("closing.start")}<ArrowRight size={17} aria-hidden="true" /></Link><Link href={`/${locale}/pricing`} className={styles.textLink}>{t("closing.pricing")}</Link></div>
        </PublicModule>
      </div>
    </main>
  );
}
