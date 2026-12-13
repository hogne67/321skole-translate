import type { GuestRole } from "./guestRole";

/** Presentation only. This never grants a role, membership or feature access. */
export function getGuestPresentationRole(input: {
  isAnonymous: boolean;
  uid: string | null;
  guestRole: GuestRole;
  pupil: { uid: string; status: "active" | "code_changed" } | null;
}): GuestRole | null {
  if (!input.isAnonymous || !input.uid) return null;
  if (input.pupil?.uid === input.uid) return null;
  return input.guestRole;
}
