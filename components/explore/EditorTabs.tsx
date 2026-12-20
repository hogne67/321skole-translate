"use client";

import { useId } from "react";

export default function EditorTabs<T extends string>({ label, tabs, active, disabled, onChange, children }: {
  label: string;
  tabs: Record<T, string | null>;
  active: T;
  disabled: boolean;
  onChange: (tab: T) => void;
  children: React.ReactNode;
}) {
  const id = useId();
  const names = (Object.keys(tabs) as T[]).filter(name => tabs[name] !== null);
  return <>
    <div className="explore-tabs" role="tablist" aria-label={label} onKeyDown={event => {
      const { key } = event;
      if (disabled || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
      event.preventDefault();
      const direction = key === "ArrowLeft" ? -1 : 1;
      const index = key === "Home" ? 0 : key === "End" ? names.length - 1
        : (names.indexOf(active) + direction + names.length) % names.length;
      onChange(names[index]);
      document.getElementById(id + "-tab-" + names[index])?.focus();
    }}>
      {names.map(name => <button key={name} type="button" role="tab" id={id + "-tab-" + name}
        aria-selected={name === active} aria-controls={id + "-panel"} tabIndex={name === active ? 0 : -1}
        disabled={disabled} onClick={() => onChange(name)}>
        {tabs[name]}
      </button>)}
    </div>
    <div className="explore-tab-panel" id={id + "-panel"} role="tabpanel" aria-labelledby={id + "-tab-" + active}>
      {children}
    </div>
  </>;
}
