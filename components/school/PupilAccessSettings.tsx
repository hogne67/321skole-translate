"use client";

import { Check } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import { useTranslations } from "next-intl";
import {
  parsePupilAccountProviders,
  pupilAccountProviders,
  type PupilAccountProvider,
} from "@/lib/security/schoolPupilProviders";

const options = [
  { value: "account-only", allowCode: false, label: "accountOnly" },
  { value: "account-and-code", allowCode: true, label: "accountAndCode" },
] as const;

const choiceCardClass = [
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-solid border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-950 hover:bg-slate-100",
  "peer-checked:border-emerald-800 peer-checked:bg-emerald-50 peer-checked:font-semibold peer-checked:text-emerald-950",
  "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-800",
  "peer-disabled:cursor-default peer-disabled:opacity-65",
].join(" ");

function ChoiceMark({ type, checked }: { type: "radio" | "checkbox"; checked: boolean }) {
  if (type === "radio") {
    return (
      <span aria-hidden="true" className={`grid size-5 shrink-0 place-items-center rounded-full border-2 border-solid bg-white ${checked ? "border-emerald-800 text-emerald-800" : "border-slate-500"}`}>
        {checked ? <svg viewBox="0 0 10 10" className="size-2.5 fill-current"><circle cx="5" cy="5" r="5" /></svg> : null}
      </span>
    );
  }

  return (
    <span aria-hidden="true" className={`grid size-5 shrink-0 place-items-center rounded border-2 border-solid ${checked ? "border-emerald-800 bg-emerald-800 text-white" : "border-slate-500 bg-white"}`}>
      {checked ? <Check className="size-3.5" strokeWidth={3} /> : null}
    </span>
  );
}

function sameProviders(left: PupilAccountProvider[], right: PupilAccountProvider[]) {
  return left.length === right.length && left.every((provider, index) => provider === right[index]);
}

export default function PupilAccessSettings({ schoolId, user, initialAllowCode, initialProviders }: {
  schoolId: string;
  user: User;
  initialAllowCode: boolean;
  initialProviders?: PupilAccountProvider[];
}) {
  const t = useTranslations("schoolAdmin.pupilAccess");
  const [allowCode, setAllowCode] = useState(initialAllowCode);
  const [saved, setSaved] = useState(() => ({
    allowCode: initialAllowCode,
    providers: initialProviders === undefined ? [...pupilAccountProviders] : (parsePupilAccountProviders(initialProviders) ?? []),
  }));
  const [providers, setProviders] = useState(saved.providers);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<"saved" | "unavailable" | "unauthorized" | "forbidden" | null>(null);
  const providersChanged = !sameProviders(providers, saved.providers);
  const canSave = !busy && providers.length > 0 && (allowCode !== saved.allowCode || providersChanged);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(`/api/schools/${encodeURIComponent(schoolId)}/pupil-access`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
        body: JSON.stringify({
          allowPupilCodeAccess: allowCode,
          ...(providersChanged ? { pupilAccountProviders: providers } : {}),
        }),
      });
      if (response.status === 401 || response.status === 403) {
        setNotice(response.status === 401 ? "unauthorized" : "forbidden");
        return;
      }
      if (!response.ok) throw new Error("School setting could not be saved");
      const data: { ok?: boolean; allowPupilCodeAccess?: boolean; pupilAccountProviders?: unknown } = await response.json();
      const savedProviders = providersChanged ? parsePupilAccountProviders(data.pupilAccountProviders) : saved.providers;
      if (data.ok !== true || data.allowPupilCodeAccess !== allowCode
        || !savedProviders || !sameProviders(savedProviders, providers)) {
        throw new Error("Unexpected school setting");
      }
      setSaved({ allowCode, providers: savedProviders });
      setNotice("saved");
    } catch {
      setNotice("unavailable");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save}>
      <fieldset disabled={busy} aria-describedby="pupil-access-help" className="m-0 min-w-0 space-y-3 border-0 p-0">
        <legend className="mb-1 text-lg font-semibold text-slate-950">{t("title")}</legend>
        <p id="pupil-access-help" className="m-0 text-sm leading-relaxed text-slate-600">{t("description")}</p>
        <div className="grid max-w-xl gap-2">
          {options.map(option => {
            const selected = allowCode === option.allowCode;
            return (
              <label key={option.value} className="block">
                <input
                  type="radio"
                  name="pupil-access"
                  value={option.value}
                  checked={selected}
                  onChange={() => {
                    setAllowCode(option.allowCode);
                    setNotice(null);
                  }}
                  className="peer sr-only"
                />
                <span className={choiceCardClass}>
                  <ChoiceMark type="radio" checked={selected} />
                  {t(option.label)}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <fieldset disabled={busy} aria-describedby="pupil-account-provider-help" className="m-0 mt-5 min-w-0 space-y-3 border-0 p-0">
        <legend className="mb-1 text-base font-semibold text-slate-950">{t("providersTitle")}</legend>
        <p id="pupil-account-provider-help" className="m-0 text-sm leading-relaxed text-slate-600">{t("providersHelp")}</p>
        <div className="grid max-w-xl gap-2 sm:grid-cols-3">
          {pupilAccountProviders.map(provider => {
            const selected = providers.includes(provider);
            return (
              <label key={provider} className="block">
                <input
                  type="checkbox"
                  name="pupil-account-provider"
                  value={provider}
                  checked={selected}
                  onChange={event => {
                    const checked = event.target.checked;
                    setProviders(previous => pupilAccountProviders.filter(option =>
                      option === provider ? checked : previous.includes(option),
                    ));
                    setNotice(null);
                  }}
                  className="peer sr-only"
                />
                <span className={choiceCardClass}>
                  <ChoiceMark type="checkbox" checked={selected} />
                  {t(`providers.${provider}`)}
                </span>
              </label>
            );
          })}
        </div>
        {providers.length === 0 ? <p role="status" className="m-0 text-sm text-red-800">{t("providerRequired")}</p> : null}
      </fieldset>
      <button type="submit" disabled={!canSave}
        className="mt-3 min-h-11 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-55">
        {t(busy ? "saving" : "save")}
      </button>
      {notice === "saved" ? <p role="status" className="mb-0 mt-2 text-sm text-emerald-800">{t(notice)}</p> : null}
      {notice && notice !== "saved" ? <p role="alert" className="mb-0 mt-2 text-sm text-red-800">{t(notice)}</p> : null}
    </form>
  );
}
