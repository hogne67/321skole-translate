// app/[locale]/(app)/tools/page.tsx
"use client";

import { useContext } from "react";
import { SpacePupilContext } from "@/components/SpacePupilMenu";
import { GuestStudentStart } from "@/components/guest/GuestExperience";
import { readGuestRole } from "@/lib/guestRole";
import { getGuestPresentationRole } from "@/lib/guestPresentation";
import { PLANNER_PAUSED } from "@/lib/planner/availability";

import ToolsLaunchpad, { type ToolEntry } from "@/components/tools/ToolsLaunchpad";
import StudentSelfStudyPrompt from "@/components/StudentSelfStudyPrompt";
import { isSpaceOnlyStudent } from "@/lib/studentAccessMode";
import { useUserProfile } from "@/lib/useUserProfile";
import { useLocale, useTranslations } from "next-intl";
import { GRAMMAR_PRACTICE_HREF } from "@/lib/grammarTests/catalog";

type ToolBadge = "NEW" | "POPULAR" | "BETA" | "PREMIUM";

type Tool = {
  id: string;
  href: string;
  badge?: ToolBadge;
};

const premiumTools: Tool[] = [
  { id: "quizGenerator", href: "/tools/quiz", badge: "NEW" },
  { id: "assignmentGenerator", href: "/producer/texts/new", badge: "PREMIUM" },
  { id: "writingActivityGenerator", href: "/producer/text/new", badge: "NEW" },
  { id: "imageWritingGenerator", href: "/producer/image-writing", badge: "NEW" },
  { id: "learningPosterGenerator", href: "/producer/learning-posters", badge: "BETA" },
  { id: "assessments", href: "/tools/assessments", badge: "NEW" },
  { id: "grammarPractice", href: GRAMMAR_PRACTICE_HREF, badge: "BETA" },
  { id: "mathematics", href: "/producer/math", badge: "PREMIUM" },
  { id: "academyGenerator", href: "/teacher/courses/generate", badge: "PREMIUM" },
  { id: "podcastWorkshop", href: "/tools/podcast-workshop", badge: "BETA" },
];

const tools: Tool[] = [
  { id: "translate", href: "/tools/translate", badge: "POPULAR" },
  { id: "generator", href: "/tools/generator", badge: "NEW" },
  { id: "vocab", href: "/tools/vocab", badge: "NEW" },
  { id: "audioReading", href: "/tools/audio-reading", badge: "NEW" },
  { id: "sentenceFixer", href: "/tools/sentence-fixer", badge: "NEW" },
  { id: "speakingTopic", href: "/tools/speaking-topic", badge: "NEW" },
];

export default function ToolsPage() {
  const locale = useLocale();
  const t = useTranslations("toolsIndex");
  const { user, profile, loading } = useUserProfile();
  const isGuestPreview = Boolean(user?.isAnonymous);
  const pupil = useContext(SpacePupilContext);
  const guestView = getGuestPresentationRole({ isAnonymous: isGuestPreview, uid: user?.uid ?? null, guestRole: readGuestRole(), pupil });
  const role = profile?.role === "student" || isGuestPreview ? "student" : profile?.role;
  const spaceOnlyStudent = role === "student" && isSpaceOnlyStudent(profile, {
    isAnonymous: isGuestPreview,
    isFeideLinked: user?.providerData.some((provider) => provider.providerId === "oidc.feide"),
  });
  const roleTools: Tool[] = role === "teacher" ? [{ id: "explore", href: "/321explore", badge: "BETA" }, ...premiumTools] : premiumTools;
  const visiblePremiumTools =
    !PLANNER_PAUSED && locale === "nb"
      ? [...roleTools, { id: "plannerGenerator", href: "/teacher/planner", badge: "PREMIUM" as const }]
      : roleTools;

  function toolHref(href: string) {
    const localizedHref = `/${locale}${href}`;
    if (!isGuestPreview) return localizedHref;
    return `/${locale}/login?next=${encodeURIComponent(localizedHref)}`;
  }

  if (loading) return null;
  if (guestView === "student") return <GuestStudentStart />;

  if (spaceOnlyStudent && !guestView) {
    return <StudentSelfStudyPrompt isAnonymous={isGuestPreview} nextHref={`/${locale}/tools`} />;
  }

  const featuredIds = ["assignmentGenerator", "mathematics", "writingActivityGenerator", "quizGenerator", "podcastWorkshop"];
  const entry = (tool: Tool, premium: boolean): ToolEntry => ({
    ...tool,
    href: toolHref(tool.href),
    title: t(premium ? `premium.items.${tool.id}.title` : `items.${tool.id}.title`),
    description: t(premium ? `premium.items.${tool.id}.description` : `items.${tool.id}.description`),
  });
  const featuredTools = featuredIds.flatMap(id => visiblePremiumTools.filter(tool => tool.id === id));
  return <ToolsLaunchpad
    featured={featuredTools.map(tool => entry(tool, true))}
    generators={visiblePremiumTools.filter(tool => !featuredIds.includes(tool.id)).map(tool => entry(tool, true))}
    tools={tools.map(tool => entry(tool, false))}
    isGuest={isGuestPreview}
  />;
}
