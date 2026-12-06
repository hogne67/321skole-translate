export const ANGLES_MAX_TASK_COUNT = 60;
export function anglesPageCapacity(taskType: string) { return taskType === "classify" ? { first: 12, following: 14 } : taskType === "missing" ? { first: 8, following: 10 } : { first: 6, following: 8 }; }
export function anglesFullPageCounts(taskType: string): number[] {
  const { first, following } = anglesPageCapacity(taskType);
  return Array.from({ length: Math.floor((ANGLES_MAX_TASK_COUNT - first) / following) + 1 }, (_, i) => first + i * following);
}
export function anglesPrintPages<T>(tasks: readonly T[], taskType: string): { tasks: T[]; startIndex: number }[] {
  const capacity = anglesPageCapacity(taskType), pages: { tasks: T[]; startIndex: number }[] = [];
  for (let startIndex = 0; startIndex < tasks.length;) {
    const count = startIndex === 0 ? capacity.first : capacity.following;
    pages.push({ tasks: tasks.slice(startIndex, startIndex + count), startIndex }); startIndex += count;
  }
  return pages;
}
