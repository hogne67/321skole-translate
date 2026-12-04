"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, BookOpen, Check, FileText, Flag, FolderOpen, Plus, Rocket, Sparkles, Users } from "lucide-react";
import { PublicDialog } from "../PublicDialog";
import { PublicDisclosure } from "../PublicModules";
import styles from "./parents.module.css";

type Topic = "dinosaurs" | "football" | "space";
type ReadingLevel = "short" | "long";
type ReadingExample = { title: string; paragraphs: string[]; questions: string[] };
const topics: Topic[] = ["dinosaurs", "football", "space"];

export function InterestExample({ startHref }: { startHref: string }) {
  const t = useTranslations("parentsLanding");
  const [topic, setTopic] = useState<Topic>("dinosaurs");
  const [level, setLevel] = useState<ReadingLevel>("short");
  const [open, setOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);
  const reading = t.raw(`examples.${topic}.${level}`) as ReadingExample;

  return (
    <>
      <span className={styles.icon}><Sparkles size={23} aria-hidden="true" /></span>
      <h2 id="create-title" className={styles.title}>{t("create.title")}</h2>
      <p className={styles.copy}>{t("create.lead")}</p>
      <div className={styles.demoControls}>
        <fieldset className={styles.topicGroup}>
          <legend className={styles.controlLabel}>{t("create.interest")}</legend>
          <div className={styles.chips}>
            {topics.map(item => <button key={item} type="button" className={styles.chip} aria-pressed={item === topic} onClick={() => setTopic(item)}>{t(`create.topics.${item}`)}</button>)}
          </div>
        </fieldset>
        <label>
          <span className={styles.controlLabel}>{t("create.level")}</span>
          <select className={styles.levelSelect} value={level} onChange={event => setLevel(event.target.value as ReadingLevel)}>
            <option value="short">{t("create.short")}</option>
            <option value="long">{t("create.long")}</option>
          </select>
        </label>
      </div>
      <div className={styles.readingPreview}>
        <div className={styles.previewHeading}><FileText size={14} aria-hidden="true" />{t("create.reading")} · {level === "short" ? "A1" : "A2"}</div>
        <div aria-live="polite" aria-atomic="true">
          <h3>{reading.title}</h3>
          <p>{reading.paragraphs[0]}</p>
        </div>
        <div className={styles.previewFooter}>
          <span>{t("create.questions")}</span>
          <button ref={openerRef} type="button" className={styles.previewButton} onClick={() => setOpen(true)}>{t("create.open")}<ArrowRight size={15} aria-hidden="true" /></button>
        </div>
      </div>
      <p className={styles.smallNote}>{t("create.note")}</p>
      <PublicDialog open={open} onClose={() => setOpen(false)} title={reading.title} closeLabel={t("closeDialog")} openerRef={openerRef}>
        <p className={styles.dialogNote}>{t("create.dialogNote")}</p>
        <div className={styles.dialogReading}>{reading.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div>
        <h3 className={styles.questionHeading}>{t("create.questionHeading")}</h3>
        <ol className={styles.questions}>{reading.questions.map(question => <li key={question}>{question}</li>)}</ol>
        <div className={styles.actions}><Link href={startHref} className={`${styles.button} ${styles.primary}`}>{t("create.start")}<ArrowRight size={16} aria-hidden="true" /></Link></div>
      </PublicDialog>
    </>
  );
}

export function GoalExample() {
  const t = useTranslations("parentsLanding");
  const [count, setCount] = useState(2);
  const total = 5;
  return (
    <>
      <span className={styles.icon}><Flag size={23} aria-hidden="true" /></span>
      <h2 id="goals-title" className={styles.title}>{t("goals.title")}</h2>
      <p className={styles.copy}>{t("goals.lead")}</p>
      <div className={styles.goalVisual}>
        <div className={styles.goalTop}><span>{t("goals.goal")}</span><span className={styles.sampleLabel}>{t("goals.example")}</span></div>
        <div className={styles.books} aria-hidden="true">{Array.from({ length: total }, (_, index) => <span key={index} className={`${styles.book} ${index < count ? styles.bookDone : ""}`}>{index < count ? <Check size={28} /> : <BookOpen size={28} />}</span>)}</div>
        <div className={styles.goalActions}>
          <span className={styles.goalStatus} aria-live="polite" aria-atomic="true">{t("goals.progress", { count, total })}{count === total ? ` · ${t("goals.complete")}` : ""}</span>
          <button type="button" className={styles.goalButton} onClick={() => setCount(value => value === total ? 2 : value + 1)}>{count === total ? null : <Plus size={14} aria-hidden="true" />}{t(count === total ? "goals.reset" : "goals.step")}</button>
        </div>
      </div>
      <PublicDisclosure label={t("goals.detailsTitle")}><p>{t("goals.details")}</p></PublicDisclosure>
    </>
  );
}

export function FamilyExample({ startHref }: { startHref: string }) {
  const t = useTranslations("parentsLanding");
  const [open, setOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);
  const steps = t.raw("family.steps") as Array<{ title: string; text: string }>;
  return (
    <>
      <span className={styles.icon}><Users size={23} aria-hidden="true" /></span>
      <h2 id="family-title" className={styles.title}>{t("family.title")}</h2>
      <p className={styles.copy}>{t("family.lead")}</p>
      <div className={styles.room}>
        <div className={styles.roomHeading}><FolderOpen size={19} aria-hidden="true" />{t("family.room")}</div>
        <div className={styles.roomTabs}><span>{t("family.tasks")}</span><span>{t("family.goals")}</span><span>{t("family.greetings")}</span></div>
        <div className={styles.roomAssignment}><span className={styles.assignmentIcon}><Rocket size={22} aria-hidden="true" /></span><div><strong>{t("examples.space.short.title")}</strong><small>{t("family.ready")}</small></div></div>
      </div>
      <span className={styles.sampleLabel}>{t("family.example")}</span>
      <div className={styles.actions}><button ref={openerRef} type="button" onClick={() => setOpen(true)} className={`${styles.button} ${styles.secondary}`}>{t("family.action")}<ArrowRight size={16} aria-hidden="true" /></button></div>
      <PublicDialog open={open} onClose={() => setOpen(false)} title={t("family.dialogTitle")} closeLabel={t("closeDialog")} openerRef={openerRef}>
        <ol className={styles.steps}>{steps.map((step, index) => <li key={step.title}><span className={styles.stepNumber} aria-hidden="true">{index + 1}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></li>)}</ol>
        <div className={styles.actions}><Link href={startHref} className={`${styles.button} ${styles.primary}`}>{t("closing.start")}<ArrowRight size={16} aria-hidden="true" /></Link></div>
      </PublicDialog>
    </>
  );
}
