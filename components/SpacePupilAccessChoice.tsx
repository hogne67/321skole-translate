"use client";

import { ChevronDown, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export default function SpacePupilAccessChoice({
  id, name, icon: Icon, title, description, onToggle, children,
}: {
  id: string;
  name?: string;
  icon: LucideIcon;
  title: string;
  description: string;
  onToggle?: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <details id={id} name={name} onToggle={onToggle ? event => onToggle(event.currentTarget.open) : undefined}
      className="group/pupil-choice rounded-xl border border-solid border-slate-300 bg-white open:border-emerald-500">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 rounded-xl px-3 py-2 text-slate-950 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 group-open/pupil-choice:rounded-b-none group-open/pupil-choice:bg-emerald-50 [&::-webkit-details-marker]:hidden">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-700 group-open/pupil-choice:bg-emerald-100 group-open/pupil-choice:text-emerald-900">
          <Icon aria-hidden="true" className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{title}</span>
          <span className="block text-xs text-slate-600">{description}</span>
        </span>
        <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 group-open/pupil-choice:rotate-180" />
      </summary>
      <div className="border-0 border-t border-solid border-slate-200 p-3">{children}</div>
    </details>
  );
}
