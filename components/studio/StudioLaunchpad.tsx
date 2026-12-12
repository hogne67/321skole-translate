"use client";

import { ImageWritingArtwork, WritingWorkshopArtwork } from "@/components/creation/CreationArtwork";
import Link from "next/link";
import { ArrowRight, FileText, FolderOpen, Headphones, Mic2, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import "./studioLaunchpad.css";

type StudioLinks = { writing: string; image: string; podcast: string; content: string };

export default function StudioLaunchpad({ links, isGuest }: { links: StudioLinks; isGuest: boolean }) {
  const t = useTranslations("teacherWritingStation.studio");
  const writingText = useTranslations("toolsIndex.launchpad.feature.writingActivityGenerator");
  return (
    <>
      <section className="studio-modules" aria-labelledby="studio-choose">
        <div className="studio-section-label">
          <h2 id="studio-choose">{t("choose")}</h2>
          <span>{t("chooseHint")}</span>
        </div>
        <div className="studio-module-grid">
          <Link href={links.writing} className="studio-module studio-module-writing">
            <WritingWorkshopArtwork className="studio-art studio-art-writing" />
            <div className="studio-module-copy">
              <span className="studio-eyebrow">{writingText("eyebrow")}</span>
              <h3>{writingText("title")}</h3>
              <p>{writingText("description")}</p>
              <span className="studio-action">{isGuest ? t("loginCreate") : writingText("action")}<ArrowRight aria-hidden="true" /></span>
            </div>
          </Link>
          <Link href={links.image} className="studio-module studio-module-image">
            <ImageWritingArtwork className="studio-art studio-art-image" sizes="(min-width: 1024px) 360px, (min-width: 641px) 40vw, 100vw" />
            <div className="studio-module-copy">
              <span className="studio-eyebrow">{t("image.eyebrow")}</span>
              <h3>{t("image.title")}</h3>
              <p>{t("image.text")}</p>
              <span className="studio-action">{isGuest ? t("loginCreate") : t("image.action")}<ArrowRight aria-hidden="true" /></span>
            </div>
          </Link>
          <Link href={links.podcast} className="studio-module studio-module-podcast">
            <div className="studio-art studio-art-podcast" aria-hidden="true">
              <Headphones className="studio-headphones" strokeWidth={1.5} />
              <div className="studio-wave">{[24, 43, 70, 94, 60, 83, 47, 27].map((height, index) => <span key={index} style={{ height }} />)}</div>
              <span className="studio-mic"><Mic2 size={24} /></span>
            </div>
            <div className="studio-module-copy">
              <span className="studio-eyebrow">{t("podcast.eyebrow")}</span>
              <h3>{t("podcast.title")}</h3>
              <p>{t("podcast.text")}</p>
              <span className="studio-action">{isGuest ? t("loginCreate") : t("podcast.action")}<ArrowRight aria-hidden="true" /></span>
            </div>
          </Link>
        </div>
      </section>
      <section className="studio-flow" aria-labelledby="studio-flow-title">
        <div><h2 id="studio-flow-title">{t("flow.title")}</h2><p>{t("flow.text")}</p></div>
        <ol>
          <li><FileText aria-hidden="true" /><span>{t("flow.create")}</span></li>
          <li><FolderOpen aria-hidden="true" /><span>{t("flow.save")}</span></li>
          <li><Send aria-hidden="true" /><span>{t("flow.share")}</span></li>
        </ol>
        {!isGuest ? <Link href={links.content}>{t("flow.open")}<ArrowRight size={16} aria-hidden="true" /></Link> : null}
      </section>
    </>
  );
}
