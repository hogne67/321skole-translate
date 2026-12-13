export type QuizSource = "topic" | "paste" | "lesson" | "pdf";

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function parseQuizSource(value: unknown): QuizSource | null {
  return value === "topic" || value === "paste" || value === "lesson" || value === "pdf" ? value : null;
}

export function quizSourceAllowsOpenSharing(source: unknown): source is "topic" | "paste" {
  return source === "topic" || source === "paste";
}

export function quizSourceHint(value: unknown): QuizSource | null {
  const draft = record(value);
  const modes = [draft.quizSource, draft.sourceMode, record(draft.quiz).sourceMode];
  if (modes.includes("lesson")) return "lesson";
  if (modes.includes("pdf")) return "pdf";
  return parseQuizSource(draft.quizSource);
}

export function isQuizContent(value: unknown): boolean {
  const data = record(value);
  return [data.lessonType, data.contentType, data.textType, data.texttype].some(
    value => typeof value === "string" && value.trim().toLowerCase() === "quiz",
  ) || Array.isArray(record(data.quiz).questions);
}

export function canReadOpenQuiz(value: unknown): boolean {
  const data = record(value);
  if (!isQuizContent(data) || data.isActive !== true || (data.visibility !== "public" && data.visibility !== "unlisted")) return false;
  const source = quizSourceHint(data);
  if (source) return quizSourceAllowsOpenSharing(source);
  // Before provenance was recorded, both pasted text and imported lessons used text.
  return data.sourceMode !== "text" && record(data.quiz).sourceMode !== "text";
}

export function canPublishQuizToLibrary(value: unknown): boolean {
  const profile = record(value);
  const roles = record(profile.roles);
  const teacher = profile.role === "teacher" || roles.teacher === true;
  const approvedTeacher = teacher && (
    profile.teacherStatus === "approved" || roles.teacherStatus === "approved" || record(profile.caps).publish === true
  );
  const activePartner = profile.partnerAccess === true && profile.partnerStatus === "active";
  return approvedTeacher || activePartner;
}
