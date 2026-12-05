import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { StudentShowcase } from "@/components/publicSite/students/StudentShowcase";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("studentsLanding");
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function StudentsLandingPage() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("studentsLanding")]);
  return <StudentShowcase locale={locale} copy={t.raw("showcase")} />;
}
