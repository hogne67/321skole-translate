export const FUNCTIONS_MAX_TASK_COUNT = 60;
export function functionsPageCapacity(taskType: string) {
  return taskType === "machine" ? { first: 10, following: 12 } : taskType === "table" ? { first: 8, following: 10 } : taskType === "rule" ? { first: 6, following: 8 } : { first: 4, following: 6 };
}
export function functionsFullPageCounts(taskType: string) {
  const { first, following } = functionsPageCapacity(taskType);
  return Array.from({ length: Math.floor((FUNCTIONS_MAX_TASK_COUNT - first) / following) + 1 }, (_, i) => first + i * following);
}
export function functionsPrintPages<T>(tasks: readonly T[], taskType: string) {
  const pages: { tasks: T[]; startIndex: number }[] = [], capacity = functionsPageCapacity(taskType);
  for (let startIndex = 0; startIndex < tasks.length;) {
    const count = startIndex === 0 ? capacity.first : capacity.following;
    pages.push({ tasks: tasks.slice(startIndex, startIndex + count), startIndex }); startIndex += count;
  }
  return pages;
}
