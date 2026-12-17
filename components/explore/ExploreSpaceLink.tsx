import { outdoorCopy } from "./outdoorCopy";
import Link from "next/link";
import { spaceExploreCopy } from "./spaceCopy";

export function ExploreSpaceLink({ locale, spaceId }: { locale: string; spaceId: string }) {
  return <Link href={`/${locale}/321explore/spaces/${spaceId}`}
    className="inline-flex rounded-lg border border-emerald-700 px-3 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-50">
    {outdoorCopy(locale).title} · {spaceExploreCopy(locale).heading}
  </Link>;
}
