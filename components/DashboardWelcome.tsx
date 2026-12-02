"use client";

import { useId, type ReactNode } from "react";

/** Shared presentation only; callers keep ownership of identity and permissions. */
export function DashboardWelcome({ title, roleLabel, description, actions, children }: {
  title: string;
  roleLabel: string;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="mb-4 rounded-2xl border border-solid border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1 basis-64">
          <span className="mb-2 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-900">{roleLabel}</span>
          <h1 id={headingId} className="m-0 break-words text-2xl font-semibold leading-tight text-slate-950 sm:text-3xl">{title}</h1>
          {description ? <p className="mb-0 mt-2 text-base leading-relaxed text-slate-600">{description}</p> : null}
        </div>
        {actions ? <div className="flex max-w-full flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}
