import type { User } from "firebase/auth";
import type { EffectiveSpaceAiPolicy } from "./schoolAiPolicy.server";

export async function readEffectiveSpaceAiPolicy(spaceId: string, user: User): Promise<EffectiveSpaceAiPolicy> {
  const token = await user.getIdToken();
  const response = await fetch(`/api/spaces/${encodeURIComponent(spaceId)}/ai-policy`, {
    headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  const data = await response.json() as Partial<EffectiveSpaceAiPolicy> & { ok?: boolean };
  if (!response.ok || data.ok !== true || typeof data.lessonFeedbackDisabled !== "boolean"
    || typeof data.pupilHelpDisabled !== "boolean" || typeof data.writingPupilHelpDisabled !== "boolean"
    || typeof data.writingFeedbackDisabled !== "boolean" || typeof data.writingDisabled !== "boolean"
    || !data.school || typeof data.school.pupilHelpDisabled !== "boolean"
    || typeof data.school.lessonFeedbackDisabled !== "boolean"
    || typeof data.school.writingFeedbackDisabled !== "boolean"
    || typeof data.school.writingPupilHelpDisabled !== "boolean") {
    throw new Error(`Could not load space AI policy (${response.status})`);
  }
  const { lessonFeedbackDisabled, pupilHelpDisabled, writingPupilHelpDisabled, writingFeedbackDisabled, writingDisabled, school } = data;
  return { lessonFeedbackDisabled, pupilHelpDisabled, writingPupilHelpDisabled, writingFeedbackDisabled, writingDisabled, school };
}
