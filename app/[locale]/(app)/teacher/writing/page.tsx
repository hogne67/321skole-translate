"use client";

import { Clapperboard } from "lucide-react";
import StudioLaunchpad from "@/components/studio/StudioLaunchpad";
import AuthGate from "@/components/AuthGate";
import { useUserProfile } from "@/lib/useUserProfile";
import { useLocale, useTranslations } from "next-intl";

function withLocale(locale: string, href: string): string {
  if (/^https?:\/\//i.test(href)) return href;
  if (!href.startsWith("/")) return href;

  const seg = href.split("/")[1];
  if (seg === "en" || seg === "nb" || seg === "no" || seg === "pt") return href;

  if (href === "/") return `/${locale}`;
  return `/${locale}${href}`;
}

export default function TeacherWritingPage() {
  return (
    <AuthGate allowAnonymous>
      <TeacherWritingInner />
    </AuthGate>
  );
}

function TeacherWritingInner() {
  const t = useTranslations("teacherWritingStation");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const { user, profile, loading } = useUserProfile();

  const isGuestPreview = Boolean(user?.isAnonymous);
  const canUse = !isGuestPreview && (profile?.role === "teacher" || profile?.role === "admin");
  const loginHref = withLocale(locale, `/login?next=${encodeURIComponent(`/${locale}/teacher/writing`)}`);


  if (loading) {
    return <div className="w-full py-4 text-sm text-slate-600">{tCommon("loading")}</div>;
  }

  if (!canUse && !isGuestPreview) {
    return (
      <div className="mx-auto w-full max-w-3xl rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
        {t("fallback.unknownError")}
      </div>
    );
  }

  return (
    <div className="studio-hub mx-auto w-full max-w-6xl space-y-4 px-3 py-4 sm:px-4 sm:py-6">
      <header className="studio-hero">
        <div className="studio-brand"><Clapperboard size={17} aria-hidden="true" />321 studio</div>
        <h1>{t("studio.title")}</h1>
        <p>{t("studio.text")}</p>
      </header>
      {isGuestPreview ? <p className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-900">{t("studio.guest")}</p> : null}
      <StudioLaunchpad isGuest={isGuestPreview} links={{
        writing: isGuestPreview ? loginHref : withLocale(locale, "/producer/text/new"),
        image: isGuestPreview ? loginHref : withLocale(locale, "/producer/image-writing"),
        podcast: isGuestPreview ? loginHref : withLocale(locale, "/tools/podcast-workshop"),
        content: withLocale(locale, "/content"),
      }} />
    </div>
  );
}
