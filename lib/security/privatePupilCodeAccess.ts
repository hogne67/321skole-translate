export function privatePupilCodeSessionAllowed(
  member: Record<string, unknown> | null | undefined,
  provider: unknown,
): boolean {
  return member?.role !== "student" || !("privatePupilCodeTeacherId" in member) || provider === "anonymous";
}
