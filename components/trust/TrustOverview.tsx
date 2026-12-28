import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, Check, ChevronDown, Database, FileCheck2, Fingerprint, HeartHandshake, KeyRound, LockKeyhole, RefreshCw, ShieldCheck, SlidersHorizontal, Sparkles, UsersRound } from "lucide-react";
import { PublicDisclosure, PublicModule } from "@/components/publicSite/PublicModules";
import { MunicipalAssessment } from "./MunicipalAssessment";
import { schoolTrustContent } from "@/lib/trust/schoolContent";
import { trustOverviewContent } from "@/lib/trust/overviewContent";
import { schoolFacts, translated } from "@/lib/trust/schoolFacts";
import { municipalityDocuments } from "@/lib/trust/schoolReport";
import { trustNavigation } from "@/lib/trust/navigation";
import styles from "./trustOverview.module.css";

export function TrustOverview({ locale }: { locale: string }) {
  const copy = trustOverviewContent(locale);
  const evidence = schoolTrustContent(locale);
  const href = (path: string) => "/" + locale + path;
  const detailPanels = [
    { title: evidence.sovereigntyTitle, body: evidence.sovereigntyText, points: evidence.sovereigntyPoints },
    { title: evidence.cookiesTitle, body: evidence.cookiesText, points: evidence.cookiesPoints },
    { title: evidence.municipalTemplatesTitle, body: evidence.municipalTemplatesText, points: evidence.municipalTemplatesPoints },
    { title: evidence.feideTitle, body: evidence.feideText, points: evidence.feidePoints },
  ];

  return (
    <main lang={locale} className={styles.page}>
      <div className={styles.wrap}>
        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>{copy.eyebrow}</span>
            <h1>{copy.title}</h1>
            <p>{copy.lead}</p>
            <div className={styles.actions}>
              <a href="#trust-topics" className={styles.primary}>{copy.explore}<ArrowDown size={18} aria-hidden="true" /></a>
              <a href="#documents" className={styles.secondary}>{copy.documentsAction}</a>
            </div>
          </div>
          <div className={styles.heroArt}>
            <div className={styles.shieldScene} aria-hidden="true">
              <span className={styles.orbit} /><span className={styles.orbitTwo} />
              <div className={styles.shield}><ShieldCheck size={114} strokeWidth={1.1} /></div>
              <span className={styles.lockTile}><LockKeyhole size={30} strokeWidth={1.5} /></span>
              <span className={styles.peopleTile}><UsersRound size={30} strokeWidth={1.5} /></span>
              <span className={styles.sparkTile}><Sparkles size={26} strokeWidth={1.5} /></span>
            </div>
            <h2>{copy.artTitle}</h2>
            <div className={styles.artTags}>{copy.artTags.map(label => <span key={label}>{label}</span>)}</div>
          </div>
        </header>

        <div id="trust-topics" className={styles.topicGrid}>
          <PublicModule tone="mint" className={styles.photoModule} labelledBy="trust-privacy-title">
            <div className={styles.photo}>
              <Image src="/marketing/20261205/teacher-classroom-v1.webp" alt="" width={1672} height={941} sizes="(max-width: 760px) 100vw, 62vw" />
              <span aria-hidden="true"><HeartHandshake size={34} strokeWidth={1.5} /></span>
            </div>
            <div className={styles.moduleCopy}>
              <span className={styles.eyebrow}>{copy.privacy.eyebrow}</span>
              <h2 id="trust-privacy-title">{copy.privacy.title}</h2>
              <p>{copy.privacy.body}</p>
              <PublicDisclosure label={copy.privacy.expand}>
                <p>{copy.privacy.expanded}</p>
                <Link className={styles.textLink} href={href("/school/privacy")}>{copy.privacy.action}<ArrowRight size={17} aria-hidden="true" /></Link>
              </PublicDisclosure>
            </div>
          </PublicModule>
          <PublicModule tone="navy" className={styles.securityModule} labelledBy="trust-security-title">
            <div className={styles.securityArt} aria-hidden="true"><Fingerprint size={92} strokeWidth={1.15} /><span><RefreshCw size={26} /></span></div>
            <span className={styles.eyebrow}>{copy.security.eyebrow}</span>
            <h2 id="trust-security-title">{copy.security.title}</h2>
            <p>{copy.security.body}</p>
            <PublicDisclosure label={copy.security.expand}>
              <p>{translated(locale, schoolFacts.internalControl)}</p>
              <Link className={styles.textLink} href={href("/school/dpa#annex-b")}>{copy.security.action}<ArrowRight size={17} aria-hidden="true" /></Link>
            </PublicDisclosure>
          </PublicModule>
        </div>

        <div className={styles.balancedGrid}>
          <PublicModule tone="peach" className={styles.choiceModule} labelledBy="trust-choice-title">
            <div className={styles.choiceArt} aria-hidden="true"><SlidersHorizontal size={94} strokeWidth={1.2} /><span><Check size={25} /></span></div>
            <span className={styles.eyebrow}>{copy.choice.eyebrow}</span>
            <h2 id="trust-choice-title">{copy.choice.title}</h2>
            <p>{copy.choice.body}</p>
            <PublicDisclosure label={copy.choice.expand}>
              <p>{copy.choice.expanded}</p>
              <Link className={styles.textLink} href={href("/contact")}>{copy.choice.action}<ArrowRight size={17} aria-hidden="true" /></Link>
            </PublicDisclosure>
          </PublicModule>
          <PublicModule tone="violet" id="responsible-ai" className={styles.aiModule} labelledBy="responsible-ai-title">
            <div className={styles.aiArt} aria-hidden="true"><Sparkles size={70} strokeWidth={1.2} /><span><UsersRound size={36} strokeWidth={1.4} /></span></div>
            <span className={styles.eyebrow}>{copy.ai.eyebrow}</span>
            <h2 id="responsible-ai-title">{copy.ai.title}</h2>
            <p>{copy.ai.body}</p>
            <PublicDisclosure label={copy.ai.expand}>
              <p>{copy.ai.expanded}</p>
              <p>{copy.ai.regionalProfile}</p>
              <Link className={styles.textLink} href={href("/school/dpa#annex-c")}>{copy.ai.regionalProfileAction}<ArrowRight size={17} aria-hidden="true" /></Link>
              <Link className={styles.textLink} href={href("/school/ai-guidelines")}>{copy.ai.action}<ArrowRight size={17} aria-hidden="true" /></Link>
            </PublicDisclosure>
          </PublicModule>
        </div>

        <div className={styles.balancedGrid}>
          <PublicModule tone="blue" className={styles.storageModule} labelledBy="trust-storage-title">
            <Database size={52} strokeWidth={1.2} aria-hidden="true" />
            <span className={styles.eyebrow}>{copy.storage.eyebrow}</span>
            <h2 id="trust-storage-title">{copy.storage.title}</h2>
            <p>{copy.storage.body}</p>
            <PublicDisclosure label={copy.storage.expand}>
              <p>{evidence.sovereigntyText}</p>
              <p>{translated(locale, schoolFacts.transfers)}</p>
              <Link className={styles.textLink} href={href("/school/subprocessors")}>{copy.storage.action}<ArrowRight size={17} aria-hidden="true" /></Link>
            </PublicDisclosure>
          </PublicModule>
          <PublicModule tone="white" className={styles.rightsModule} labelledBy="trust-rights-title">
            <KeyRound size={52} strokeWidth={1.2} aria-hidden="true" />
            <span className={styles.eyebrow}>{copy.rights.eyebrow}</span>
            <h2 id="trust-rights-title">{copy.rights.title}</h2>
            <p>{copy.rights.body}</p>
            <Link className={styles.textLink} href={href("/school/data-rights")}>{copy.rights.action}<ArrowRight size={17} aria-hidden="true" /></Link>
          </PublicModule>
        </div>

        <section id="documents" className={styles.documents} aria-labelledby="trust-documents-title">
          <div className={styles.documentsIntro}>
            <span className={styles.eyebrow}>{copy.docs.eyebrow}</span>
            <h2 id="trust-documents-title">{copy.docs.title}</h2>
            <p>{copy.docs.body}</p>
          </div>
          <nav className={styles.documentNav} aria-label={copy.docs.menu}>
            {trustNavigation(locale).filter(item => item.href !== "/school/trust").map(item => <Link key={item.href} href={href(item.href)}>{item.label}<ArrowRight size={16} aria-hidden="true" /></Link>)}
          </nav>
          <details className={styles.documentDetails}>
            <summary><span><FileCheck2 size={23} aria-hidden="true" />{copy.docs.expand}</span><ChevronDown size={21} aria-hidden="true" /></summary>
            <div className={styles.documentGrid}>
              {municipalityDocuments(locale).map(document => <article key={document.id}>
                <h3>{document.title}</h3>
                <p>{document.summary}</p>
                <div>{document.links.map(link => <Link className={styles.textLink} href={href(link.href)} key={link.href}>{link.label}<ArrowRight size={16} aria-hidden="true" /></Link>)}</div>
              </article>)}
            </div>
          </details>
          <div className={styles.assessment}><MunicipalAssessment locale={locale} collapsible /></div>
          <details className={styles.documentDetails}>
            <summary><span>{copy.docs.detail}</span><ChevronDown size={21} aria-hidden="true" /></summary>
            <div className={styles.evidencePanels}>{detailPanels.map(panel => <article key={panel.title}>
              <h3>{panel.title}</h3><p>{panel.body}</p>
              <ul>{panel.points.map(point => <li key={point}>{point}</li>)}</ul>
            </article>)}</div>
          </details>
          <details className={styles.documentDetails}>
            <summary><span>{copy.docs.about}</span><ChevronDown size={21} aria-hidden="true" /></summary>
            <div className={styles.evidencePanels}>
              <article><h3>{evidence.promisesTitle}</h3><ul>{evidence.promises.map(point => <li key={point}>{point}</li>)}</ul></article>
              <article><h3>{evidence.audienceTitle}</h3>{evidence.audience.map((item, index) => <div key={item.title}><h4>{item.title}</h4><p>{item.text}</p><Link className={styles.textLink} href={href(["/school/feide", "/school/privacy#purpose-users", "/school/privacy"][index])}>{copy.documentsAction}<ArrowRight size={16} aria-hidden="true" /></Link></div>)}</article>
            </div>
          </details>
          <p className={styles.documentStatus}><strong>{copy.docs.status}:</strong> {evidence.updated}</p>
        </section>

        <PublicModule tone="navy" className={styles.contact} labelledBy="trust-contact-title">
          <div><h2 id="trust-contact-title">{copy.contact.title}</h2><p>{copy.contact.body}</p></div>
          <Link className={styles.lightButton} href={href("/contact")}>{copy.contact.action}<ArrowRight size={18} aria-hidden="true" /></Link>
        </PublicModule>
      </div>
    </main>
  );
}
