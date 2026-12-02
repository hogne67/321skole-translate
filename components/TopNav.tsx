// components\TopNav.tsx
"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { readGuestRole, roleFromPathname, saveGuestRole } from "@/lib/guestRole";
import { useUserProfile } from "@/lib/useUserProfile";
import { useTranslations } from "next-intl";
import NotificationBell from "@/components/NotificationBell";
import SpacePupilMenu, { SpacePupilContext } from "@/components/SpacePupilMenu";
import SignedAccountMenu from "@/components/SignedAccountMenu";

/* =========================
   Locale helpers (TopNav)
========================= */

const SUPPORTED_LOCALES = ["nb", "en", "pt"] as const;
type Locale = (typeof SUPPORTED_LOCALES)[number];

function isLocale(x: string | undefined | null): x is Locale {
  return !!x && (SUPPORTED_LOCALES as readonly string[]).includes(x);
}

function normalizeLocale(x: string | undefined | null): Locale | null {
  if (!x) return null;
  if (x === "no") return "nb";
  return isLocale(x) ? x : null;
}

function getLocaleFromPathname(pathname: string | null): Locale | null {
  if (!pathname) return null;
  const seg = pathname.split("/")[1];
  return normalizeLocale(seg);
}

/**
 * Remove any leading locale segment(s) from a pathname.
 * Handles paths like:
 *   /en/student            -> /student
 *   /en/pt/student         -> /student
 *   /pt/en/teacher/spaces  -> /teacher/spaces
 *   /space/ABC             -> /space/ABC
 */
function stripLeadingLocales(pathname: string): string {
  const parts = pathname.split("/").filter(Boolean);
  while (parts.length > 0 && normalizeLocale(parts[0])) parts.shift();
  return "/" + parts.join("/");
}

/**
 * Build a localized URL for a given href.
 * - Keeps absolute URLs untouched
 * - Keeps /space/* share links without locale
 * - Avoids double locale
 */
function withLocale(locale: Locale | null, href: string): string {
  if (/^https?:\/\//i.test(href)) return href;
  if (href.startsWith("/space/")) return href;

  const cleaned = stripLeadingLocales(href);
  if (cleaned === "/") return locale ? `/${locale}` : "/";

  return locale ? `/${locale}${cleaned}` : cleaned;
}

/**
 * Swap locale in the current pathname (keeps rest of path).
 */
function setLocaleInPathname(pathname: string, nextLocale: Locale): string {
  if (!pathname) return `/${nextLocale}`;
  if (pathname.startsWith("/space/")) return pathname;

  const parts = pathname.split("/");
  const first = normalizeLocale(parts[1]);

  if (first) {
    parts[1] = nextLocale;

    while (normalizeLocale(parts[2])) {
      parts.splice(2, 1);
    }

    return parts.join("/") || `/${nextLocale}`;
  }

  return `/${nextLocale}${pathname === "/" ? "" : pathname}`;
}

/* =========================
   Role helpers
========================= */

type AppRole = "student" | "teacher" | "parent" | "admin" | "creator";

function readStringField(obj: unknown, key: string): string | null {
  if (!obj || typeof obj !== "object") return null;
  const rec = obj as Record<string, unknown>;
  const v = rec[key];
  return typeof v === "string" ? v : null;
}

function safeRole(role: unknown): AppRole | null {
  if (role === "student") return "student";
  if (role === "teacher") return "teacher";
  if (role === "parent") return "parent";
  if (role === "admin") return "admin";
  if (role === "creator") return "creator";
  return null;
}

function defaultHomeForRole(role: AppRole | null): string {
  if (role === "teacher") return "/teacher";
  if (role === "parent") return "/parent";
  if (role === "admin") return "/admin";
  if (role === "creator") return "/creator";
  return "/student";
}

export default function TopNav({ readingNavItems, readingLibraryAvailable = true }: {
  readingNavItems?: { href: string; label: string }[];
  readingLibraryAvailable?: boolean;
}) {
  const tTop = useTranslations("topNav");
  const tLibrary = useTranslations("library");
  const tBrand = useTranslations("brandLogo");

  const router = useRouter();
  const pathname = usePathname();
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const menuOpen = pathname !== null && openMenuPath === pathname;
  const searchParams = useSearchParams();

  const locale = getLocaleFromPathname(pathname);
  const currentLocale: Locale = locale ?? "nb";

  const { user: profileUser, profile, loading } = useUserProfile();
  const [authUser, setAuthUser] = useState<User | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, setAuthUser);
  }, []);

  const isAnon = !!authUser?.isAnonymous;
  const isLoggedIn = !!authUser && !isAnon;
  const pupil = useContext(SpacePupilContext);
  const pupilAccess = isAnon && pupil?.uid === authUser?.uid ? pupil : null;
  const pupilName = pupilAccess?.status === "active" ? pupilAccess.name : null;
  const pathGuestRole = roleFromPathname(pathname);
  const guestRole = pathGuestRole ?? readGuestRole();

  useEffect(() => {
    if (isAnon && pathGuestRole) saveGuestRole(pathGuestRole);
  }, [isAnon, pathGuestRole]);

  const role = useMemo<AppRole | null>(() => {
    if (isAnon) return guestRole;
    const roleStr = readStringField(profile, "role");
    return safeRole(roleStr);
  }, [guestRole, isAnon, profile]);

  const needsOnboarding =
    isLoggedIn &&
    !loading &&
    (!role || profile?.onboardingComplete !== true);
  const showAccountMenu = isLoggedIn && !loading && profileUser?.uid === authUser?.uid &&
    (role === "teacher" || role === "student" || role === "parent");

  async function handleLogout() {
    await signOut(auth);
    router.replace(withLocale(locale, "/"));
  }

  const nextAfterLogin = useMemo(() => {
    if (pathname) return pathname;
    return withLocale(locale, defaultHomeForRole(role));
  }, [pathname, locale, role]);

  const loginNext = encodeURIComponent(nextAfterLogin);

  function switchLocale(next: Locale) {
    if (next === currentLocale) return;
    const nextPath = setLocaleInPathname(pathname || "/", next);
    const qs = searchParams?.toString();
    router.push(qs ? `${nextPath}?${qs}` : nextPath);
  }

  const onboardingHref = withLocale(locale, "/onboarding");

  return (
    <header
      className={[readingNavItems ? "readingNav" : "", pupilAccess || showAccountMenu ? "sessionTopNav" : ""].join(" ")}
      style={{
        background: "rgba(69, 57, 97, 0.15)",
        backdropFilter: "saturate(150%) blur(6px)",
        borderBottom: "1px solid rgba(0,0,0,0.08)",
        padding: "12px 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
      }}
    >
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Link
          href={withLocale(locale, "/")}
          style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 10 }}
          aria-label="321"
        >
          <Image
            src="/logo321ny.png"
            alt="321 logo"
            width={34}
            height={34}
            style={{ display: "block" }}
          />
          <span className="brandText" style={{ fontWeight: 900, fontSize: 18, letterSpacing: 0.2 }}>
            321 <span style={{ color: "#7cc7ff" }}>{tBrand("school")}</span>
          </span>
        </Link>
      </div>

      {readingNavItems ? (
        <div className="readingShortcuts">
          {readingLibraryAvailable ? <Link href={withLocale(locale, "/321lessons")}>{tLibrary("open")}</Link> : null}
          <button type="button" aria-expanded={menuOpen} aria-controls="reading-menu"
            onClick={() => setOpenMenuPath(menuOpen ? null : pathname)}>
            <span aria-hidden="true">☰</span> {tTop("menu")}
          </button>
        </div>
      ) : null}
      <div id={readingNavItems ? "reading-menu" : undefined}
        className={`topNavActions ${menuOpen ? "menuOpen" : ""}`}
        style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        {readingNavItems ? (
          <nav className="readingMenuLinks" aria-label={tTop("menu")}>
            {readingNavItems.map(item => (
              <Link key={item.href} href={withLocale(locale, item.href)} onClick={() => setOpenMenuPath(null)}>
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
        <label className="langWrap" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="langIcon" aria-hidden="true" style={{ fontSize: 18, opacity: 0.85 }}>
            🌐
          </span>
          <select
            className="langSelect"
            value={currentLocale}
            onChange={(e) => switchLocale(e.target.value as Locale)}
            style={{
              padding: "8px 10px",
              borderRadius: 10,
              border: "1px solid rgba(0,0,0,0.14)",
              background: "white",
              cursor: "pointer",
            }}
            aria-label={tTop("language")}
            title={tTop("language")}
          >
            <option value="nb">NB</option>
            <option value="en">EN</option>
            <option value="pt">PT</option>
          </select>
        </label>
        <Link href={withLocale(locale, "/live")} className="liveLink" style={liveLinkStyle}>
          {tTop("live")}
        </Link>
        <NotificationBell />

        {pupilName !== null ? (
          <SpacePupilMenu key={`${authUser?.uid}:${pathname}`} name={pupilName} />
        ) : pupilAccess?.status === "code_changed" ? (
          <Link href={withLocale(locale, "/join?next=content")} className="authButton" style={btnStyle}>
            {tTop("login")}
          </Link>
        ) : isAnon ? (
          <>
            <span style={{ fontSize: 13, opacity: 0.7 }}>{tTop("guestMode")}</span>
            <Link href={withLocale(locale, `/login?next=${loginNext}`)} className="authButton" style={btnStyle}>
              {tTop("login")}
            </Link>
          </>
        ) : null}

        {isLoggedIn && (
          <>
            {needsOnboarding && (
              <Link href={onboardingHref} className="authButton" style={btnStyle}>
                {tTop("completeProfile")}
              </Link>
            )}

            {showAccountMenu && authUser ? <SignedAccountMenu
              key={authUser.uid + ":" + pathname}
              name={(readStringField(profile, "displayName") ?? "").trim()}
              email={authUser.email}
              accountType={profile?.schoolId && profile.schoolStatus === "active"
                ? "schoolAccount" : role === "student" ? "studentAccount" : "personalAccount"}
              homeUrl={withLocale(locale, "/")}
              signInUrl={withLocale(locale, "/login")}
            /> : (
              <button onClick={handleLogout} className="authButton" style={btnStyle}>
                {tTop("logout")}
              </button>
            )}
          </>
        )}

        {!authUser && (
          <Link href={withLocale(locale, `/login?next=${loginNext}`)} className="authButton" style={btnStyle}>
            {tTop("login")}
          </Link>
        )}
      </div>

      <style jsx>{`
        .readingShortcuts, .readingMenuLinks { display: none; }
        .sessionTopNav { position: relative; z-index: 30; }
        @media (max-width: 640px) {
          .readingNav {
            padding: 6px 12px !important;
            gap: 8px !important;
            background: #fff !important;
          }
          .readingNav .brandText { display: none; }
          .readingShortcuts { display: flex; align-items: center; gap: 8px; margin-left: auto; }
          .readingShortcuts :global(a), .readingShortcuts button {
            min-height: 40px; padding: 8px 10px; border: 1px solid #dce5e5;
            border-radius: 10px; background: #f7faf9; color: #153e3b;
            font-size: 13px; font-weight: 700; text-decoration: none; cursor: pointer;
          }
          .readingNav .topNavActions { display: none !important; }
          .readingNav .topNavActions.menuOpen {
            display: flex !important; width: 100%; flex-wrap: wrap !important;
            padding: 10px 0 4px; border-top: 1px solid #e2e8f0;
          }
          .readingMenuLinks { display: flex; flex-wrap: wrap; gap: 8px; width: 100%; }
          .readingMenuLinks :global(a) {
            min-height: 44px; display: inline-flex; align-items: center;
            padding: 8px 12px; border-radius: 10px; background: #f1f5f9;
            text-decoration: none; color: #0f172a; font-size: 14px;
          }
        }
        @media (max-width: 520px) {
          .sessionTopNav { padding: 8px 10px !important; gap: 6px !important; }
          .sessionTopNav .topNavActions { gap: 6px !important; }
          .brandText {
            display: none;
          }
          .topNavActions {
            gap: 8px !important;
            flex-wrap: nowrap !important;
          }
          .langIcon {
            display: none;
          }
          .langSelect {
            padding: 6px 8px !important;
            border-radius: 10px !important;
            font-size: 13px !important;
          }
          .liveLink {
            padding: 6px 8px !important;
            font-size: 13px !important;
          }
          .authButton {
            padding: 6px 8px !important;
            border-radius: 10px !important;
            font-size: 13px !important;
            white-space: nowrap;
          }
        }
      `}</style>
    </header>
  );
}

const btnStyle: React.CSSProperties = {
  border: "1px solid rgba(0,0,0,0.14)",
  background: "rgba(89, 131, 93, 0.23)",
  borderRadius: 10,
  padding: "8px 10px",
  cursor: "pointer",
  textDecoration: "none",
};

const liveLinkStyle: React.CSSProperties = {
  border: "1px solid rgba(5, 150, 105, 0.35)",
  background: "rgba(220, 252, 231, 0.95)",
  borderRadius: 999,
  color: "#065f46",
  cursor: "pointer",
  fontWeight: 900,
  padding: "8px 12px",
  textDecoration: "none",
};
