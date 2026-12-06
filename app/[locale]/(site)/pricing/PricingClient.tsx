// app/[locale]/pricing/page.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, X } from "lucide-react";
import { useUserProfile } from "@/lib/useUserProfile";
import { formatPublicPrice, type PublicPricing } from "@/lib/billing/publicPricing";

type TierKey = "free" | "basic" | "plus" | "pro";
type RoleKey = "teacher" | "student" | "parent";

type FeatureRow = {
  labelKey: string;
  values: Record<TierKey, string>;
};

type RoleSection = {
  id: RoleKey;
  titleKey: string;
  rows: FeatureRow[];
};

const CHECK = "CHECK";

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

function ValueCell({ value }: { value: string }) {
  return (
    <div className="flex min-h-[34px] items-center justify-center text-sm">
      {value === CHECK ? "✓" : value}
    </div>
  );
}

function CompareTable({
  role,
  isLoggedIn,
  locale,
  t,
  pricing,
}: {
  role: RoleSection;
  isLoggedIn: boolean;
  locale: string;
  t: ReturnType<typeof useTranslations>;
  pricing: PublicPricing;
}) {
  const visiblePlans: TierKey[] =
    role.id === "teacher" ? ["free", "basic", "plus", "pro"] : ["free", "pro"];
  function priceLabel(plan: TierKey) {
    if (plan === "free") return formatPublicPrice({ unitAmount: 0, currency: pricing.currency }, locale);
    const price = pricing.plans[role.id][plan];
    return price ? `${formatPublicPrice(price, locale)} ${t("perMonth")}` : t("priceUnavailable");
  }
  const gridCols = role.id === "teacher" ? "grid-cols-6" : "grid-cols-4";
  const href = isLoggedIn ? `/${locale}/account/billing` : `/${locale}/join`;

  return (
    <section className="mt-6">
      {role.id === "teacher" && (
        <div className="space-y-4 lg:hidden">
          {visiblePlans.map((plan) => (
            <article
              key={plan}
              aria-labelledby={`mobile-plan-${plan}`}
              className={cx(
                "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm",
                plan === "plus" && "border-violet-300 bg-violet-50"
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <h2 id={`mobile-plan-${plan}`} className="text-lg font-semibold">
                    {t(`tiers.${plan}.name`)}
                  </h2>
                  <p className="mt-1 text-xl font-semibold">{priceLabel(plan)}</p>
                </div>
                <Link
                  href={href}
                  aria-label={`${t("compare.choose")}: ${t(`tiers.${plan}.name`)}`}
                  className={cx(
                    "inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600",
                    plan === "plus"
                      ? "bg-violet-700 hover:bg-violet-800"
                      : "bg-slate-900 hover:bg-slate-800"
                  )}
                >
                  {t("compare.choose")}
                </Link>
              </div>
              <details className="group mt-4 border-t border-slate-200 pt-2">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-md text-sm font-semibold text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
                  {t("compare.features")}
                  <ChevronDown size={18} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <dl className="mt-2 divide-y divide-slate-200">
                  {role.rows.map((row) => (
                    <div key={row.labelKey} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 py-3 text-sm">
                      <dt className="text-slate-700">{t(row.labelKey)}</dt>
                      <dd className="font-semibold text-slate-900">
                        {row.values[plan] === CHECK ? "✓" : row.values[plan]}
                      </dd>
                    </div>
                  ))}
                </dl>
              </details>
            </article>
          ))}
        </div>
      )}
      <div className={role.id === "teacher" ? "hidden lg:block" : undefined}>
        {/* HEADER */}
        <div className={cx("grid gap-2 mb-2", gridCols)}>
          <div className="col-span-2 text-sm font-semibold text-slate-700 flex items-end pb-2">
            {t("compare.function")}
          </div>

          {visiblePlans.map((plan) => {
            return (
              <div
                key={plan}
                className={cx(
                  "rounded-xl border p-3 text-center bg-white shadow-sm",
                  plan === "plus" && "border-violet-300 bg-violet-50"
                )}
              >
                <div className="text-sm font-semibold">
                  {t(`tiers.${plan}.name`)}
                </div>

                <div className="text-base font-semibold mt-1">
                  {priceLabel(plan)}
                </div>

                <Link
                  href={href}
                  className={cx(
                    "mt-2 inline-flex items-center justify-center rounded-md px-3 py-1 text-xs font-medium text-white",
                    plan === "plus"
                      ? "bg-violet-700 hover:bg-violet-800"
                      : "bg-slate-900 hover:bg-slate-800"
                  )}
                >
                  {t("compare.choose")}
                </Link>
              </div>
            );
          })}
        </div>

        {/* TABLE */}
        <div className="border rounded-xl divide-y">
          {role.rows.map((row) => (
            <div key={row.labelKey} className={cx("grid px-4 py-1", gridCols)}>
              <div className="col-span-2 text-sm font-medium text-slate-900">
                {t(row.labelKey)}
              </div>

              {visiblePlans.map((plan) => (
                <ValueCell key={plan} value={row.values[plan]} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function PricingClient({ pricing }: { pricing: PublicPricing }) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("pricing");
  const { user } = useUserProfile();

  const isLoggedIn = Boolean(user);

  const [selectedRole, setSelectedRole] = useState<RoleKey>("teacher");

  const commonRows: FeatureRow[] = [
    { labelKey: "features.library", values: { free: CHECK, basic: CHECK, plus: CHECK, pro: CHECK } },
    { labelKey: "features.generators", values: { free: CHECK, basic: CHECK, plus: CHECK, pro: CHECK } },
    { labelKey: "features.translateText", values: { free: CHECK, basic: CHECK, plus: CHECK, pro: CHECK } },
    { labelKey: "features.translateTaskText", values: { free: CHECK, basic: CHECK, plus: CHECK, pro: CHECK } },
    { labelKey: "features.taskAudio", values: { free: CHECK, basic: CHECK, plus: CHECK, pro: CHECK } },
    { labelKey: "features.feedbackAudio", values: { free: CHECK, basic: CHECK, plus: CHECK, pro: CHECK } },
  ];

  const ROLES: RoleSection[] = [
    {
      id: "teacher",
      titleKey: "roles.teacher",
      rows: [
        ...commonRows,
        { labelKey: "features.digitalBoard", values: { free: CHECK, basic: CHECK, plus: CHECK, pro: CHECK } },
        { labelKey: "features.studentCount", values: { free: "10", basic: "30", plus: "100", pro: "300" } },
        { labelKey: "features.createSpaces", values: { free: "3", basic: "10", plus: "30", pro: "100" } },
        { labelKey: "features.aiTaskFeedback", values: { free: "3", basic: "100", plus: "300", pro: "1000" } },
        { labelKey: "features.aiHelpSubmissions", values: { free: "3", basic: "100", plus: "300", pro: "1000" } },
        { labelKey: "features.premiumGenerator", values: { free: "3", basic: "30", plus: "100", pro: "500" } },
        { labelKey: "features.aiImageGenerator", values: { free: "2", basic: "30", plus: "100", pro: "500" } },
        { labelKey: "features.pdfPrints", values: { free: "3", basic: "30", plus: "100", pro: "500" } },
      ],
    },
    {
      id: "student",
      titleKey: "roles.student",
      rows: [
        ...commonRows,
        { labelKey: "features.joinSpaces", values: { free: CHECK, basic: CHECK, plus: CHECK, pro: CHECK } },
        { labelKey: "features.aiTaskFeedback", values: { free: "3", basic: "100", plus: "300", pro: "100" } },
        { labelKey: "features.translateTeacherFeedback", values: { free: CHECK, basic: CHECK, plus: CHECK, pro: CHECK } },
        { labelKey: "features.pdfPrints", values: { free: "5", basic: "20", plus: "100", pro: "20" } },
        { labelKey: "features.premiumGenerator", values: { free: "2", basic: "30", plus: "100", pro: "30" } },
        { labelKey: "features.aiImageGenerator", values: { free: "2", basic: "30", plus: "100", pro: "30" } },
      ],
    },
    {
      id: "parent",
      titleKey: "roles.parent",
      rows: [
        ...commonRows,
        { labelKey: "features.createChildSpaces", values: { free: CHECK, basic: CHECK, plus: CHECK, pro: CHECK } },
        { labelKey: "features.starFeedback", values: { free: CHECK, basic: CHECK, plus: CHECK, pro: CHECK } },
        { labelKey: "features.pdfPrints", values: { free: "5", basic: "20", plus: "100", pro: "20" } },
        { labelKey: "features.aiChildFeedbackSupport", values: { free: "3", basic: "100", plus: "300", pro: "100" } },
        { labelKey: "features.aiTaskFeedback", values: { free: "3", basic: "100", plus: "300", pro: "100" } },
        { labelKey: "features.premiumGenerator", values: { free: "2", basic: "30", plus: "100", pro: "30" } },
        { labelKey: "features.aiImageGenerator", values: { free: "2", basic: "30", plus: "100", pro: "30" } },
      ],
    },
  ];

  const activeRoleSection =
    ROLES.find((r) => r.id === selectedRole) ?? ROLES[0];

  function handleClose() {
    if (window.history.length > 1) {
      router.back();
      return;
    }

    router.push(`/${locale}`);
  }

  return (
    <main className="min-h-screen bg-white text-slate-900" data-pricing-currency={pricing.currency}>
      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-5 flex justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            aria-label={t("buttons.close")}
          >
            <X size={16} aria-hidden="true" />
            <span>{t("buttons.close")}</span>
          </button>
        </div>

        {/* HERO */}
        <div className="mb-8 max-w-3xl">
          <h1 className="text-3xl font-semibold md:text-4xl">
            {t("hero.title")}
          </h1>
          <p className="mt-3 text-slate-600">
            {t("hero.subtitle")}
          </p>
        </div>

        {/* NAV */}
        <div className="mb-6 flex flex-wrap gap-2 border p-2 rounded-xl bg-slate-50">
          {ROLES.map((role) => (
            <button
              key={role.id}
              type="button"
              aria-pressed={selectedRole === role.id}
              onClick={() => setSelectedRole(role.id)}
              className={cx(
                "min-h-11 px-4 py-2 rounded-lg text-sm",
                selectedRole === role.id
                  ? "bg-slate-900 text-white"
                  : "text-slate-700"
              )}
            >
              {t(role.titleKey)}
            </button>
          ))}
        </div>

        {/* TABLE */}
        <CompareTable
          role={activeRoleSection}
          isLoggedIn={isLoggedIn}
          locale={locale}
          t={t}
          pricing={pricing}
        />

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5 text-sm text-slate-600">
          <span>{t("footer.note")}</span>
          <Link className="font-semibold text-slate-800 hover:text-blue-700" href={`/${locale}/sales-terms`}>
            {t("footer.salesTerms")}
          </Link>
          <Link className="font-semibold text-slate-800 hover:text-blue-700" href={`/${locale}/privacy`}>
            {t("footer.privacy")}
          </Link>
          <Link className="font-semibold text-slate-800 hover:text-blue-700" href={`/${locale}/contact`}>
            {t("footer.contact")}
          </Link>
        </div>
      </div>
    </main>
  );
}
