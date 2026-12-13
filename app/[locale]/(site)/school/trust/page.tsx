import { getLocale } from "next-intl/server";
import { TrustOverview } from "@/components/trust/TrustOverview";

export default async function SchoolTrustPage() {
  return <TrustOverview locale={await getLocale()} />;
}
