/** Content language, independent of the platform language. Server flags still decide availability. */
export function supportsListeningRealtime(language: string) { return ["nb", "en", "pt-BR"].includes(language); }
export const AUDIO_UPLOAD_REQUIRED = "AUDIO_UPLOAD_REQUIRED";
