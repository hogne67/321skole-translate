export const PROBABILITY_MAX_TASK_COUNT = 60;
export function probabilityPageCapacity(showSupport: boolean) { return showSupport ? { first: 6, following: 6 } : { first: 8, following: 10 }; }
export function probabilityFullPageCounts(showSupport: boolean) {
  const { first, following } = probabilityPageCapacity(showSupport);
  return Array.from({ length: Math.floor((PROBABILITY_MAX_TASK_COUNT - first) / following) + 1 }, (_, i) => first + i * following);
}
export function probabilityPrintPages<T>(tasks: readonly T[], support: boolean): { tasks: T[]; startIndex: number }[] {
  const pages = [];
  for (let startIndex = 0; startIndex < tasks.length;) {
    const capacity = probabilityPageCapacity(support)[startIndex === 0 ? "first" : "following"];
    pages.push({ tasks: tasks.slice(startIndex, startIndex + capacity), startIndex }); startIndex += capacity;
  }
  return pages;
}
