"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { useUserProfile } from "@/lib/useUserProfile";
import type { PublicPricing } from "@/lib/billing/publicPricing";
import { PricingPresentation, type FeatureRow, type RoleSection, type RoleKey } from "@/components/publicSite/pricing/PricingPresentation";

const CHECK = "CHECK";

export default function PricingClient({ pricing, initialRole = "teacher" }: { pricing: PublicPricing; initialRole?: RoleKey }) {
  const locale = useLocale();
  const router = useRouter();
  const { user } = useUserProfile();
  const isLoggedIn = Boolean(user && !user.isAnonymous);
  const [selectedRole, setSelectedRole] = useState<RoleKey>(initialRole);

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
    if (window.history.length > 1) { router.back(); return; }
    router.push(`/${locale}`);
  }

  return <PricingPresentation pricing={pricing} role={activeRoleSection} roles={ROLES}
    onRoleChange={setSelectedRole} isLoggedIn={isLoggedIn} onClose={handleClose} />;
}
