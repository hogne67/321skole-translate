import { getLocale } from "next-intl/server";
import { getPublicPricing } from "@/lib/billing/publicPricing.server";
import PricingClient from "./PricingClient";

export default async function PricingPage({ searchParams }: { searchParams: Promise<{ role?: string | string[] }> }) {
  const { role } = await searchParams;
  // Presentation selection only; this does not change the account or billing role.
  const initialRole = role === "parent" || role === "student" ? role : "teacher";
  const locale = await getLocale();
  // Match the market explicitly requested by the account billing page.
  const market = locale === "pt" ? "br" : locale === "en" ? "uk" : "no";
  return <PricingClient key={initialRole} initialRole={initialRole} pricing={await getPublicPricing(market)} />;
}
