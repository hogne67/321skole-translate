// app/[locale]/(auth)/login/LoginClient.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import {
  onAuthStateChanged,
  type User,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  signInWithFeide,
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
} from "@/lib/auth";
import {
  linkAnonymousWithEmailPassword,
  linkAnonymousWithFeide,
  linkAnonymousWithGoogle,
} from "@/lib/anonAuth";
import { ensureUserProfile } from "@/lib/userProfile";
import { useLocale, useTranslations } from "next-intl";
import { trackSignUp } from "@/lib/analytics";
import { trackEvent } from "@/lib/trackEvent";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { requestPasswordReset } from "@/lib/email/passwordResetClient";
import { passwordResetCopy } from "@/lib/email/passwordResetEmail";
import { roleFromPathname } from "@/lib/guestRole";
import { studentEntryLinks } from "@/lib/publicSite/studentEntryLinks";

function toErrorString(err: unknown): string {
  if (!err) return "";
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message;

  if (typeof err === "object") {
    const o = err as Record<string, unknown>;
    const code = typeof o.code === "string" ? o.code : "";
    const message = typeof o.message === "string" ? o.message : "";
    return code || message || JSON.stringify(o);
  }

  return String(err);
}

function friendlyAuthErrorKey(msg: string): string {
  const m = (msg || "").toLowerCase();

  if (m.includes("auth/invalid-credential") || m.includes("auth/wrong-password")) {
    return "invalidCredential";
  }
  if (m.includes("auth/user-not-found")) return "userNotFound";
  if (m.includes("auth/email-already-in-use")) return "emailAlreadyInUse";
  if (m.includes("already in use")) return "emailAlreadyInUseLoginInstead";
  if (m.includes("auth/weak-password")) return "weakPassword";
  if (m.includes("auth/invalid-email")) return "invalidEmail";
  if (m.includes("auth/too-many-requests")) return "tooManyRequests";
  if (m.includes("popup-closed-by-user")) return "popupClosed";

  return "generic";
}

type Mode = "signin" | "signup";
type LoginMethod = "choice" | "email";
type LegalModalType = "terms" | "privacy" | null;
const LEGAL_VERSION = "2026-08-09";

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

export default function LoginClient() {
  const t = useTranslations("login");
  const pupilCode = useTranslations("join.privateTeacher");
  const locale = useLocale();
  const sp = useSearchParams();

  const welcome = sp.get("welcome");

  const safeT = useCallback(
    (key: string, fallback: string): string => {
      try {
        return t(key);
      } catch {
        return fallback;
      }
    },
    [t]
  );

  const safeRawT = useCallback(
    (key: string, fallback: string): string => {
      try {
        const value = t.raw(key);
        return typeof value === "string" ? value : fallback;
      } catch {
        return fallback;
      }
    },
    [t]
  );

  const postLoginUrl = useMemo(() => {
    const rawNext = sp.get("next");
    const q = rawNext ? `?next=${encodeURIComponent(rawNext)}` : "";
    return `/${locale}/post-login${q}`;
  }, [sp, locale]);
  const tParent = useTranslations("dashboardPage");
  const isParentEntry = roleFromPathname(sp.get("next")) === "parent";

  const [mode, setMode] = useState<Mode>(sp.get("mode") === "signup" ? "signup" : "signin");
  const [loginMethod, setLoginMethod] = useState<LoginMethod>("choice");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);

  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingFeide, setLoadingFeide] = useState(false);
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const resetInFlight = useRef(false);
  const authActionInFlight = useRef(false);
  const postLoginStarted = useRef(false);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const isAnon = !!currentUser?.isAnonymous;
  const isAnonUpgrade = isAnon && mode === "signup";
  const pupilCodeHref = studentEntryLinks(locale).code;
  const pupilCodeLabel = process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED === "true" ? pupilCode("title") : t("entry.pupilCode");
  const guestRole = roleFromPathname(sp.get("next")) ?? "student";
  const guestHref = isAnon ? `/${locale}/post-login?from=home` : `/${locale}/${guestRole}`;

  const openPostLogin = useCallback(() => {
    if (postLoginStarted.current) return;
    postLoginStarted.current = true;
    window.location.replace(postLoginUrl);
  }, [postLoginUrl]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setCurrentUser(u));
    return () => unsub();
  }, []);

  useEffect(() => {
    // The submitted action may still be saving sign-up details after Firebase reports the user.
    if (currentUser && !currentUser.isAnonymous && welcome !== "1" && !authActionInFlight.current) {
      openPostLogin();
    }
  }, [currentUser, openPostLogin, welcome]);

  useEffect(() => {
    if (welcome === "1") {
      setInfo(
        safeT(
          "messages.checkEmail",
          "Account created! Check your email to verify your account."
        )
      );
      setError(null);
      return;
    }

  }, [welcome, safeT]);

  useEffect(() => {
    if (!legalModal) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setLegalModal(null);
    }

    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [legalModal]);

  async function applyPersistence() {
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    );
  }

  function resetMessages() {
    setError(null);
    setInfo(null);
  }

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setShowForgotPassword(false);
    resetMessages();
  }

  function needsSignupConfirmation() {
    return mode === "signup";
  }

  function requireSignupConfirmation(): boolean {
    if (!needsSignupConfirmation()) return true;
    if (ageConfirmed) return true;

    setError(
      safeT(
        "errors.ageConfirmationRequired",
        "Confirm that you are 13 or older, or that you use the service with a parent/guardian or school."
      )
    );
    return false;
  }

  async function saveLegalConfirmation(user: User, source: string) {
    if (!needsSignupConfirmation()) return;

    const now = new Date().toISOString();
    await ensureUserProfile(user, {
      displayName: user.displayName || displayName.trim() || "",
      email: user.email || email.trim() || "",
      locale,
      legal: {
        version: LEGAL_VERSION,
        termsAcceptedAt: now,
        privacyAcceptedAt: now,
        ageConfirmation: "over_13_or_parent_school",
        ageConfirmedAt: now,
        acceptedFrom: source,
      },
    });
  }

  async function handleGoogle() {
    if (authActionInFlight.current || postLoginStarted.current) return;
    resetMessages();
    if (!requireSignupConfirmation()) return;
    authActionInFlight.current = true;
    setLoadingGoogle(true);

    try {
      await applyPersistence();

      if (isAnonUpgrade) {
        const user = await linkAnonymousWithGoogle();
        await saveLegalConfirmation(user, "google_anonymous_upgrade");
        trackSignUp("anonymous_upgrade");

        trackEvent("login", {
          method: "google",
          type: "anonymous_upgrade",
        });
      } else {
        const cred = await signInWithGoogle();

        trackEvent("login", {
          method: "google",
          type: mode,
        });

        if (mode === "signup") {
          await saveLegalConfirmation(cred.user, "google_signup");
          trackSignUp("google");
        }
      }

      openPostLogin();
    } catch (err: unknown) {
      const key = friendlyAuthErrorKey(toErrorString(err));
      setError(
        safeT(
          `errors.${key}`,
          key === "popupClosed"
            ? "Sign-in was cancelled."
            : "Could not continue with Google. Please try again."
        )
      );
    } finally {
      authActionInFlight.current = false;
      setLoadingGoogle(false);
    }
  }

  async function handleFeide(loginHint = "feide|all") {
    if (authActionInFlight.current || postLoginStarted.current) return;
    resetMessages();
    if (!requireSignupConfirmation()) return;
    authActionInFlight.current = true;
    setLoadingFeide(true);

    try {
      await applyPersistence();

      if (isAnonUpgrade) {
        const user = await linkAnonymousWithFeide(loginHint);
        await saveLegalConfirmation(user, "feide_anonymous_upgrade");
        trackSignUp("anonymous_upgrade");

        trackEvent("login", {
          method: "feide",
          type: "anonymous_upgrade",
        });
      } else {
        const cred = await signInWithFeide(loginHint);

        trackEvent("login", {
          method: "feide",
          type: mode,
        });

        if (mode === "signup") {
          await saveLegalConfirmation(cred.user, "feide_signup");
          trackSignUp("feide");
        }
      }

      openPostLogin();
    } catch (err: unknown) {
      const key = friendlyAuthErrorKey(toErrorString(err));
      setError(
        safeT(
          `errors.${key}`,
          key === "popupClosed"
            ? "Sign-in was cancelled."
            : "Could not continue with Feide. Please try again."
        )
      );
    } finally {
      authActionInFlight.current = false;
      setLoadingFeide(false);
    }
  }

  async function handleEmail() {
    if (authActionInFlight.current || postLoginStarted.current) return;
    resetMessages();

    const e = email.trim();
    if (!e) {
      setError(safeT("errors.missingEmail", "Enter your email."));
      return;
    }

    if (!password) {
      setError(safeT("errors.missingPassword", "Enter your password."));
      return;
    }

    if (mode === "signup" && !displayName.trim()) {
      setError(safeT("errors.missingName", "Enter your name."));
      return;
    }

    if (!requireSignupConfirmation()) return;

    authActionInFlight.current = true;
    setLoadingEmail(true);

    try {
      await applyPersistence();

      if (mode === "signin") {
        await signInWithEmail(e, password);

        trackEvent("login", {
          method: "email",
          type: "signin",
        });

        openPostLogin();
        return;
      }

      if (isAnonUpgrade) {
        const user = await linkAnonymousWithEmailPassword(e, password);
        await saveLegalConfirmation(user, "email_anonymous_upgrade");
        trackSignUp("anonymous_upgrade");

        trackEvent("login", {
          method: "email",
          type: "anonymous_upgrade",
        });

        openPostLogin();
        return;
      }

      const cred = await signUpWithEmail(e, password, displayName.trim());
      await saveLegalConfirmation(cred.user, "email_signup");
      trackSignUp("email");

      trackEvent("login", {
        method: "email",
        type: "signup",
      });

      openPostLogin();
    } catch (err: unknown) {
      const key = friendlyAuthErrorKey(toErrorString(err));
      setError(safeT(`errors.${key}`, "Could not continue. Please try again."));
    } finally {
      authActionInFlight.current = false;
      setLoadingEmail(false);
    }
  }

  async function handleForgotPassword() {
    if (resetInFlight.current) return;
    resetMessages();

    const e = email.trim();
    if (!e) {
      setError(safeT("errors.missingEmail", "Enter your email."));
      return;
    }

    resetInFlight.current = true;
    setSendingReset(true);

    try {
      await requestPasswordReset(e, locale);
      setInfo(passwordResetCopy(locale).requestReceived);
      setShowForgotPassword(false);
    } catch {
      setError(passwordResetCopy(locale).failed);
    } finally {
      resetInFlight.current = false;
      setSendingReset(false);
    }
  }

  const busy = loadingGoogle || loadingFeide || loadingEmail || sendingReset;
  const showEmailForm = loginMethod === "email";

  const modalTitle =
    legalModal === "terms"
      ? safeT("legal.terms", "Terms")
      : safeT("legal.privacy", "Privacy Policy");

  const modalSrc =
    legalModal === "terms" ? `/${locale}/terms` : `/${locale}/privacy`;

  const pageStyle: React.CSSProperties = {
    minHeight: "100vh",
    padding: "12px 14px 24px",
    background:
      "linear-gradient(180deg, rgba(124,199,255,0.16), rgba(255,255,255,1) 320px)",
  };

  const wrapStyle: React.CSSProperties = {
    maxWidth: 560,
    margin: "12px auto",
  };

  const cardStyle: React.CSSProperties = {
    background: "#e4e9ee",
    border: "1px solid rgba(15,23,42,0.08)",
    borderRadius: 24,
    boxShadow: "0 18px 50px rgba(15,23,42,0.10)",
    padding: 18,
  };

  const logoWrap: React.CSSProperties = {
    display: "flex",
    justifyContent: "center",
    marginBottom: 10,
  };

  const headerStyle: React.CSSProperties = {
    textAlign: "center",
    display: "grid",
    gap: 8,
    marginBottom: 14,
  };

  const titleStyle: React.CSSProperties = {
    margin: 0,
    fontSize: 28,
    lineHeight: 1.08,
    fontWeight: 900,
    color: "#0f172a",
  };

  const subtitleStyle: React.CSSProperties = {
    margin: 0,
    color: "rgba(15,23,42,0.72)",
    fontSize: 14,
    lineHeight: 1.5,
  };

  const modeRowStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 10,
    marginTop: 8,
    marginBottom: 14,
    padding: 6,
    background: "rgba(148,163,184,0.12)",
    borderRadius: 16,
  };

  const modeButton = (active: boolean): React.CSSProperties => ({
    minHeight: 48,
    borderRadius: 12,
    border: active
      ? "1px solid rgba(59,130,246,0.36)"
      : "1px solid transparent",
    background: active
      ? "linear-gradient(180deg, #cbadc5, #b06799)"
      : "transparent",
    color: active ? "#fff" : "#0f172a",
    fontWeight: 800,
    fontSize: 14,
    cursor: busy ? "not-allowed" : "pointer",
    opacity: busy ? 0.7 : 1,
    boxShadow: active ? "0 8px 22px rgba(37,99,235,0.22)" : "none",
    textAlign: "center",
    padding: "8px 10px",
  });

  const choiceGrid: React.CSSProperties = {
    display: "grid",
    gap: 10,
    marginTop: 8,
  };

  const googleButtonStyle: React.CSSProperties = {
    width: "100%",
    minHeight: 54,
    borderRadius: 16,
    border: "1px solid rgba(15,23,42,0.10)",
    background: "#d0ddc6d3",
    color: "#0f172a",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    fontWeight: 900,
    fontSize: 15,
    cursor: busy ? "not-allowed" : "pointer",
    boxShadow: "0 4px 14px rgba(15,23,42,0.06)",
    padding: "0 16px",
  };

  const emailChoiceButtonStyle: React.CSSProperties = {
    width: "100%",
    minHeight: 54,
    borderRadius: 16,
    border: "1px solid rgba(37,99,235,0.18)",
    background: "rgba(37,99,235,0.05)",
    color: "#0f172a",
    fontWeight: 900,
    fontSize: 15,
    cursor: busy ? "not-allowed" : "pointer",
    padding: "0 16px",
  };

  const pupilCodeButtonStyle: React.CSSProperties = {
    ...emailChoiceButtonStyle,
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    background: "#ecfdf5",
    border: "1px solid #a7f3d0",
    color: "#064e3b",
    textAlign: "center",
    textDecoration: "none",
  };

  const choiceHintStyle: React.CSSProperties = {
    margin: 0,
    textAlign: "center",
    fontSize: 13,
    color: "rgba(15,23,42,0.62)",
    lineHeight: 1.45,
  };

  const emailPanelStyle: React.CSSProperties = {
    marginTop: 14,
    paddingTop: 14,
    borderTop: "1px solid rgba(15,23,42,0.08)",
    display: "grid",
    gap: 12,
  };

  const smallBackButtonStyle: React.CSSProperties = {
    justifySelf: "start",
    background: "transparent",
    border: "none",
    padding: 0,
    color: "#2564eb61",
    fontWeight: 800,
    fontSize: 14,
    cursor: "pointer",
  };

  const fieldWrapStyle: React.CSSProperties = {
    display: "grid",
    gap: 12,
  };

  const labelStyle: React.CSSProperties = {
    display: "grid",
    gap: 6,
  };

  const labelTextStyle: React.CSSProperties = {
    fontSize: 13,
    fontWeight: 800,
    color: "#0f172a",
  };

  const inputStyle: React.CSSProperties = {
    width: "95%",
    minHeight: 40,
    padding: "12px 14px",
    borderRadius: 14,
    border: "1px solid rgba(15,23,42,0.14)",
    outline: "none",
    fontSize: 14,
    background: "#dbe6ebed",
  };

  const passwordFieldStyle: React.CSSProperties = {
    position: "relative",
    width: "95%",
    display: "block",
  };

  const passwordInputStyle: React.CSSProperties = {
    ...inputStyle,
    width: "100%",
    boxSizing: "border-box",
    paddingRight: 54,
  };

  const passwordToggleStyle: React.CSSProperties = {
    position: "absolute",
    right: 10,
    top: "50%",
    transform: "translateY(-50%)",
    width: 38,
    height: 38,
    border: "0",
    borderRadius: 12,
    background: "rgba(255,255,255,0.7)",
    color: "#334155",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  };

  const helperRowStyle: React.CSSProperties = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
    marginTop: 2,
  };

  const checkboxLabelStyle: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    fontSize: 14,
    color: "rgba(15,23,42,0.78)",
  };

  const linkButtonStyle: React.CSSProperties = {
    background: "transparent",
    border: "none",
    padding: 0,
    color: "#71eb25",
    fontWeight: 700,
    cursor: "pointer",
  };

  const footerLinkButtonStyle: React.CSSProperties = {
    background: "transparent",
    border: "none",
    padding: 0,
    color: "#2563eb",
    textDecoration: "underline",
    textUnderlineOffset: 2,
    cursor: "pointer",
    fontSize: "inherit",
    fontFamily: "inherit",
  };

  const primaryButtonStyle: React.CSSProperties = {
    width: "100%",
    minHeight: 52,
    borderRadius: 14,
    border: "1px solid rgba(34,197,94,0.32)",
    background: "linear-gradient(180deg, #169125, #15803d)",
    color: "white",
    fontWeight: 900,
    fontSize: 15,
    cursor: busy ? "not-allowed" : "pointer",
    boxShadow: "0 12px 28px rgba(22,145,37,0.22)",
  };

  const infoBoxStyle: React.CSSProperties = {
    marginTop: 14,
    padding: "15px 16px",
    borderRadius: 16,
    border: "1px solid rgba(13,148,136,0.42)",
    background: "#ccfbf1",
    color: "#0f4f46",
    fontSize: 15,
    fontWeight: 800,
    lineHeight: 1.55,
    boxShadow: "0 10px 24px rgba(13,148,136,0.12)",
  };

  const errorBoxStyle: React.CSSProperties = {
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    border: "1px solid rgba(220,38,38,0.25)",
    background: "rgba(220,38,38,0.06)",
    color: "#991b1b",
    fontSize: 14,
  };

  const bottomSwitchStyle: React.CSSProperties = {
    marginTop: 18,
    paddingTop: 16,
    borderTop: "1px solid rgba(15,23,42,0.08)",
    textAlign: "center",
    color: "rgba(15,23,42,0.75)",
    fontSize: 14,
  };

  const forgotCardStyle: React.CSSProperties = {
    padding: 14,
    borderRadius: 16,
    border: "1px solid rgba(37,99,235,0.16)",
    background: "rgba(37,99,235,0.05)",
    display: "grid",
    gap: 10,
  };

  const legalTextStyle: React.CSSProperties = {
    marginTop: 16,
    textAlign: "center",
    fontSize: 12,
    lineHeight: 1.6,
    color: "rgba(15,23,42,0.62)",
  };

  const feideButtonStyle: React.CSSProperties = {
    justifySelf: "center",
    padding: "6px 12px",
    minHeight: 36,
    borderRadius: 8,
    background: "transparent",
    border: "none",
    color: "#475569",
    fontSize: 13,
    fontWeight: 500,
    textDecoration: "underline",
    textUnderlineOffset: 3,
    cursor: busy ? "wait" : "pointer",
    opacity: busy ? 0.6 : 1,
  };

  const feideHintStyle: React.CSSProperties = {
    margin: "-8px 8px 2px",
    color: "#64748b",
    fontSize: 12,
    fontWeight: 400,
    lineHeight: 1.4,
    textAlign: "center",
  };

  const ageConfirmStyle: React.CSSProperties = {
    display: needsSignupConfirmation() ? "flex" : "none",
    alignItems: "flex-start",
    gap: 10,
    margin: "0 0 12px",
    padding: "11px 12px",
    borderRadius: 14,
    border: "1px solid rgba(15,23,42,0.10)",
    background: "rgba(255,255,255,0.62)",
    color: "#26374f",
    fontSize: 13,
    fontWeight: 700,
    lineHeight: 1.45,
  };

  const ageCheckboxStyle: React.CSSProperties = {
    width: 18,
    height: 18,
    marginTop: 1,
    flex: "0 0 auto",
    accentColor: "#2563eb",
  };

  const modalOverlayStyle: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    background: "rgba(15,23,42,0.55)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    zIndex: 1000,
  };

  const modalCardStyle: React.CSSProperties = {
    width: "min(960px, 100%)",
    height: "min(86vh, 820px)",
    background: "#ffffff",
    borderRadius: 24,
    boxShadow: "0 24px 80px rgba(15,23,42,0.28)",
    border: "1px solid rgba(15,23,42,0.08)",
    display: "grid",
    gridTemplateRows: "auto 1fr",
    overflow: "hidden",
  };

  const modalHeaderStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: "14px 16px",
    borderBottom: "1px solid rgba(15,23,42,0.08)",
    background: "#f8fafc",
  };

  const modalTitleStyle: React.CSSProperties = {
    margin: 0,
    fontSize: 18,
    fontWeight: 800,
    color: "#0f172a",
  };

  const modalCloseStyle: React.CSSProperties = {
    border: "1px solid rgba(15,23,42,0.12)",
    background: "#fff",
    color: "#0f172a",
    borderRadius: 12,
    minWidth: 44,
    minHeight: 44,
    padding: "0 14px",
    fontWeight: 800,
    cursor: "pointer",
  };

  const modalFrameStyle: React.CSSProperties = {
    width: "100%",
    height: "100%",
    border: "none",
    background: "#fff",
  };

  const googleLabel = isAnonUpgrade
    ? safeT("buttons.upgradeGoogle", "Save with Google")
    : mode === "signin"
      ? safeT("buttons.signinGoogle", "Log in with Google")
      : safeT("buttons.signupGoogle", "Create account with Google");

  const feideLabel = isAnonUpgrade
    ? safeT("buttons.upgradeFeide", "Save with Feide")
    : mode === "signin"
      ? safeT("buttons.signinFeide", "Log in with Feide")
      : safeT("buttons.signupFeide", "Create account with Feide");

  const emailChoiceLabel =
    isAnonUpgrade
      ? safeT("buttons.upgradeEmail", "Save with email")
      : mode === "signin"
      ? safeT("buttons.useEmailSignin", "Log in with email")
      : safeT("buttons.useEmailSignup", "Create account with email");

  const emailSubmitLabel = loadingEmail
    ? safeT("buttons.working", "Working…")
    : mode === "signin"
      ? safeT("buttons.signinEmail", "Log in")
      : isAnonUpgrade
        ? safeT("buttons.upgradeAccount", "Save anonymous account")
        : safeT("buttons.createAccount", "Create account");

  return (
    <>
      <main style={pageStyle}>
        <div style={wrapStyle}>
          <div style={cardStyle}>
            <div style={logoWrap}>
              <Image
                src="/logo321ny.png"
                alt="321skole"
                width={220}
                height={72}
                priority
                style={{ width: "auto", height: "56px", objectFit: "contain" }}
              />
            </div>

            <div style={headerStyle}>
              <h1 style={titleStyle}>
                {isParentEntry ? tParent("portal.title") : isAnonUpgrade
                  ? safeT("title.anon", "Save your work")
                  : mode === "signin"
                  ? safeT("title.signin", "Welcome back")
                  : safeT("title.signup", "Create your account")}
              </h1>

              <p style={subtitleStyle}>
                {isParentEntry ? tParent(mode === "signin" ? "portal.signIn" : "portal.signUp") : isAnonUpgrade
                  ? safeT(
                    "intro.anon",
                    "Create an account or log in to keep everything you have made."
                  )
                  : mode === "signin"
                    ? safeT("intro.normal", "Log in with Google or email.")
                    : safeT(
                      "intro.signup",
                      "Create your account first. Then choose whether you are a student, teacher or parent."
                    )}
              </p>
            </div>

            <div style={modeRowStyle}>
              <button
                type="button"
                onClick={() => switchMode("signin")}
                disabled={busy}
                style={modeButton(mode === "signin")}
              >
                {safeT("tabs.signin", "I already have an account")}
              </button>

              <button
                type="button"
                onClick={() => switchMode("signup")}
                disabled={busy}
                style={modeButton(mode === "signup")}
              >
                {safeT("tabs.signup", "I’m new here")}
              </button>
            </div>

            {!showEmailForm ? (
              <label style={ageConfirmStyle}>
                <input
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={(event) => setAgeConfirmed(event.target.checked)}
                  disabled={busy}
                  style={ageCheckboxStyle}
                />
                <span>
                  {safeT(
                    "legal.ageConfirm",
                    "I am 13 or older, or I use the service with a parent/guardian or school."
                  )}
                </span>
              </label>
            ) : null}

            <div style={choiceGrid}>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={busy}
                style={googleButtonStyle}
              >
                {!loadingGoogle ? <GoogleIcon /> : null}
                <span>{loadingGoogle ? safeT("buttons.working", "Working…") : googleLabel}</span>
              </button>

              {!showEmailForm ? (
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod("email");
                    setShowForgotPassword(false);
                    resetMessages();
                  }}
                  disabled={busy}
                  style={emailChoiceButtonStyle}
                >
                  {emailChoiceLabel}
                </button>
              ) : null}

              <Link
                href={pupilCodeHref}
                style={pupilCodeButtonStyle}
                className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <KeyRound size={20} className="shrink-0" aria-hidden="true" />
                <span>{pupilCodeLabel}</span>
              </Link>

              {!showEmailForm ? (
                <p style={choiceHintStyle}>
                  {mode === "signin"
                    ? safeT(
                      "hints.methodSignin",
                      "Use Google or Feide if that is how you signed up before. Otherwise choose email."
                    )
                    : safeT(
                      "hints.methodSignup",
                      "Choose Google for a fast start, or email if you prefer password login."
                    )}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => handleFeide()}
                disabled={busy}
                aria-describedby="feide-availability"
                style={feideButtonStyle}
              >
                {loadingFeide ? safeT("buttons.working", "Working…") : feideLabel}
              </button>
              <p id="feide-availability" style={feideHintStyle}>
                {safeT("hints.feideAvailability", "For municipalities and schools with a Feide agreement.")}
              </p>
            </div>

            {showEmailForm ? (
              <div style={emailPanelStyle}>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod("choice");
                    setShowForgotPassword(false);
                    resetMessages();
                  }}
                  style={smallBackButtonStyle}
                >
                  ← {safeT("buttons.backToOptions", "Back to login options")}
                </button>

                <form
                  style={fieldWrapStyle}
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!busy) void handleEmail();
                  }}
                >
                  {mode === "signup" && (
                    <label style={labelStyle}>
                      <span style={labelTextStyle}>
                        {safeT("fields.displayNameLabel", "Full name")}
                      </span>
                      <input
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={safeT("fields.displayNamePlaceholder", "Full name")}
                        autoComplete="name"
                        style={inputStyle}
                      />
                    </label>
                  )}

                  <label style={labelStyle}>
                    <span style={labelTextStyle}>
                      {safeT("fields.emailLabel", "Email")}
                    </span>
                    <input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={safeT("fields.emailPlaceholder", "Email")}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      style={inputStyle}
                    />
                  </label>

                  <label style={labelStyle}>
                    <span style={labelTextStyle}>
                      {safeT("fields.passwordLabel", "Password")}
                    </span>
                    <span style={passwordFieldStyle}>
                      <input
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={safeT("fields.passwordPlaceholder", "Password")}
                        type={showPassword ? "text" : "password"}
                        autoComplete={mode === "signin" ? "current-password" : "new-password"}
                        style={passwordInputStyle}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={
                          showPassword
                            ? safeT("buttons.hidePassword", "Hide password")
                            : safeT("buttons.showPassword", "Show password")
                        }
                        title={
                          showPassword
                            ? safeT("buttons.hidePassword", "Hide password")
                            : safeT("buttons.showPassword", "Show password")
                        }
                        style={passwordToggleStyle}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </span>
                  </label>

                  <div style={helperRowStyle}>
                    <label style={checkboxLabelStyle}>
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                      />
                      <span>{safeT("fields.rememberMe", "Remember me on this device")}</span>
                    </label>

                    {mode === "signin" ? (
                      <button
                        type="button"
                        onClick={() => {
                          setShowForgotPassword((s) => !s);
                          resetMessages();
                        }}
                        style={linkButtonStyle}
                      >
                        {safeT("buttons.forgotPassword", "Forgot password?")}
                      </button>
                    ) : null}
                  </div>

                  {showForgotPassword && mode === "signin" ? (
                    <div style={forgotCardStyle}>
                      <div style={{ fontWeight: 800, color: "#0f172a" }}>
                        {safeT("forgot.title", "Reset password")}
                      </div>
                      <div style={{ fontSize: 14, color: "rgba(15,23,42,0.72)" }}>
                        {safeT(
                          "forgot.text",
                          "Enter your email and we will send you a link to create a new password."
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        disabled={sendingReset}
                        style={{
                          ...googleButtonStyle,
                          minHeight: 46,
                          fontWeight: 800,
                        }}
                      >
                        {sendingReset
                          ? safeT("buttons.sending", "Sending…")
                          : safeT("buttons.sendReset", "Send reset email")}
                      </button>
                    </div>
                  ) : null}

                  {mode === "signup" ? (
                    <label style={{ ...ageConfirmStyle, margin: 0 }}>
                      <input
                        type="checkbox"
                        checked={ageConfirmed}
                        onChange={(event) => setAgeConfirmed(event.target.checked)}
                        disabled={busy}
                        style={ageCheckboxStyle}
                      />
                      <span>
                        {safeT(
                          "legal.ageConfirm",
                          "I am 13 or older, or I use the service with a parent/guardian or school."
                        )}
                      </span>
                    </label>
                  ) : null}

                  <button
                    type="submit"
                    disabled={busy}
                    style={primaryButtonStyle}
                  >
                    {emailSubmitLabel}
                  </button>

                  {isAnonUpgrade ? (
                    <p
                      style={{
                        margin: 0,
                        fontSize: 13,
                        color: "rgba(15,23,42,0.68)",
                        lineHeight: 1.5,
                      }}
                      dangerouslySetInnerHTML={{
                        __html: safeRawT(
                          "hints.anonSignup",
                          "Tip: If this email already exists, choose <b>I already have an account</b> instead."
                        ),
                      }}
                    />
                  ) : null}
                </form>
              </div>
            ) : null}

            {info ? <div style={infoBoxStyle}>{info}</div> : null}
            {error ? <div style={errorBoxStyle}>{error}</div> : null}

            <div style={bottomSwitchStyle}>
              {mode === "signin" ? (
                <>
                  {safeT("footer.noAccount", "Don’t have an account?")}{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("signup")}
                    style={linkButtonStyle}
                  >
                    {safeT("footer.signupLink", "Create one here")}
                  </button>
                </>
              ) : (
                <>
                  {safeT("footer.hasAccount", "Already registered?")}{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("signin")}
                    style={linkButtonStyle}
                  >
                    {safeT("footer.signinLink", "Log in here")}
                  </button>
                </>
              )}
            </div>

            <div className="mt-4 text-center">
              <Link
                href={guestHref}
                className="inline-flex min-h-11 items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 underline underline-offset-4 hover:text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                {t("entry.guest")}
              </Link>
            </div>

            <div style={legalTextStyle}>
              {safeT("legal.prefix", "By continuing, you accept our")}{" "}
              <button
                type="button"
                onClick={() => setLegalModal("terms")}
                style={footerLinkButtonStyle}
              >
                {safeT("legal.terms", "Terms")}
              </button>{" "}
              {safeT("legal.and", "and")}{" "}
              <button
                type="button"
                onClick={() => setLegalModal("privacy")}
                style={footerLinkButtonStyle}
              >
                {safeT("legal.privacy", "Privacy Policy")}
              </button>
              .
            </div>
            <div style={{ ...legalTextStyle, marginTop: 8 }}>
              <Link href={`/${locale}/privacy`} style={footerLinkButtonStyle}>
                {safeT("legal.privacy", "Privacy Policy")}
              </Link>
              <span aria-hidden="true"> · </span>
              <Link href={`/${locale}/terms`} style={footerLinkButtonStyle}>
                {safeT("legal.terms", "Terms")}
              </Link>
              <span aria-hidden="true"> · </span>
              <Link href={`/${locale}/sales-terms`} style={footerLinkButtonStyle}>
                {safeT("legal.salesTerms", "Sales terms")}
              </Link>
              <span aria-hidden="true"> · </span>
              <Link href={`/${locale}/contact`} style={footerLinkButtonStyle}>
                {safeT("legal.contact", "Contact")}
              </Link>
            </div>
          </div>
        </div>

        <style jsx>{`
          @media (max-width: 640px) {
            main :global(input),
            main :global(button) {
              min-height: 46px;
            }
          }
        `}</style>
      </main>

      {legalModal ? (
        <div
          style={modalOverlayStyle}
          onClick={() => setLegalModal(null)}
        >
          <div
            style={modalCardStyle}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={modalHeaderStyle}>
              <h2 style={modalTitleStyle}>{modalTitle}</h2>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                style={modalCloseStyle}
              >
                {safeT("legal.close", "Close")}
              </button>
            </div>

            <iframe
              src={modalSrc}
              title={modalTitle}
              style={modalFrameStyle}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
