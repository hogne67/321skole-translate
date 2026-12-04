import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { PublicHeader } from "@/components/publicSite/PublicHeader";
import { PublicFooter } from "@/components/publicSite/PublicFooter";

export default async function PublicSiteLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("publicSite");
  return (
    <div className="public-site min-h-screen bg-white text-slate-950">
      <a href="#public-content" className="sr-only fixed left-4 top-3 z-50 rounded-xl bg-blue-700 px-4 py-3 font-bold text-white focus:not-sr-only print:hidden">{t("skipToContent")}</a>
      <PublicHeader />
      <div id="public-content" tabIndex={-1} className="outline-none">{children}</div>
      <PublicFooter />
    </div>
  );
}
