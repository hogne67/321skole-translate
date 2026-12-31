import { validSpaceFileId } from "@/lib/spaceFiles";

export const preparedSpaceAudioTypes = ["audio/mpeg", "audio/wav"] as const;
export const maxPreparedSpaceAudioBytes = 2 * 1024 * 1024;
export const preparedSpaceAudioSizeHeader = "X-321school-Audio-Bytes";

export function preparedQuestionPart(id: unknown) {
  return validSpaceFileId(id) ? "question-" + id : null;
}

export function isPreparedSpaceAudioPart(part: unknown): part is string {
  return part === "original" || typeof part === "string"
    && part.startsWith("question-") && validSpaceFileId(part.slice("question-".length));
}

export function preparedSpaceAudioText(text: string) {
  return text.replace(/\r\n?/g, "\n").trim().normalize("NFC");
}

export function preparedSpaceAudioUrl(spaceId: string, assignmentId: string) {
  return "/api/student/spaces/" + encodeURIComponent(spaceId)
    + "/assignments/" + encodeURIComponent(assignmentId) + "/prepared-audio";
}
