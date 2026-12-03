"use client";

import { Orbit, Trees, Waves } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";

const themes = {
    forest: {
        icon: Trees,
        hero: "border-emerald-200 bg-gradient-to-br from-emerald-50 via-emerald-100 to-lime-50 text-emerald-950",
        scene: "text-emerald-700/25",
        swatch: "bg-emerald-100 text-emerald-900",
        selected: "border-emerald-800 bg-emerald-800 text-white",
    },
    space: {
        icon: Orbit,
        hero: "border-indigo-200 bg-gradient-to-br from-indigo-50 via-indigo-100 to-violet-100 text-indigo-950",
        scene: "text-indigo-700/25",
        swatch: "bg-indigo-100 text-indigo-900",
        selected: "border-indigo-800 bg-indigo-800 text-white",
    },
    sea: {
        icon: Waves,
        hero: "border-sky-200 bg-gradient-to-br from-sky-50 via-sky-100 to-cyan-50 text-sky-950",
        scene: "text-sky-700/25",
        swatch: "bg-sky-100 text-sky-900",
        selected: "border-sky-800 bg-sky-800 text-white",
    },
};

const avatars = { fox: "🦊", cat: "🐱", rabbit: "🐰", robot: "🤖" };
type Theme = keyof typeof themes;
type Avatar = keyof typeof avatars;
type Appearance = { theme: Theme; avatar: Avatar };
const defaultAppearance: Appearance = { theme: "forest", avatar: "fox" };

function readAppearance(key: string): Appearance {
    try {
        const saved: Partial<Appearance> | null = JSON.parse(window.localStorage.getItem(key) ?? "null");
        return {
            theme: typeof saved?.theme === "string" && Object.hasOwn(themes, saved.theme) ? saved.theme : defaultAppearance.theme,
            avatar: typeof saved?.avatar === "string" && Object.hasOwn(avatars, saved.avatar) ? saved.avatar : defaultAppearance.avatar,
        };
    } catch {
        return defaultAppearance;
    }
}

export function useChildRoomAppearance(spaceId: string, editable: boolean) {
    const key = "321skole.childRoomAppearance.v1." + spaceId;
    const [appearance, setAppearance] = useState<Appearance>(() => editable ? readAppearance(key) : defaultAppearance);
    function changeAppearance(next: Appearance) {
        setAppearance(next);
        try {
            window.localStorage.setItem(key, JSON.stringify(next));
        } catch {
            // The in-page choice still works with storage disabled.
        }
    }
    const current = editable ? appearance : defaultAppearance;
    return { appearance: current, selectedTab: themes[current.theme].selected, changeAppearance };
}

export function ChildRoomWelcome({ title, appearance }: { title: string; appearance: Appearance }) {
    const t = useTranslations("childSpace.home");
    const theme = themes[appearance.theme];
    const Scene = theme.icon;
    return (
        <header className={`relative isolate flex min-h-28 items-center gap-3 overflow-hidden rounded-3xl border px-4 py-5 sm:min-h-36 sm:gap-5 sm:px-7 ${theme.hero}`}>
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-1/3">
                <div className="absolute -right-14 -top-24 h-52 w-52 rounded-full bg-white/35 sm:h-60 sm:w-60" />
                <div className="absolute -bottom-28 right-10 h-40 w-40 rounded-full bg-white/50 sm:right-20 sm:h-44 sm:w-44" />
                <Scene className={`absolute bottom-1 right-3 h-16 w-16 sm:bottom-2 sm:right-12 sm:h-24 sm:w-24 ${theme.scene}`} strokeWidth={1.2} />
            </div>
            <span aria-hidden="true" className="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-3xl shadow-sm sm:size-20 sm:text-5xl">
                {avatars[appearance.avatar]}
            </span>
            <div className="relative min-w-0">
                <p className="m-0 text-sm font-bold">{t("welcome")}</p>
                <h1 className="m-0 mt-0.5 break-words text-2xl font-black tracking-tight sm:text-4xl">{title}</h1>
            </div>
        </header>
    );
}

const choice =
    "flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-2 text-sm font-bold text-slate-800 peer-checked:border-emerald-700 peer-checked:bg-emerald-50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-700";

export function ChildRoomAppearanceOptions({ appearance, onChange }: {
    appearance: Appearance;
    onChange: (appearance: Appearance) => void;
}) {
    const t = useTranslations("childSpace.appearance");
    const id = useId();
    return (
        <div className="grid gap-4">
            <fieldset className="m-0 min-w-0 border-0 p-0">
                <legend className="mb-2 text-base font-extrabold text-slate-900">{t("theme")}</legend>
                <div className="grid gap-2 sm:grid-cols-3">
                    {(Object.keys(themes) as Theme[]).map((name) => {
                        const theme = themes[name];
                        const Icon = theme.icon;
                        return (
                            <label key={name} className="min-w-0">
                                <input name={id + "-theme"} type="radio" className="peer sr-only" checked={appearance.theme === name} onChange={() => onChange({ ...appearance, theme: name })} />
                                <span className={choice}>
                                    <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${theme.swatch}`}>
                                        <Icon aria-hidden="true" size={19} />
                                    </span>
                                    {t(`themes.${name}`)}
                                </span>
                            </label>
                        );
                    })}
                </div>
            </fieldset>
            <fieldset className="m-0 min-w-0 border-0 p-0">
                <legend className="mb-2 text-base font-extrabold text-slate-900">{t("avatar")}</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(Object.keys(avatars) as Avatar[]).map((name) => (
                        <label key={name} className="min-w-0">
                            <input name={id + "-avatar"} type="radio" className="peer sr-only" checked={appearance.avatar === name} onChange={() => onChange({ ...appearance, avatar: name })} />
                            <span className={choice}><span aria-hidden="true" className="text-2xl">{avatars[name]}</span>{t(`avatars.${name}`)}</span>
                        </label>
                    ))}
                </div>
            </fieldset>
            <p className="m-0 text-sm text-slate-600">{t("deviceHint")}</p>
        </div>
    );
}
