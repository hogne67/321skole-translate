"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { auth } from "@/lib/firebase";

const reasonLimit = 300;
const primaryButton = "rounded-lg border border-slate-900 bg-slate-900 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton = "rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-900 disabled:cursor-not-allowed disabled:opacity-50";
const inputClass = "w-full max-w-xl rounded-lg border border-slate-300 p-2 disabled:bg-slate-50";
const uncertainMessage = "Could not confirm the change. Refresh the user details before retrying.";

const errors: Record<string, string> = {
  reauthentication_required: "Sign out and sign in again as a superadmin before correcting the address.",
  address_in_use: "Another account already uses that email address. Check the address with the student.",
  account_changed: "The current address has changed. Refresh the user details and check the address again.",
  account_not_eligible: "This action is available for active student accounts that sign in with email and password.",
  correction_in_progress: "A correction is in progress. Wait one minute, then refresh the user details before trying again.",
  correction_unavailable: uncertainMessage,
  unauthorized: "Sign in as a superadmin to continue.",
  forbidden: "You need an active superadmin session to correct this address.",
  invalid_request: "Check the new address and enter a reason for the correction.",
  user_not_found: "The student account could not be found. Refresh the user details before trying again.",
};

export default function CorrectAccountEmail({
  uid,
  currentEmail,
  busy,
  disabled,
  onBusy,
  onComplete,
}: {
  uid: string;
  currentEmail: string;
  busy: boolean;
  disabled: boolean;
  onBusy: (busy: boolean) => void;
  onComplete: () => void;
}) {
  const emailId = useId();
  const reasonId = useId();
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const request = useRef<AbortController | null>(null);
  const [newEmail, setNewEmail] = useState("");
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const address = newEmail.trim();
  const correctionReason = reason.trim();
  const blocked = busy || disabled;
  const canSubmit = !blocked && confirmed && address
    && address.toLowerCase() !== currentEmail.trim().toLowerCase()
    && correctionReason && correctionReason.length <= reasonLimit;

  useEffect(() => () => request.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || request.current) return;

    const user = auth.currentUser;
    if (!user || user.isAnonymous) {
      setError(errors.unauthorized);
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    onBusy(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      if (controller.signal.aborted) return;
      const response = await fetch("/api/admin/users/" + encodeURIComponent(uid) + "/correct-email", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ currentEmail, newEmail: address, reason: correctionReason }),
        cache: "no-store",
        signal: controller.signal,
      });
      const reply: { ok?: boolean; email?: string; error?: string } = await response.json().catch(() => ({}));
      if (controller.signal.aborted) return;

      if (response.ok && reply.ok === true && typeof reply.email === "string") {
        onComplete();
        return;
      }

      setError(reply.error && Object.hasOwn(errors, reply.error) ? errors[reply.error] : uncertainMessage);
      setConfirmed(false);
    } catch {
      if (!controller.signal.aborted) {
        setError(uncertainMessage);
        setConfirmed(false);
      }
    } finally {
      request.current = null;
      onBusy(false);
    }
  }

  function cancel() {
    setNewEmail("");
    setReason("");
    setConfirmed(false);
    setError(null);
    if (details.current) details.current.open = false;
    summary.current?.focus();
  }

  return (
    <details ref={details} className="mt-4 border-t border-slate-200 pt-3 text-sm">
      <summary ref={summary} className="w-fit cursor-pointer rounded-lg px-2 py-1 font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2">
        Correct email address
      </summary>
      <form className="mt-3 grid gap-3" onSubmit={submit} aria-busy={busy}>
        <p className="m-0 text-slate-700">
          The current address is <strong className="break-all">{currentEmail}</strong>.
          This signs the student out. They must verify the new address after signing in again.
        </p>
        <div className="grid gap-1">
          <label htmlFor={emailId} className="font-semibold">New email address</label>
          <input
            id={emailId}
            type="email"
            autoComplete="off"
            spellCheck={false}
            inputMode="email"
            className={inputClass}
            value={newEmail}
            onChange={(event) => {
              setNewEmail(event.target.value);
              setConfirmed(false);
            }}
            maxLength={254}
            required
            disabled={blocked}
          />
        </div>
        <div className="grid gap-1">
          <label htmlFor={reasonId} className="font-semibold">Reason for correction</label>
          <textarea
            id={reasonId}
            className={inputClass}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={2}
            maxLength={reasonLimit}
            required
            disabled={blocked}
          />
        </div>
        <label className="flex items-start gap-2 text-slate-900">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            disabled={blocked}
            className="mt-0.5 size-4 shrink-0"
            required
          />
          <span>I have checked the student's identity and confirmed the new address with them.</span>
        </label>
        {error ? <p className="m-0 text-red-700" role="alert">{error}</p> : null}
        <div className="flex flex-wrap gap-2">
          <button className={primaryButton} type="submit" disabled={!canSubmit}>
            {busy ? "Correcting..." : "Save corrected email"}
          </button>
          <button className={secondaryButton} type="button" onClick={cancel} disabled={busy}>Cancel</button>
        </div>
      </form>
    </details>
  );
}
