import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Calculator, Headphones, MessageCircleCheck, TrendingUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { PublicModule } from "@/components/publicSite/PublicModules";
import { studentEntryLinks } from "@/lib/publicSite/studentEntryLinks";
import styles from "./studentShowcase.module.css";

type Copy = typeof import("@/messages/nb/studentsLanding.json").studentsLanding.showcase;

function More({ label, children }: { label: string; children: ReactNode }) {
  return <details className={styles.more}><summary>{label}<span aria-hidden="true" className={styles.toggle} /></summary><div className={styles.expanded}>{children}</div></details>;
}

export function StudentShowcase({ locale, copy: c }: { locale: string; copy: Copy }) {
  const pupilCode = useTranslations("join.privateTeacher");
  const plans = `/${locale}/pricing?role=student`;
  const entry = studentEntryLinks(locale);
  const codeEntryLabel = process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED === "true" ? pupilCode("title") : c.codeEntry;
  return (
    <main className={styles.page} lang={locale}>
      <div className={styles.container}>
        <section className={styles.hero} aria-labelledby="students-title">
          <div><div className={styles.label}>{c.heroLabel}</div><h1 id="students-title"><span>{c.heroTitle}</span><span className={styles.accent}>{c.heroAccent}</span></h1><p>{c.heroBody}</p></div>
          <Image className={styles.heroImage} src="/landing/students/student-mastery-v1.png" alt={c.adultAlt} width={1536} height={1024} priority sizes="(max-width: 800px) 95vw, (max-width: 1248px) 48vw, 570px" />
        </section>

        <section className={styles.grid} id="student-modules" aria-label={c.modules}>
          <PublicModule className={styles.card} labelledBy="student-levels-title"><div className={styles.levels} aria-hidden="true">{["A1 start","A1","A2","B1","B2","C1","C2"].map((level,i)=><span key={level} style={{height:20+i*12}}><small>{level}</small></span>)}</div><h2 id="student-levels-title">{c.levelsTitle}</h2><p>{c.levelsBody}</p><Link href={`/${locale}/student`} className={`${styles.button} ${styles.primary} ${styles.explore}`}>{c.exploreStudent}</Link><More label={c.levelsMore}><p>{c.levelsDetail}</p></More></PublicModule>
          <PublicModule tone="violet" className={styles.card} labelledBy="student-reading-title"><div className={styles.symbol}><Headphones aria-hidden="true" /></div><h2 id="student-reading-title">{c.readingTitle}</h2><p>{c.readingBody}</p><More label={c.readingMore}><p>{c.readingDetail}</p></More></PublicModule>
          <PublicModule tone="mint" className={styles.card} labelledBy="student-feedback-title"><div className={styles.symbol}><MessageCircleCheck aria-hidden="true" /></div><h2 id="student-feedback-title">{c.feedbackTitle}</h2><p>{c.feedbackBody}</p><More label={c.feedbackMore}><p>{c.feedbackDetail}</p></More></PublicModule>

          <PublicModule span={2} className={`${styles.card} ${styles.story}`} labelledBy="student-adults-title"><Image className={styles.storyImage} src="/landing/students/adult-hijab-study-v1.png" alt={c.adultModuleAlt} width={1536} height={1024} sizes="(max-width: 800px) 95vw, (max-width: 1248px) 64vw, 770px" /><div className={styles.storyCopy}><h2 id="student-adults-title">{c.adultModuleTitle}</h2><p>{c.adultModuleBody}</p><More label={c.adultModuleMore}><p>{c.adultModuleDetail}</p></More></div></PublicModule>
          <PublicModule className={`${styles.card} ${styles.result}`} labelledBy="student-results-title"><div className={styles.symbol}><TrendingUp aria-hidden="true" /></div><h2 id="student-results-title">{c.resultsTitle}</h2><p>{c.resultsBody}</p><More label={c.resultsMore}><p>{c.resultsDetail}</p></More></PublicModule>

          <PublicModule span={2} className={`${styles.card} ${styles.story}`} labelledBy="student-classroom-title" id="start"><Image className={styles.storyImage} src="/landing/students/classroom-original.png" alt={c.classAlt} width={1024} height={1024} sizes="(max-width: 800px) 95vw, (max-width: 1248px) 64vw, 770px" /><div className={styles.storyCopy}><h2 id="student-classroom-title">{c.classTitle}</h2><p>{c.classBody}</p><div className={styles.entryActions}><Link className={`${styles.button} ${styles.codeEntry}`} href={entry.code}>{codeEntryLabel}</Link></div><More label={c.classMore}><p>{c.classDetail}</p><div className={styles.entryActions}><Link className={styles.button} href={entry.account}>{c.accountEntry}</Link></div></More></div></PublicModule>
          <PublicModule className={`${styles.card} ${styles.mathematics}`} labelledBy="student-math-title"><div className={styles.symbol}><Calculator aria-hidden="true" /></div><div className={styles.mathSamples} aria-hidden="true"><span>¾ + ¼</span><span>2x + 8</span></div><h2 id="student-math-title">{c.mathTitle}</h2><p>{c.mathBody}</p><More label={c.mathMore}><p>{c.mathDetail}</p></More></PublicModule>
        </section>

        <PublicModule tone="navy" className={styles.closer} labelledBy="student-closing-title"><div><h2 id="student-closing-title">{c.closingTitle}</h2><p>{c.closingBody}</p></div><Link className={`${styles.button} ${styles.primary}`} href={plans}>{c.seePlans}</Link></PublicModule>
        <div className={styles.extras}><More label={c.extrasTitle}><p>{c.extrasBody}</p><a href="/landing/students/authentic-geometry-sheet.png" target="_blank" rel="noopener noreferrer">{c.paperLink}</a></More></div>
      </div>
    </main>
  );
}
