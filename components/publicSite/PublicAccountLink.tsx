"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { publicPath } from "@/lib/publicSite/navigation";
import { PublicPlatformEntry } from "./PublicPlatformEntry";
import { onAuthStateChanged } from "firebase/auth";
import { useLocale, useTranslations } from "next-intl";
import { auth } from "@/lib/firebase";

export function PublicAccountLink() {
  const locale = useLocale();
  const t = useTranslations("publicSite");
  const [{ signedIn, ready }, setAuthState] = useState({ signedIn: false, ready: false });
  const path = publicPath(usePathname(), locale);

  useEffect(() => onAuthStateChanged(auth, user => setAuthState({ signedIn: Boolean(user), ready: true })), []);

  const context = path === "/" ? "home" : path === "/for/teachers" ? "teacher" : path === "/for/parents" ? "parent" : path === "/for/students" ? "student" : null;
  if (context) {
    return <PublicPlatformEntry returning={signedIn} ready={ready} context={context} />;
  }

  return (
    <Link
      href={`/${locale}/${signedIn ? "post-login?from=home" : "login"}`}
      className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl bg-blue-600 px-3 text-sm font-bold text-white no-underline shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:px-4"
    >
      {signedIn ? <><span className="sm:hidden">{t("myPage")}</span><span className="hidden sm:inline">{t("openPlatform")}</span></> : t("login")}
    </Link>
  );
}
