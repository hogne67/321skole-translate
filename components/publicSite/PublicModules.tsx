import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import styles from "./publicModules.module.css";

export function ModuleGrid({ columns = 3, children }: { columns?: 1 | 2 | 3; children: ReactNode }) {
  return <div className={`${styles.grid} ${styles[`columns${columns}`]}`}>{children}</div>;
}

export function PublicModule({ children, tone = "white", span = 1, id, labelledBy, className = "" }: {
  children: ReactNode;
  tone?: "white" | "blue" | "mint" | "peach" | "violet" | "navy";
  span?: 1 | 2 | 3;
  id?: string;
  labelledBy?: string;
  className?: string;
}) {
  return <section id={id} aria-labelledby={labelledBy} className={`${styles.module} ${styles[tone]} ${styles[`span${span}`]} ${className}`}>{children}</section>;
}

export function PublicDisclosure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className={styles.disclosure}>
      <summary><span>{label}</span><ChevronDown size={18} aria-hidden="true" /></summary>
      <div>{children}</div>
    </details>
  );
}
