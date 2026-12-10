import { auth } from "@/lib/firebase";

export const rememberedPupilBrowserEnabled = process.env.NEXT_PUBLIC_PRIVATE_PUPIL_REMEMBER_BROWSER === "true";

export async function forgetRememberedPupilBrowser(signal?: AbortSignal) {
  const user = auth.currentUser;
  const headers = user?.isAnonymous ? { Authorization: `Bearer ${await user.getIdToken()}` } : undefined;
  const response = await fetch("/api/spaces/pupil-browser/forget", {
    method: "POST", mode: "same-origin", redirect: "error", cache: "no-store", signal, headers,
  });
  if (response.status !== 204) throw new Error("Could not forget pupil browser");
}
