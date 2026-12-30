export const libraryAudioPilotProfile = {
  provider: "openai", model: "gpt-realtime-2.1-mini", voice: "marin", language: "nb", source: "local-simulator",
} as const;

export const libraryAudioPilotProject = "demo-library-marin-local";

export function libraryAudioPilotUrl(lessonId: string) {
  return "/api/library/lessons/" + encodeURIComponent(lessonId) + "/prepared-audio";
}
