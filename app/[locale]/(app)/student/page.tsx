// app\[locale]\(app)\student\page.tsx
"use client";

import DashboardCoursesSection from "@/components/DashboardCoursesSection";
import Link from "next/link";
import type { User } from "firebase/auth";
import { useContext, useEffect, useState } from "react";
import { DashboardIntro } from "@/components/DashboardIntro";
import { StudentDashboardAssignments } from "@/components/StudentDashboardAssignments";
import { StudentGuestEntry } from "@/components/StudentGuestEntry";
import { SpacePupilContext } from "@/components/SpacePupilMenu";
import { DashboardShortcutRow } from "@/components/DashboardShortcutRow";
import DashboardInfoLinks from "@/components/DashboardInfoLinks";
import { QuizDashboardSection } from "@/components/QuizDashboardSection";
import InstallAppButton from "@/components/pwa/InstallAppButton";
import { auth, db } from "@/lib/firebase";
import {
  getBucketLimit,
  getEffectivePlan,
  type BillingSnapshot,
  type PlanKey,
} from "@/lib/featureAccess";
import { onStudentRoomReturn } from "@/lib/studentRoomRefresh";
import { useUsage } from "@/lib/useUsage";
import { useUserProfile } from "@/lib/useUserProfile";
import { getStudentAccessMode } from "@/lib/studentAccessMode";
import { useLocale, useTranslations } from "next-intl";
import {
  getStudentDashboardStats,
  type StudentDashboardStatsResult,
} from "@/lib/dashboardSubmissionStats";

const showStudentQuizSection = false;

function safePlan(plan?: string): PlanKey {
  if (plan === "basic") return "basic";
  if (plan === "plus") return "plus";
  if (plan === "pro") return "pro";
  return "free";
}

function getBillingSnapshot(profile: unknown): BillingSnapshot | null {
  if (!profile || typeof profile !== "object") return null;

  const p = profile as Record<string, unknown>;
  const billing = p.billing;

  if (!billing || typeof billing !== "object") return null;

  const b = billing as Record<string, unknown>;

  return {
    plan: typeof b.plan === "string" ? b.plan : null,
    status: typeof b.status === "string" ? b.status : null,
  };
}

function percent(used: number, limit: number): number {
  if (limit <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((used / limit) * 100)));
}

function getProgressTone(used: number, limit: number): {
  badgeBg: string;
  badgeColor: string;
  badgeBorder: string;
  fill: string;
} {
  const p = percent(used, limit);

  if (p >= 100) {
    return {
      badgeBg: "#fef2f2",
      badgeColor: "#b91c1c",
      badgeBorder: "#fecaca",
      fill: "#dc2626",
    };
  }

  if (p >= 85) {
    return {
      badgeBg: "#fff7ed",
      badgeColor: "#c2410c",
      badgeBorder: "#fdba74",
      fill: "#f97316",
    };
  }

  if (p >= 60) {
    return {
      badgeBg: "#fffbeb",
      badgeColor: "#a16207",
      badgeBorder: "#fde68a",
      fill: "#eab308",
    };
  }

  return {
    badgeBg: "#ecfdf5",
    badgeColor: "#047857",
    badgeBorder: "#a7f3d0",
    fill: "#10b981",
  };
}

function formatPlanLabel(
  plan: string | null | undefined,
  t: ReturnType<typeof useTranslations>
): string {
  const value = (plan ?? "free").toLowerCase();

  if (value === "basic") return t("billing.plans.basic");
  if (value === "plus") return t("billing.plans.plus");
  if (value === "pro") return t("billing.plans.pro");
  return t("billing.plans.free");
}

function formatBillingStatus(
  status: string | null | undefined,
  t: ReturnType<typeof useTranslations>
): string {
  const value = (status ?? "").toLowerCase();

  if (value === "active") return t("billing.statuses.active");
  if (value === "trialing") return t("billing.statuses.trialing");
  if (value === "past_due") return t("billing.statuses.pastDue");
  if (value === "canceled") return t("billing.statuses.canceled");
  if (value === "incomplete") return t("billing.statuses.incomplete");
  if (value === "unpaid") return t("billing.statuses.unpaid");
  return t("billing.statuses.none");
}

type StatCardProps = {
  title: string;
  used: number;
  limit: number;
  accent?: "blue" | "emerald" | "violet" | "slate";
  t: ReturnType<typeof useTranslations>;
};

function StatCard({ title, used, limit, accent = "slate", t }: StatCardProps) {
  const p = percent(used, limit);
  const tone = getProgressTone(used, limit);

  const topGlow =
    accent === "blue"
      ? "linear-gradient(135deg, rgba(59,130,246,0.14), rgba(147,197,253,0.04))"
      : accent === "emerald"
        ? "linear-gradient(135deg, rgba(16,185,129,0.14), rgba(110,231,183,0.04))"
        : accent === "violet"
          ? "linear-gradient(135deg, rgba(139,92,246,0.14), rgba(196,181,253,0.04))"
          : "linear-gradient(135deg, rgba(148,163,184,0.14), rgba(226,232,240,0.04))";

  function getStatusText(usedValue: number, limitValue: number): string {
    if (limitValue <= 0) return t("status.unavailable");
    const value = percent(usedValue, limitValue);
    if (value >= 100) return t("status.limitReached");
    if (value >= 85) return t("status.almostFull");
    if (value >= 60) return t("status.gettingBusy");
    return t("status.good");
  }

  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        border: "1px solid #e5e7eb",
        borderRadius: 18,
        background: "#ffffff",
        boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        padding: 16,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: topGlow,
          pointerEvents: "none",
        }}
      />

      <div style={{ position: "relative" }}>
        <div
          style={{
            display: "flex",
            gap: 10,
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a" }}>{title}</div>

          <span
            style={{
              borderRadius: 999,
              padding: "5px 9px",
              fontSize: 12,
              fontWeight: 700,
              background: tone.badgeBg,
              color: tone.badgeColor,
              border: `1px solid ${tone.badgeBorder}`,
            }}
          >
            {getStatusText(used, limit)}
          </span>
        </div>

        <div
          style={{
            marginTop: 14,
            display: "flex",
            alignItems: "end",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 800, color: "#111827", lineHeight: 1 }}>
            {used}
            <span style={{ fontSize: 16, fontWeight: 600, color: "#64748b", marginLeft: 6 }}>
              / {limit}
            </span>
          </div>

          <div style={{ fontSize: 12, color: "#64748b" }}>
            {t("stats.percentUsed", { percent: p })}
          </div>
        </div>

        <div
          style={{
            marginTop: 12,
            height: 10,
            borderRadius: 999,
            background: "#eef2f7",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${p}%`,
              height: "100%",
              borderRadius: 999,
              background: tone.fill,
              transition: "width 200ms ease",
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const locale = useLocale();
  const t = useTranslations("dashboard");
  const content = useTranslations("content.student");

  const { user, profile } = useUserProfile();
  const pupil = useContext(SpacePupilContext);
  const pupilAccess = user?.isAnonymous && pupil?.uid === user.uid ? pupil : null;
  const pupilName = pupilAccess?.status === "active" ? pupilAccess.name : null;
  const isCodePupil = pupilName !== null;
  const needsNewCode = pupilAccess?.status === "code_changed";

  const isAnon = user?.isAnonymous ?? true;
  const [isMobile, setIsMobile] = useState(false);
  const [assignmentLoad, setAssignmentLoad] = useState<{ user: User; result: StudentDashboardStatsResult | null } | null>(null);
  const currentAssignmentLoad = assignmentLoad?.user === user && !needsNewCode ? assignmentLoad : null;
  const dashboardStats = currentAssignmentLoad?.result;
  const spaceCount = dashboardStats?.spaceCount ?? 0;
  const hasSpaces = spaceCount > 0;
  const assignmentsFailed = Boolean(currentAssignmentLoad && (!dashboardStats || dashboardStats.incomplete));
  const { usage, loading: usageLoading } = useUsage(user?.uid);

  useEffect(() => {
    const update = () => setIsMobile(window.innerWidth < 720);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (!user || needsNewCode) return;
    const student = user;
    let stopped = false;
    let loading = false;
    const isCurrent = () => !stopped && auth.currentUser === student;

    async function loadAssignments() {
      if (loading || !isCurrent()) return;
      loading = true;
      try {
        const result = await getStudentDashboardStats(db, student.uid);
        if (isCurrent()) setAssignmentLoad({ user: student, result });
      } catch (error) {
        if (isCurrent()) {
          console.error("Failed to load student dashboard assignments", error);
          setAssignmentLoad({ user: student, result: null });
        }
      } finally {
        loading = false;
      }
    }

    void loadAssignments();
    const stopRefresh = onStudentRoomReturn(() => { void loadAssignments(); });
    return () => {
      stopped = true;
      stopRefresh();
    };
  }, [user, needsNewCode]);

  const planValue =
    profile && typeof profile === "object" && "plan" in profile
      ? (profile as { plan?: string }).plan
      : undefined;

  const billing = getBillingSnapshot(profile);
  const effectivePlan = getEffectivePlan({
    plan: safePlan(planValue),
    billing,
    partnerAccess: profile?.partnerAccess === true,
    partnerStatus: profile?.partnerStatus ?? null,
    schoolId: profile?.schoolId ?? null,
    schoolRole: profile?.schoolRole ?? null,
    schoolStatus: profile?.schoolStatus ?? null,
  });

  const rawBillingPlan = billing?.plan ?? planValue ?? null;
  const rawBillingStatus = billing?.status ?? null;

  const billingPlanLabel = formatPlanLabel(rawBillingPlan, t);
  const effectivePlanLabel = formatPlanLabel(effectivePlan, t);
  const billingStatusLabel = formatBillingStatus(rawBillingStatus, t);
  const billingSummary = t("billing.summary", {
    plan: billingPlanLabel,
    effectivePlan: effectivePlanLabel,
    role: t("billing.fields.studentRole"),
    status: billingStatusLabel,
  });

  const hasActivePartnerAccess =
    profile?.partnerAccess === true && profile?.partnerStatus === "active";

  const studentAccessMode = getStudentAccessMode(profile, { isAnonymous: isAnon,
    isFeideLinked: user?.providerData.some((provider) => provider.providerId === "oidc.feide") });
  const isSpaceOnly = studentAccessMode === "space_only";
  const needsOnboarding = !isAnon && profile?.onboardingComplete !== true;
  const showGuestEntry = isAnon && !isCodePupil && !needsNewCode;

  const role = "student" as const;

  const generatorsUsed = usage["premium_generators"] ?? 0;
  const generatorsLimit = getBucketLimit(role, effectivePlan, "premium_generators");

  const feedbackUsed = usage["ai_feedback"] ?? 0;
  const feedbackLimit = getBucketLimit(role, effectivePlan, "ai_feedback");

  const imagesUsed = usage["image_generation"] ?? 0;
  const imagesLimit = getBucketLimit(role, effectivePlan, "image_generation");

  const downloadsUsed = usage["downloads"] ?? 0;
  const downloadsLimit = getBucketLimit(role, effectivePlan, "downloads");

  const dashboardShellStyle: React.CSSProperties = {
    maxWidth: 1120,
    margin: "0 auto",
    padding: isMobile ? "8px 6px 20px" : "12px 12px 20px",
    boxSizing: "border-box",
    width: "100%",
  };

  const shortcutSectionStyle: React.CSSProperties = {
    marginTop: isMobile ? 16 : 20,
    display: "grid",
    gap: isMobile ? 8 : 10,
  };

  const statGridStyle: React.CSSProperties = {
    marginTop: isMobile ? 16 : 20,
    display: "grid",
    gap: isMobile ? 10 : 12,
    gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit, minmax(220px, 1fr))",
  };

  const dashboardSectionStyle: React.CSSProperties = {
    marginTop: isMobile ? 18 : 24,
    border: "1px solid #cbd5e1",
    borderRadius: isMobile ? 18 : 22,
    background: "#f8fafc",
    boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
    overflow: "hidden",
  };

  const sectionInsetStyle: React.CSSProperties = {
    padding: isMobile ? 8 : 16,
  };

  const sectionCardStyle: React.CSSProperties = {
    border: "1px solid #bbf7d0",
    borderRadius: isMobile ? 16 : 18,
    background: "#ffffff",
    boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
    padding: isMobile ? 12 : 16,
  };

  const sectionCardBlueStyle: React.CSSProperties = {
    ...sectionCardStyle,
    border: "1px solid #dbeafe",
  };

  return (
    <main style={dashboardShellStyle}>
      {showGuestEntry ? (
        <StudentGuestEntry />
      ) : isCodePupil ? (
        <section className="mb-3 rounded-xl border border-solid border-slate-200 bg-white p-4">
          <h1 className="m-0 break-words text-xl font-semibold text-slate-950">
            {pupilName ? t("dashboardIntro.helloUser", { name: pupilName }) : t("dashboardIntro.helloAnon")}
          </h1>
        </section>
      ) : !needsNewCode ? <DashboardIntro
        userIsAnon={isAnon}
        helloAnon={t("dashboardIntro.helloAnon")}
        helloUser={t.raw("dashboardIntro.helloUser")}
        guestLabel={t("dashboardIntro.guest")}
        loggedInLabel={t("dashboardIntro.loggedIn")}
        youAre={t.raw("dashboardIntro.youAre")}
        youAreAnon={t.raw("dashboardIntro.youAreAnon")}
        activity={isAnon ? t.raw("dashboardIntro.activity") : ""}
        recommendRegister={t("dashboardIntro.recommendRegister")}
        remainingLabel={t.raw("dashboardIntro.remaining")}
        roleLabelStudent={t("dashboardIntro.roles.student")}
        roleLabelTeacher={t("dashboardIntro.roles.teacher")}
        roleLabelParent={t("dashboardIntro.roles.parent")}
        roleFallback={t("dashboardIntro.roleFallback")}
        planFree={t("dashboardIntro.plans.free")}
        planBasic={t("dashboardIntro.plans.basic")}
        planPlus={t("dashboardIntro.plans.plus")}
        planPro={t("dashboardIntro.plans.pro")}
        actionSeePlans={t("dashboardIntro.actions.seePlans")}
        actionRegisterLogin={t("dashboardIntro.actions.registerLogin")}
        actionOpenLibrary={t("dashboardIntro.actions.openLibrary")}
        rightSlot={
          needsOnboarding ? (
            <Link
              href={`/${locale}/onboarding`}
              style={{
                display: "inline-flex",
                minHeight: 40,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 12,
                border: "1px solid rgba(37,99,235,0.24)",
                background: "#2563eb",
                color: "#ffffff",
                fontSize: 14,
                fontWeight: 900,
                padding: "9px 12px",
                textDecoration: "none",
              }}
            >
              {t("dashboardIntro.actions.completeProfile")}
            </Link>
          ) : null
        }
      /> : null}

      <InstallAppButton />

      {showGuestEntry ? (
        <section
          style={{
            marginTop: isMobile ? 16 : 18,
            border: "1px solid #bfdbfe",
            borderRadius: isMobile ? 16 : 18,
            background: "linear-gradient(135deg, #eff6ff 0%, #ffffff 100%)",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            padding: isMobile ? 12 : 16,
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 14,
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ minWidth: 0, flex: "1 1 420px" }}>
              <h2
                style={{
                  margin: 0,
                  fontSize: 20,
                  fontWeight: 850,
                  color: "#0f172a",
                  lineHeight: 1.2,
                }}
              >
                {t("anonymousCreate.title")}
              </h2>
              <p
                style={{
                  margin: "7px 0 0",
                  color: "#334155",
                  fontSize: 14,
                  lineHeight: 1.5,
                }}
              >
                {t("anonymousCreate.body")}
              </p>

              <div
                style={{
                  marginTop: 10,
                  border: "1px solid #bbf7d0",
                  borderRadius: 12,
                  background: "#f0fdf4",
                  color: "#14532d",
                  padding: "9px 10px",
                  fontSize: 13,
                  lineHeight: 1.45,
                  fontWeight: 700,
                }}
              >
                {t("anonymousCreate.draftNotice")}{" "}
                <Link
                  href={`/${locale}/student/spaces`}
                  style={{
                    color: "#047857",
                    fontWeight: 900,
                    textDecoration: "underline",
                    textUnderlineOffset: 2,
                  }}
                >
                  {t("anonymousCreate.draftNoticeLink")}
                </Link>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <Link
                href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/tools`)}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 12,
                  padding: "10px 14px",
                  fontSize: 14,
                  fontWeight: 800,
                  textDecoration: "none",
                  background: "#2563eb",
                  color: "#ffffff",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.08)",
                }}
              >
                {t("anonymousCreate.login")}
              </Link>

              <Link
                href={`/${locale}/student/spaces`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 12,
                  padding: "10px 14px",
                  fontSize: 14,
                  fontWeight: 800,
                  textDecoration: "none",
                  background: "#ffffff",
                  color: "#0f172a",
                  border: "1px solid #cbd5e1",
                }}
              >
                {t("anonymousCreate.draftNoticeLink")}
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {!isSpaceOnly || hasActivePartnerAccess ? (
        <section style={shortcutSectionStyle}>
          {hasActivePartnerAccess ? (
            <DashboardShortcutRow
              title={t("partnerCard.title")}
              text={t("partnerCard.text")}
              href={`/${locale}/partner`}
              actionLabel={t("billing.actions.open")}
              tone="teal"
            />
          ) : null}

          {!isSpaceOnly ? (
            <DashboardShortcutRow
              title={t("billing.title")}
              text={billingSummary}
              href={`/${locale}/account/billing`}
              actionLabel={t("billing.actions.open")}
            />
          ) : null}
        </section>
      ) : null}

      {!usageLoading && !isSpaceOnly && (
        <section
          style={statGridStyle}
        >
          <StatCard
            title={t("usage.cards.premiumGenerators")}
            used={generatorsUsed}
            limit={generatorsLimit}
            accent="violet"
            t={t}
          />
          <StatCard
            title={t("usage.cards.aiFeedback")}
            used={feedbackUsed}
            limit={feedbackLimit}
            accent="slate"
            t={t}
          />
          <StatCard
            title={t("usage.cards.imageGeneration")}
            used={imagesUsed}
            limit={imagesLimit}
            accent="emerald"
            t={t}
          />
          <StatCard
            title={t("usage.cards.downloads")}
            used={downloadsUsed}
            limit={downloadsLimit}
            accent="blue"
            t={t}
          />
        </section>
      )}

      {currentAssignmentLoad && (!showGuestEntry || hasSpaces) && (
        <section style={dashboardSectionStyle}>
          <div style={sectionInsetStyle}>
            <div style={sectionCardBlueStyle}>
              <div
                style={{
                  display: "flex",
                  gap: 14,
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <div style={{ minWidth: 0, flex: "1 1 420px" }}>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: 24,
                      fontWeight: 800,
                      color: "#0f172a",
                      lineHeight: 1.15,
                    }}
                  >
                    {hasSpaces || assignmentsFailed ? t("submissions.title") : t("submissions.noClassTitle")}
                  </h2>

                  <p
                    style={{
                      margin: "8px 0 0",
                      fontSize: 14,
                      color: "#475569",
                      maxWidth: 720,
                      lineHeight: 1.5,
                    }}
                  >
                    {assignmentsFailed ? content("loadFailed")
                      : hasSpaces ? t("submissions.description") : t("submissions.noClassText")}
                  </p>
                </div>

                {hasSpaces && (
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#334155",
                      borderRadius: 999,
                      padding: "8px 12px",
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {t("submissions.spacesLabel")}: {spaceCount}
                  </div>
                )}
              </div>

              {hasSpaces && dashboardStats ? (
                <>
                  <StudentDashboardAssignments tasksByStatus={dashboardStats.tasksByStatus} />

                  <div style={{ marginTop: 16 }}>
                    <Link
                      href={`/${locale}/student/spaces`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: 12,
                        padding: "10px 14px",
                        fontSize: 14,
                        fontWeight: 700,
                        textDecoration: "none",
                        background: "#ffffff",
                        color: "#0f172a",
                        border: "1px solid #cbd5e1",
                      }}
                    >
                      {t("submissions.actions.openSpaces")}
                    </Link>
                  </div>
                </>
              ) : (
                <div
                  style={{
                    marginTop: 16,
                    display: "grid",
                    gap: 12,
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  }}
                >
                  {assignmentsFailed ? null : isSpaceOnly ? (
                    <Link
                      href={`/${locale}/join`}
                      style={{
                        display: "inline-flex",
                        width: "100%",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: 12,
                        padding: "12px 14px",
                        fontSize: 14,
                        fontWeight: 700,
                        textDecoration: "none",
                        background: "#ffffff",
                        color: "#0f172a",
                        border: "1px solid #cbd5e1",
                      }}
                    >
                      {t("submissions.actions.joinSpace")}
                    </Link>
                  ) : (
                    <Link
                      href={`/${locale}/321lessons`}
                      style={{
                        display: "inline-flex",
                        width: "100%",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: 12,
                        padding: "12px 14px",
                        fontSize: 14,
                        fontWeight: 700,
                        textDecoration: "none",
                        background: "#ffffff",
                        color: "#0f172a",
                        border: "1px solid #cbd5e1",
                      }}
                    >
                      {t("submissions.actions.library")}
                    </Link>
                  )}

                  <Link
                    href={`/${locale}/content`}
                    style={{
                      display: "inline-flex",
                      width: "100%",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 12,
                      padding: "12px 14px",
                      fontSize: 14,
                      fontWeight: 700,
                      textDecoration: "none",
                      background: "#ffffff",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                    }}
                  >
                    {t("submissions.actions.myContent")}
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {showStudentQuizSection ? <QuizDashboardSection locale={locale} /> : null}

      {!isSpaceOnly ? (
        <section style={dashboardSectionStyle}>
          <div style={sectionInsetStyle}>
            <div style={sectionCardBlueStyle}>
              <h2
                style={{
                  margin: 0,
                  fontSize: 20,
                  fontWeight: 800,
                  color: "#0f172a",
                }}
              >
                {t("quickLinks.title")}
              </h2>

              <div
                style={{
                  marginTop: 12,
                  display: "grid",
                  gap: 12,
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                }}
              >
                <Link
                  href={`/${locale}/321lessons`}
                  style={{
                    display: "inline-flex",
                    width: "100%",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 12,
                    padding: "12px 14px",
                    fontSize: 14,
                    fontWeight: 700,
                    textDecoration: "none",
                    background: "#ffffff",
                    color: "#0f172a",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  {t("quickLinks.library")}
                </Link>

                <Link
                  href={`/${locale}/content`}
                  style={{
                    display: "inline-flex",
                    width: "100%",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 12,
                    padding: "12px 14px",
                    fontSize: 14,
                    fontWeight: 700,
                    textDecoration: "none",
                    background: "#ffffff",
                    color: "#0f172a",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  {t("quickLinks.myContent")}
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}


      <DashboardInfoLinks locale={locale} />
      {!isAnon ? <DashboardCoursesSection /> : null}
    </main>
  );
}
