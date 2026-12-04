"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, BookOpen, Check, RotateCcw, Sparkles } from "lucide-react";
import { PublicDialog } from "../PublicDialog";
import styles from "./students.module.css";

export function PracticeExample() {
  const t = useTranslations("studentsLanding");
  const [wordHelp, setWordHelp] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);
  const choices = t.raw("practice.choices") as string[];
  const words = t.raw("practice.words") as Array<{ word: string; meaning: string }>;
  return (
    <>
      <span className={styles.icon}><BookOpen size={23} aria-hidden="true" /></span>
      <h2 id="practice-title" className={styles.title}>{t("practice.title")}</h2>
      <p className={styles.copy}>{t("practice.copy")}</p>
      <div className={styles.reading}>
        <div className={styles.readingTop}><h3>{t("practice.textTitle")}</h3><button type="button" aria-pressed={wordHelp} aria-controls="student-word-help" className={styles.helpButton} onClick={() => setWordHelp(value => !value)}><Sparkles size={14} aria-hidden="true" />{t(wordHelp ? "practice.hideHelp" : "practice.showHelp")}</button></div>
        <p className={styles.passage}>{t("practice.passage")}</p>
        <dl id="student-word-help" className={styles.words} hidden={!wordHelp}>{words.map(item => <div key={item.word}><dt>{item.word}</dt><dd>{item.meaning}</dd></div>)}</dl>
        <fieldset className={styles.quiz}><legend>{t("practice.question")}</legend><div className={styles.options}>{choices.map((choice, index) => <label key={choice} className={`${styles.option} ${answer === index ? styles.selected : ""}`}><input type="radio" name="student-demo-answer" value={index} checked={answer === index} onChange={() => setAnswer(index)} /><span>{choice}</span></label>)}</div></fieldset>
        {answer !== null ? <div className={`${styles.feedback} ${answer === 0 ? styles.correct : ""}`} role="status"><p>{t(answer === 0 ? "practice.correct" : "practice.hint")}</p><button type="button" onClick={() => setAnswer(null)}><RotateCcw size={13} aria-hidden="true" />{t("practice.reset")}</button></div> : null}
      </div>
      <p className={styles.note}><span className={styles.badge}>{t("practice.example")}</span> {t("practice.note")}</p>
    </>
  );
}

export function LearningSession({ accountHref }: { accountHref: string }) {
  const t = useTranslations("studentsLanding");
  const [open, setOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);
  const steps = t.raw("session.steps") as Array<{ title: string; text: string }>;
  return (
    <>
      <span className={styles.icon}><Check size={23} aria-hidden="true" /></span>
      <h2 id="session-title" className={styles.smallTitle}>{t("session.title")}</h2>
      <p className={styles.copy}>{t("session.copy")}</p>
      <ul className={styles.exampleList} aria-label={t("session.example")}><li><BookOpen size={17} aria-hidden="true" />{t("session.read")}</li><li><Check size={17} aria-hidden="true" />{t("session.practise")}</li><li><RotateCcw size={17} aria-hidden="true" />{t("session.continue")}</li></ul>
      <button ref={openerRef} type="button" onClick={() => setOpen(true)} className={`${styles.button} ${styles.secondary}`}>{t("session.action")}<ArrowRight size={16} aria-hidden="true" /></button>
      <PublicDialog open={open} onClose={() => setOpen(false)} title={t("session.dialogTitle")} closeLabel={t("closeDialog")} openerRef={openerRef}>
        <p className={styles.dialogNote}>{t("session.dialogNote")}</p>
        <ol className={styles.steps}>{steps.map((step, index) => <li key={step.title}><span className={styles.stepNumber} aria-hidden="true">{index + 1}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></li>)}</ol>
        <div className={styles.actions}><Link href={accountHref} className={`${styles.button} ${styles.primary}`}>{t("session.openAccount")}<ArrowRight size={16} aria-hidden="true" /></Link></div>
      </PublicDialog>
    </>
  );
}
