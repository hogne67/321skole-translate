import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

const footerLinks = [
  ["about", "/about"],
  ["contact", "/contact"],
  ["pricing", "/pricing"],
  ["trust", "/school/trust"],
  ["privacy", "/privacy"],
  ["terms", "/terms"],
  ["salesTerms", "/sales-terms"],
] as const;

export async function PublicFooter() {
  const locale = await getLocale();
  const t = await getTranslations("publicSite");
  const brand = await getTranslations("brandLogo");
  return (
    <footer className="border-t border-slate-200 bg-slate-50 text-slate-700 print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-6 py-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link href={`/${locale}`} className="rounded text-lg font-extrabold text-slate-950 no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700">321 <span className="text-sky-600">{brand("school")}</span></Link>
          <p className="mb-0 mt-2 text-xs text-slate-500">© {new Date().getUTCFullYear()} 321school</p>
        </div>
        <nav aria-label={t("footerNavigation")} className="flex flex-wrap gap-x-5 gap-y-1">
          {footerLinks.map(([key, path]) => <Link key={key} href={`/${locale}${path}`} className="inline-flex min-h-11 items-center rounded text-sm font-semibold no-underline hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700">{t(key)}</Link>)}
        </nav>
      </div>
    </footer>
  );
}
