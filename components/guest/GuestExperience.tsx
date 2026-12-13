"use client";

import { useContext, type ReactNode } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, BookOpen, FolderOpen, House, Layers, Mic2, Sparkles, Users } from "lucide-react";
import { SpacePupilContext } from "@/components/SpacePupilMenu";
import { StudentGuestEntry } from "@/components/StudentGuestEntry";
import { useUserProfile } from "@/lib/useUserProfile";
import { getGuestPresentationRole } from "@/lib/guestPresentation";
import type { GuestRole } from "@/lib/guestRole";
import "./guestExperience.css";

type ExplorerRole = "teacher" | "parent";

function GuestNotice({ role }: { role: GuestRole }) {
  const t = useTranslations("guestExperience");
  const locale = useLocale();
  return <aside className="guest-notice" aria-label={t("notice")}>
    <p><Sparkles size={16} aria-hidden="true" />{t("viewing." + role)}</p>
    <nav aria-label={t("switchView")}>
      {(["teacher", "parent", "student"] as const).map(choice => <Link key={choice} href={"/" + locale + "/" + choice} aria-current={choice === role ? "true" : undefined}>{t("roles." + choice)}</Link>)}
    </nav>
  </aside>;
}

export function GuestStudentStart() {
  const t = useTranslations("guestExperience");
  return <main className="guest-explorer">
    <header className="guest-explorer-intro"><span className="guest-eyebrow">{t("student.eyebrow")}</span><h1>{t("student.title")}</h1><p>{t("student.body")}</p></header>
    <StudentGuestEntry hideHeading />
  </main>;
}

function GuestDashboard({ role }: { role: ExplorerRole }) {
  const t = useTranslations("guestExperience");
  const locale = useLocale();
  const prefix = "/" + locale;
  const cards = role === "teacher" ? [
    { key: "tools", href: "/tools", icon: BookOpen, tone: "navy" },
    { key: "spaces", href: "/teacher/spaces", icon: Users, tone: "mint" },
    { key: "studio", href: "/teacher/writing", icon: Mic2, tone: "lilac" },
    { key: "live", href: "/teacher/board", icon: Sparkles, tone: "sand" },
  ] : [
    { key: "tools", href: "/tools", icon: Sparkles, tone: "navy" },
    { key: "spaces", href: "/parent/spaces", icon: House, tone: "mint" },
    { key: "content", href: "/content", icon: FolderOpen, tone: "lilac" },
    { key: "library", href: "/321lessons", icon: BookOpen, tone: "sand" },
  ];
  return <main className="guest-explorer">
    <header className="guest-explorer-intro"><span className="guest-eyebrow">{t(role + ".eyebrow")}</span><h1>{t(role + ".title")}</h1><p>{t(role + ".body")}</p></header>
    <div className="guest-explorer-grid">{cards.map(({ key, href, icon: Icon, tone }) => <Link key={key} className={"guest-module guest-module-" + tone} href={prefix + href}>
      <Icon size={38} strokeWidth={1.5} aria-hidden="true" /><h2>{t(role + ".cards." + key + ".title")}</h2><p>{t(role + ".cards." + key + ".body")}</p><span className="guest-module-action">{t(role + ".cards." + key + ".action")}<ArrowRight size={20} aria-hidden="true" /></span>
    </Link>)}</div>
    <GuestAccountPrompt nextHref={prefix + "/" + role} />
  </main>;
}

function GuestAccountPrompt({ nextHref }: { nextHref: string }) {
  const t = useTranslations("guestExperience");
  const locale = useLocale();
  return <section className="guest-account"><div><h2>{t("account.title")}</h2><p>{t("account.body")}</p></div><Link className="guest-button" href={"/" + locale + "/login?next=" + encodeURIComponent(nextHref)}>{t("account.action")}<ArrowRight size={18} aria-hidden="true" /></Link></section>;
}

function GuestContent({ role }: { role: ExplorerRole }) {
  const t = useTranslations("guestExperience");
  const locale = useLocale();
  const items = [{ key: "find", icon: BookOpen }, { key: "adapt", icon: Sparkles }, { key: "use", icon: Layers }];
  return <main className="guest-explorer">
    <header className="guest-explorer-intro"><span className="guest-eyebrow">{t("content.eyebrow")}</span><h1>{t("content.title")}</h1><p>{t("content." + role)}</p></header>
    <section className="guest-content-story" aria-label={t("content.stepsLabel")}><FolderOpen className="guest-content-symbol" size={70} strokeWidth={1.2} aria-hidden="true" /><ol>{items.map(({ key, icon: Icon }) => <li key={key}><Icon size={23} aria-hidden="true" /><div><h2>{t("content.steps." + key + ".title")}</h2><p>{t("content.steps." + key + "." + (key === "use" ? role : "body"))}</p></div></li>)}</ol></section>
    <div className="guest-content-links"><Link className="guest-button" href={"/" + locale + "/tools"}>{t("content.tools")}<ArrowRight size={18} aria-hidden="true" /></Link><Link className="guest-button guest-button-light" href={"/" + locale + "/321lessons"}>{t("content.library")}</Link></div>
    <GuestAccountPrompt nextHref={"/" + locale + "/content"} />
  </main>;
}

/** Replaces only presentation; real pupil sessions and account users keep existing pages. */
export default function GuestExperience({ children, role, pathname }: { children: ReactNode; role: GuestRole; pathname: string }) {
  const { user, loading } = useUserProfile();
  const pupil = useContext(SpacePupilContext);
  const viewRole = getGuestPresentationRole({ isAnonymous: !!user?.isAnonymous, uid: user?.uid ?? null, guestRole: role, pupil });
  if (loading) return null;
  if (!viewRole) return children;
  const path = pathname.replace(/^\/(en|nb|no|pt)(?=\/|$)/, "").replace(/\/+$/, "");
  const dashboard = path === "/" + viewRole;
  const sharedPage = path === "/content";
  let page = children;
  if (dashboard || sharedPage) {
    page = viewRole === "student" ? <GuestStudentStart /> : sharedPage ? <GuestContent role={viewRole} /> : <GuestDashboard role={viewRole} />;
  }
  // Keep lesson reading and student room participation free of explorer navigation.
  const showNotice = dashboard || sharedPage || path === "/tools" || /^\/(teacher|parent)\/(spaces|writing|board)$/.test(path);
  return <>{showNotice ? <GuestNotice role={viewRole} /> : null}{page}</>;
}
