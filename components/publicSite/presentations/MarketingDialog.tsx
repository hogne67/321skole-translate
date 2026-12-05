"use client";
import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
export function MarketingDialog({ open, onClose, openerRef, title, closeLabel, children }: {
    open: boolean;
    onClose: () => void;
    openerRef: RefObject<HTMLButtonElement | null>;
    title: string;
    closeLabel: string;
    children: ReactNode;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null), headingRef = useRef<HTMLHeadingElement>(null), titleId = useId();
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!open || !dialog)
            return;
        const returnFocus = openerRef.current;
        const y = window.scrollY, body = document.body, previous = { position: body.style.position, top: body.style.top, width: body.style.width, paddingRight: body.style.paddingRight };
        const gap = window.innerWidth - document.documentElement.clientWidth;
        body.style.position = "fixed";
        body.style.top = `-${y}px`;
        body.style.width = "100%";
        body.style.paddingRight = `${gap}px`;
        dialog.showModal();
        headingRef.current?.focus({ preventScroll: true });
        dialog.scrollTop = 0;
        return () => { dialog.close(); Object.assign(body.style, previous); returnFocus?.focus({ preventScroll: true }); window.scrollTo({ top: y, behavior: "instant" }); };
    }, [open, openerRef]);
    return <dialog ref={dialogRef} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); onClose(); }} onKeyDown={event => {
            if (event.key !== "Tab" || event.ctrlKey || event.altKey || event.metaKey)
                return;
            const nodes = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button,a[href],select,input,textarea,[tabindex="-1"]')).filter(el => el.getClientRects().length && !el.hasAttribute("disabled"));
            const first = nodes[0], last = nodes[nodes.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last?.focus();
            }
            else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
            }
        }}><div className="dialog-top"><h2 id={titleId} ref={headingRef} tabIndex={-1} className="dialog-title">{title}</h2><button type="button" className="close" onClick={onClose}>{closeLabel}</button></div>{children}</dialog>;
}
