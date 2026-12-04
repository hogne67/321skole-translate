import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, Compass, Headphones, KeyRound, Leaf, ShieldCheck, Sparkles } from "lucide-react";
import { ModuleGrid, PublicDisclosure, PublicModule } from "@/components/publicSite/PublicModules";
import { LearningSession, PracticeExample } from "@/components/publicSite/students/StudentDemos";
import { studentEntryLinks } from "@/lib/publicSite/studentEntryLinks";
import styles from "@/components/publicSite/students/students.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("studentsLanding");
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function StudentsLandingPage() {
  const locale = await getLocale();
  const t = await getTranslations("studentsLanding");
  const links = studentEntryLinks(locale);
  const topics = t.raw("interests.topics") as string[];
  return (
    <main className={styles.page} lang={locale}>
      <div className={styles.container}>
        <PublicModule tone="blue" className={styles.hero} labelledBy="students-title">
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}><Compass size={15} aria-hidden="true" />{t("hero.eyebrow")}</span>
            <h1 id="students-title">{t("hero.titleStart")}<br />{t("hero.titleEnd")}</h1>
            <p className={styles.lead}>{t("hero.copy")}</p>
            <div className={styles.actions}><a href="#start" className={`${styles.button} ${styles.primary}`}>{t("hero.start")}<ArrowRight size={16} aria-hidden="true" /></a><a href="#prove" className={`${styles.button} ${styles.secondary}`}>{t("hero.demo")}</a></div>
          </div>
          <div className={styles.heroPhoto}><Image src="/landing/studentstudy.jpg" alt={t("hero.imageAlt")} fill priority sizes="(max-width: 700px) 95vw, 48vw" /></div>
        </PublicModule>

        <div id="start" className={styles.entryGrid}>
          <ModuleGrid columns={2}>
            <PublicModule tone="blue" labelledBy="classroom-title">
              <span className={styles.icon}><KeyRound size={23} aria-hidden="true" /></span>
              <h2 id="classroom-title" className={styles.title}>{t("classroom.title")}</h2><p className={styles.copy}>{t("classroom.copy")}</p>
              <div className={styles.actions}><Link href={links.code} className={`${styles.button} ${styles.primary}`}>{t("classroom.code")}<ArrowRight size={16} aria-hidden="true" /></Link><Link href={links.account} className={styles.textLink}>{t("classroom.account")}</Link></div>
              <p className={styles.note}>{t("classroom.note")}</p>
              <PublicDisclosure label={t("classroom.detailsTitle")}><p>{t("classroom.details")}</p></PublicDisclosure>
            </PublicModule>
            <PublicModule tone="mint" labelledBy="self-study-title">
              <span className={styles.icon}><Sparkles size={23} aria-hidden="true" /></span>
              <h2 id="self-study-title" className={styles.title}>{t("selfStudy.title")}</h2><p className={styles.copy}>{t("selfStudy.copy")}</p>
              <div className={styles.actions}><Link href={links.selfStudy} className={`${styles.button} ${styles.primary}`}>{t("selfStudy.action")}<ArrowRight size={16} aria-hidden="true" /></Link></div>
              <p className={styles.note}>{t("selfStudy.note")}</p>
              <PublicDisclosure label={t("selfStudy.detailsTitle")}><p>{t("selfStudy.details")}</p></PublicDisclosure>
            </PublicModule>
          </ModuleGrid>
        </div>

        <ModuleGrid columns={3}>
          <PublicModule tone="violet" span={2} id="prove" labelledBy="practice-title"><PracticeExample /></PublicModule>
          <PublicModule tone="mint" labelledBy="interests-title">
            <span className={styles.icon}><Leaf size={23} aria-hidden="true" /></span>
            <h2 id="interests-title" className={styles.title}>{t("interests.title")}</h2><p className={styles.copy}>{t("interests.copy")}</p>
            <div className={styles.interests}>{topics.map(topic => <span key={topic}>{topic}</span>)}</div>
            <Link href={`/${locale}/321lessons`} className={styles.textLink}>{t("interests.action")}<ArrowRight size={17} aria-hidden="true" /></Link>
          </PublicModule>
        </ModuleGrid>

        <ModuleGrid columns={3}>
          <PublicModule tone="blue" labelledBy="session-title"><LearningSession accountHref={links.account} /></PublicModule>
          <PublicModule tone="mint" labelledBy="support-title">
            <span className={styles.icon}><Headphones size={23} aria-hidden="true" /></span>
            <h2 id="support-title" className={styles.smallTitle}>{t("support.title")}</h2><p className={styles.copy}>{t("support.copy")}</p>
            <div className={styles.audioArt} aria-hidden="true"><Headphones size={25} /><div className={styles.bars}>{[16,26,35,21,30,13].map((height, index) => <span key={index} style={{ height }} />)}</div></div>
            <PublicDisclosure label={t("support.detailsTitle")}><p>{t("support.details")}</p></PublicDisclosure>
          </PublicModule>
          <PublicModule tone="white" labelledBy="student-trust-title">
            <span className={styles.icon}><ShieldCheck size={23} aria-hidden="true" /></span>
            <h2 id="student-trust-title" className={styles.smallTitle}>{t("trust.title")}</h2><p className={styles.copy}>{t("trust.copy")}</p>
            <div className={styles.actions}><Link href={`/${locale}/school/trust`} className={styles.textLink}>{t("trust.action")}<ArrowRight size={17} aria-hidden="true" /></Link><Link href={`/${locale}/for/parents`} className={styles.textLink}>{t("trust.parents")}</Link></div>
          </PublicModule>
        </ModuleGrid>

        <PublicModule tone="navy" className={styles.bottom} labelledBy="student-closing-title"><div><h2 id="student-closing-title">{t("closing.title")}</h2><p>{t("closing.copy")}</p></div><div className={styles.actions}><a href="#start" className={`${styles.button} ${styles.light}`}>{t("closing.classroom")}</a><Link href={links.selfStudy} className={`${styles.button} ${styles.primary}`}>{t("closing.selfStudy")}<ArrowRight size={16} aria-hidden="true" /></Link></div></PublicModule>
      </div>
    </main>
  );
}
