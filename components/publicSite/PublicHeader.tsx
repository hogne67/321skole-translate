"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Menu, X } from "lucide-react";
import { isPublicNavigationCurrent, publicLocales, publicNavigation, publicPath } from "@/lib/publicSite/navigation";
import { PublicAccountLink } from "./PublicAccountLink";

function LanguageSelect({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const locale = useLocale();
  const t = useTranslations("publicSite");
  const pathname = usePathname();
  const router = useRouter();

  return (
    <label className={mobile ? "flex items-center justify-between gap-4 text-sm font-semibold text-slate-700" : "hidden sm:block"}>
      <span className={mobile ? undefined : "sr-only"}>{t("language")}</span>
      <select
        value={locale}
        onChange={event => {
          const nextLocale = event.target.value;
          const path = publicPath(pathname, locale);
          onNavigate?.();
          router.push(`/${nextLocale}${path === "/" ? "" : path}${window.location.search}${window.location.hash}`);
        }}
        className="min-h-11 cursor-pointer rounded-xl border border-slate-200 bg-white px-2 text-sm font-semibold text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700"
      >
        {publicLocales.map(item => <option key={item.code} value={item.code} lang={item.code}>{item.label}</option>)}
      </select>
    </label>
  );
}

export function PublicHeader() {
  const locale = useLocale();
  const t = useTranslations("publicSite");
  const brand = useTranslations("brandLogo");
  const pathname = usePathname();
  const path = publicPath(pathname, locale);
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const menuOpen = openForPath === pathname;
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeMenu = () => setOpenForPath(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) setOpenForPath(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [menuOpen]);

  function navigationLinks(mobile: boolean) {
    return publicNavigation.map(item => {
      const current = isPublicNavigationCurrent(item.key, path);
      return (
        <Link
          key={item.key}
          href={`/${locale}${item.path}`}
          aria-current={current ? "page" : undefined}
          onClick={closeMenu}
          className={`inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold no-underline transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700 ${mobile ? "" : "whitespace-nowrap"} ${current ? "bg-blue-50 text-blue-800" : "text-slate-700 hover:bg-slate-50 hover:text-blue-700"}`}
        >
          {t(item.key)}
        </Link>
      );
    });
  }

  return (
    <header
      ref={headerRef}
      className="public-site-header sticky top-0 z-40 border-b border-slate-200 bg-white/95 text-slate-950 backdrop-blur print:hidden"
      onKeyDown={event => {
        if (event.key === "Escape" && menuOpen) {
          closeMenu();
          menuButtonRef.current?.focus();
        }
      }}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-6">
        <Link href={`/${locale}`} aria-label={t("home")} onClick={closeMenu} className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700">
          <Image src="/logo321ny.png" alt="" width={36} height={36} priority className="h-7 w-7 object-contain sm:h-9 sm:w-9" />
          <span className="whitespace-nowrap text-base font-extrabold tracking-tight sm:text-xl"><span className="text-slate-950">321</span><span className="ml-1 text-sky-600">{brand("school")}</span></span>
        </Link>

        <nav aria-label={t("navigation")} className="hidden items-center gap-0.5 xl:flex">{navigationLinks(false)}</nav>

        <div className="flex shrink-0 items-center gap-2">
          <LanguageSelect />
          <PublicAccountLink />
          <button
            ref={menuButtonRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="public-mobile-navigation"
            aria-label={t(menuOpen ? "closeMenu" : "openMenu")}
            onClick={() => setOpenForPath(menuOpen ? null : pathname)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700 xl:hidden"
          >
            {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div id="public-mobile-navigation" className="max-h-[calc(100dvh-5rem)] overflow-y-auto border-t border-slate-100 px-4 pb-5 pt-2 xl:hidden">
          <nav aria-label={t("mobileNavigation")} className="mx-auto grid max-w-7xl gap-1">{navigationLinks(true)}</nav>
          <div className="mx-auto mt-3 max-w-7xl border-t border-slate-100 pt-4 sm:hidden"><LanguageSelect mobile onNavigate={closeMenu} /></div>
        </div>
      ) : null}
    </header>
  );
}
