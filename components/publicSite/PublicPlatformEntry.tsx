"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, BookOpen, GraduationCap, Heart, KeyRound } from "lucide-react";
import { auth } from "@/lib/firebase";
import { saveGuestRole } from "@/lib/guestRole";
import { PublicDialog } from "./PublicDialog";
import styles from "./platformEntry.module.css";

/** Presentation hint only. Account roles, pupil sessions and tool access keep their existing guards. */
export function TeacherToolsLink({ children, className }: { children: ReactNode; className?: string }) {
  const locale = useLocale();
  return <a href={"/" + locale + "/tools"} className={className} onClick={event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const user = auth.currentUser;
    if (!user || user.isAnonymous) saveGuestRole("teacher");
  }}>{children}</a>;
}

export function PublicPlatformEntry({ returning, ready, context }: { returning: boolean; ready: boolean; context: "home" | "teacher" | "parent" | "student" }) {
  const locale = useLocale();
  const t = useTranslations("publicSite");
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const label = <><span className={styles.shortLabel}>{t("openPlatformShort")}</span><span className={styles.fullLabel}>{t("openPlatform")}</span></>;
  if (!ready) return <button className={styles.trigger} type="button" disabled aria-busy="true" aria-label={t("openPlatform")}>{label}</button>;
  // Keep the existing return resolver for account and anonymous pupil/guest sessions.
  if (returning || context !== "home") {
    return <Link className={styles.trigger} aria-label={t("openPlatform")} href={"/" + locale + (returning ? "/post-login?from=home" : "/" + context)}>{label}</Link>;
  }
  const choices = [
    { role: "teacher", Icon: GraduationCap },
    { role: "parent", Icon: Heart },
    { role: "student", Icon: BookOpen },
  ] as const;
  return <>
    <button ref={trigger} className={styles.trigger} type="button" aria-label={t("openPlatform")} aria-haspopup="dialog" onClick={() => setOpen(true)}>{label}</button>
    <PublicDialog open={open} onClose={() => setOpen(false)} openerRef={trigger} title={t("entry.title")} closeLabel={t("entry.close")}>
      <p className={styles.intro}>{t("entry.body")}</p>
      <div className={styles.choices}>{choices.map(({ role, Icon }) => <Link key={role} className={styles.choice + " " + styles[role]} href={"/" + locale + "/" + role} onClick={() => setOpen(false)}>
        <Icon size={29} strokeWidth={1.5} aria-hidden="true" />
        <h3>{t("entry." + role + ".title")}</h3>
        <p>{t("entry." + role + ".body")}</p>
        <ArrowRight size={19} aria-hidden="true" />
      </Link>)}</div>
      <Link className={styles.code} href={"/" + locale + "/join?method=code"} onClick={() => setOpen(false)}><KeyRound size={24} aria-hidden="true" /><span>{t("entry.code")}</span><ArrowRight size={18} aria-hidden="true" /></Link>
      <div className={styles.account}><p>{t("entry.account")}</p><Link href={"/" + locale + "/login"} onClick={() => setOpen(false)}>{t("login")}<ArrowRight size={17} aria-hidden="true" /></Link></div>
    </PublicDialog>
  </>;
}
