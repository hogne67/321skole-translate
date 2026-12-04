"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { useLocale, useTranslations } from "next-intl";
import { auth } from "@/lib/firebase";

export function PublicAccountLink() {
  const locale = useLocale();
  const t = useTranslations("publicSite");
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => onAuthStateChanged(auth, user => setSignedIn(Boolean(user && !user.isAnonymous))), []);

  return (
    <Link
      href={`/${locale}/${signedIn ? "post-login?from=home" : "login"}`}
      className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl bg-blue-600 px-3 text-sm font-bold text-white no-underline shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:px-4"
    >
      {signedIn ? <><span className="sm:hidden">{t("myPage")}</span><span className="hidden sm:inline">{t("openPlatform")}</span></> : t("login")}
    </Link>
  );
}
