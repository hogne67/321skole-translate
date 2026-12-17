"use client";

import Link from "next/link";
import { TourArtwork } from "@/components/explore/TourArtwork";
import { CourseArtwork, ImageWritingArtwork, WritingWorkshopArtwork } from "@/components/creation/CreationArtwork";
import { ArrowDown, ArrowRight, BookOpen, BookText, CalendarDays, Check, ClipboardCheck, GraduationCap, Headphones, ImageIcon, Languages, List, MessagesSquare, Mic2, PencilLine, Sparkles, SpellCheck, Triangle, Volume2, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import "./toolsLaunchpad.css";

export type ToolEntry = { id: string; href: string; title: string; description: string; badge?: "NEW" | "POPULAR" | "BETA" | "PREMIUM" };
type Props = { featured: ToolEntry[]; generators: ToolEntry[]; tools: ToolEntry[]; isGuest: boolean };

const icons: Record<string, LucideIcon> = {
  writingActivityGenerator: PencilLine, imageWritingGenerator: ImageIcon,
  learningPosterGenerator: BookOpen, assessments: ClipboardCheck, grammarPractice: SpellCheck,
  academyGenerator: GraduationCap, plannerGenerator: CalendarDays, translate: Languages,
  generator: BookText, vocab: List, audioReading: Volume2, sentenceFixer: SpellCheck,
  speakingTopic: MessagesSquare,
};

function ToolArtwork({ id }: { id: string }) {
  if (id === "assignmentGenerator") return <div className="tools-art tools-art-text" aria-hidden="true"><span className="tools-art-orbit" /><div className="tools-art-sheet"><BookOpen /><span /><span /><span /><div><Check /><i /><Check /><i /></div></div><PencilLine className="tools-art-pencil" /><span className="tools-art-level">A1 <span>→</span> C2</span></div>;
  if (id === "mathematics") return <div className="tools-art tools-art-math" aria-hidden="true"><span>2 + 3</span><span><Triangle /></span><span>¾</span><span>×</span><span>12</span></div>;
  if (id === "writingActivityGenerator") return <WritingWorkshopArtwork className="tools-art tools-art-writing" />;
  if (id === "quizGenerator") return <div className="tools-art tools-art-quiz" aria-hidden="true"><span>?</span><div><i>A</i><i>B</i><i>C</i><i>D</i></div><span className="tools-art-quiz-check"><Check /></span></div>;
  return <div className="tools-art tools-art-podcast" aria-hidden="true"><Headphones /><div>{[22, 38, 60, 82, 54, 70, 40, 25].map((height, index) => <span key={index} style={{ height }} />)}</div><Mic2 className="tools-art-mic" /></div>;
}

function ToolList({ entries, isGuest }: { entries: ToolEntry[]; isGuest: boolean }) {
  const t = useTranslations("toolsIndex");
  return <div className="tools-hub-list">{entries.map(tool => {
    const Icon = icons[tool.id] ?? BookOpen;
    return <Link key={tool.id} href={tool.href} className="tools-hub-tool">
      <span className="tools-hub-tool-icon" aria-hidden="true"><Icon strokeWidth={1.7} /></span>
      <div className="tools-hub-tool-copy"><div><h3>{tool.title}</h3>{(tool.badge === "BETA" || tool.badge === "PREMIUM") ? <span className="tools-hub-beta">{t(`badges.${tool.badge}`)}</span> : null}</div><p>{tool.description}</p><span className="tools-hub-tool-action">{t(isGuest ? "loginOpen" : "open")}<ArrowRight size={16} aria-hidden="true" /></span></div>
    </Link>;
  })}</div>;
}

const companionIcons: Record<string, LucideIcon> = {
  writingActivityGenerator: MessagesSquare,
  imageWritingGenerator: PencilLine,
  learningPosterGenerator: Volume2,
  assessments: Check,
  grammarPractice: Languages,
  academyGenerator: BookOpen,
};

function GeneratorGallery({ entries, isGuest }: { entries: ToolEntry[]; isGuest: boolean }) {
  const t = useTranslations("toolsIndex");
  const imageText = useTranslations("teacherWritingStation.studio.image");
  return (
    <div className="tools-generator-grid">
      {entries.map(tool => {
        const Icon = icons[tool.id] ?? BookOpen;
        const Companion = companionIcons[tool.id] ?? Sparkles;
        return (
          <Link key={tool.id} href={tool.href} className={"tools-generator tools-generator-" + tool.id}>
            {tool.id === "explore" ? <div className="tools-generator-art"><TourArtwork /></div> : tool.id === "imageWritingGenerator" ? <ImageWritingArtwork className="tools-generator-photo" /> : tool.id === "academyGenerator" ? <CourseArtwork className="tools-generator-photo" sizes="(max-width: 640px) 100vw, (max-width: 960px) 100vw, 360px" /> : (
            <div className="tools-generator-art" aria-hidden="true">
              <span className="tools-generator-orbit" />
              <span className="tools-generator-mark"><Icon strokeWidth={1.5} /></span>
              <span className="tools-generator-companion"><Companion strokeWidth={1.8} /></span>
              <span className="tools-generator-detail"><i /><i /><i /></span>
            </div>)}
            <div className="tools-generator-copy">
              {tool.id === "explore" && <span className="tools-hub-eyebrow">{t("premium.items.explore.eyebrow")}</span>}
              {tool.id === "imageWritingGenerator" ? <span className="tools-hub-eyebrow">{imageText("eyebrow")}</span> : null}
              <div className="tools-generator-title"><h3>{tool.id === "imageWritingGenerator" ? imageText("title") : tool.title}</h3>
                {(tool.badge === "BETA" || tool.badge === "PREMIUM") ? <span className="tools-hub-status">{t(`badges.${tool.badge}`)}</span> : null}
              </div>
              <p>{tool.id === "imageWritingGenerator" ? imageText("text") : tool.id in companionIcons ? t(`launchpad.generatorDescriptions.${tool.id}`) : tool.description}</p>
              <span className="tools-generator-action">{isGuest ? t("loginOpen") : tool.id === "explore" ? t("premium.items.explore.action") : tool.id === "imageWritingGenerator" ? imageText("action") : t("open")}<span><ArrowRight size={18} aria-hidden="true" /></span></span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export default function ToolsLaunchpad({ featured, generators, tools, isGuest }: Props) {
  const t = useTranslations("toolsIndex");
  return <main className="tools-hub">
    <header className="tools-hub-heading"><div><span className="tools-hub-kicker"><Sparkles size={14} aria-hidden="true" />{t("launchpad.eyebrow")}</span><h1>{t("title")}</h1><p>{t("launchpad.intro")}</p></div><a href="#tools-overview" className="tools-hub-jump">{t("launchpad.more")}<ArrowDown size={17} aria-hidden="true" /></a></header>
    <section aria-labelledby="tools-featured-title"><h2 id="tools-featured-title" className="tools-hub-section-title">{t("launchpad.featured")}</h2><div className="tools-hub-featured">{featured.map(tool => <Link href={tool.href} key={tool.id} className={"tools-hub-feature tools-hub-feature-" + tool.id} data-primary={tool.id !== "quizGenerator" && tool.id !== "podcastWorkshop"}>
      <ToolArtwork id={tool.id} />
      <div className="tools-hub-feature-copy"><span className="tools-hub-feature-meta"><span className="tools-hub-eyebrow">{t(`launchpad.feature.${tool.id}.eyebrow`)}</span>{tool.badge === "PREMIUM" || tool.badge === "BETA" ? <span className="tools-hub-status">{t(`badges.${tool.badge}`)}</span> : null}</span><h3>{t.has(`launchpad.feature.${tool.id}.title`) ? t(`launchpad.feature.${tool.id}.title`) : tool.title}</h3><p>{t(`launchpad.feature.${tool.id}.description`)}</p><span className="tools-hub-feature-action">{isGuest ? t("loginOpen") : t(`launchpad.feature.${tool.id}.action`)}<span><ArrowRight size={20} aria-hidden="true" /></span></span></div>
    </Link>)}</div></section>
    <section id="tools-overview" className="tools-hub-overview" aria-label={t("launchpad.generators")}><GeneratorGallery entries={generators} isGuest={isGuest} /></section>
    <section className="tools-hub-support" aria-labelledby="tools-support-title"><div className="tools-hub-section-heading"><h2 id="tools-support-title">{t("launchpad.support")}</h2><p>{t("launchpad.supportHint")}</p></div><ToolList entries={tools} isGuest={isGuest} /></section>
  </main>;
}
