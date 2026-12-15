"use client";

import { useLocale } from "next-intl";
import Link from "next/link";
import GuideWorkshop from "@/components/explore/GuideWorkshop";
import { useUserProfile } from "@/lib/useUserProfile";

export default function ExplorePage() {
  const { user, profile, loading } = useUserProfile();
  const locale = useLocale();
  if (loading) return null;
  if (!user || user.isAnonymous || profile?.role !== "teacher") {
    const message = locale === "nb" ? "Åpne 321explore med en lærerkonto."
      : locale === "pt" ? "Abra o 321explore com uma conta de professor."
        : "Open 321explore with a teacher account.";
    return (
      <main className="mx-auto max-w-3xl p-6">
        <h1 className="text-2xl font-bold">321explore</h1>
        <p className="my-4">{message}</p>
        <Link href={`/${locale}/tools`}>{locale === "nb" ? "Verktøy" : locale === "pt" ? "Ferramentas" : "Tools"}</Link>
      </main>
    );
  }
  return <GuideWorkshop key={user.uid} draftOwner={user.uid} />;
}
