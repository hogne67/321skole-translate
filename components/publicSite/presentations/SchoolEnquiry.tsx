"use client";
import { useRef, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
export function SchoolEnquiry() {
    const locale = useLocale(), t = useTranslations("publicPages.enquiry");
    const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
    const headingRef = useRef<HTMLHeadingElement>(null);
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (status === "sending")
            return;
        const form = event.currentTarget;
        for (const field of form.querySelectorAll<HTMLInputElement>("input[required]")) {
            field.setCustomValidity(field.value.trim() ? "" : t("requiredMessage"));
            if (!field.reportValidity())
                return;
        }
        const data = new FormData(form);
        setStatus("sending");
        try {
            const response = await fetch("/api/school-orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ school: data.get("school"), contactName: data.get("contactName"), email: data.get("email"), comment: data.get("message") }) });
            if (!response.ok)
                throw Error("send_failed");
            const result = await response.json();
            if (result.ok !== true)
                throw Error("send_failed");
            setStatus("sent");
            requestAnimationFrame(() => headingRef.current?.focus());
        }
        catch {
            setStatus("error");
        }
    }
    if (locale !== "nb")
        return <section className="country-panel"><h2>{t("countryTitle")}</h2><p>{t("countryBody")}</p><Link href={`/${locale}/contact`} className="button primary">{t("countryAction")}</Link></section>;
    return <div className="form-panel">{status === "sent" ? <section id="receipt"><div className="receipt-symbol" aria-hidden="true">✓</div><h2 ref={headingRef} tabIndex={-1} id="receipt-title">{t("receiptTitle")}</h2><p className="receipt-body">{t("receiptBody")}</p></section> : <form id="enquiry-form" aria-labelledby="form-title" onSubmit={submit}>
 <h2 id="form-title">{t("formTitle")}</h2><p className="form-intro">{t("formIntro")}</p>
 {([{ id: "school", label: "schoolLabel", type: "text", autoComplete: "organization", max: 160 }, { id: "contactName", label: "nameLabel", type: "text", autoComplete: "name", max: 120 }, { id: "email", label: "emailLabel", type: "email", autoComplete: "email", max: 254 }] as const).map(field => <div className="field" key={field.id}><label htmlFor={field.id}>{t(field.label)}</label><input required id={field.id} name={field.id} type={field.type} autoComplete={field.autoComplete} maxLength={field.max} disabled={status === "sending"} onInput={e => e.currentTarget.setCustomValidity("")}/></div>)}
 <div className="field"><label htmlFor="message">{t("messageLabel")} <span className="optional">({t("optional")})</span></label><textarea id="message" name="message" rows={3} maxLength={1000} aria-describedby="message-hint" disabled={status === "sending"}/><p className="field-hint" id="message-hint">{t("messageHint")}</p></div>
 <button className="button primary send-button" type="submit" disabled={status === "sending"}>{t(status === "sending" ? "sending" : "submit")}<span aria-hidden="true">→</span></button>
 {status === "error" ? <p role="alert" className="enquiry-error">{t("sendError")}</p> : null}
 <p className="no-commitment">{t("noCommitment")}</p><p className="privacy-copy">{t("privacyNote")} <Link className="inline-link" href={`/${locale}/privacy`}>{t("privacyLink")}</Link></p>
 </form>}</div>;
}
