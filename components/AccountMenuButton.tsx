"use client";

import { ChevronDown, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Ref } from "react";

export function AccountMenuButton({ open, panelId, onClick, ref }: {
  open: boolean;
  panelId: string;
  onClick: () => void;
  ref: Ref<HTMLButtonElement>;
}) {
  const t = useTranslations("topNav");
  return (
    <button
      ref={ref}
      type="button"
      aria-label={`${t("myPage")} – ${t("accountMenu")}`}
      aria-expanded={open}
      aria-controls={panelId}
      onClick={onClick}
      className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-solid border-emerald-200 bg-white px-2.5 text-sm font-semibold text-emerald-950 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:px-3"
    >
      <UserRound className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden="true" />
      <span>{t("myPage")}</span>
      <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    </button>
  );
}
