export const ORDER_OPERATIONS_MAX_TASK_COUNT = 60;
export function orderOperationsPageCapacity(type: string) {
  return type === "calculate" ? { first: 16, following: 20 } : type === "error" || type === "mixed" ? { first: 6, following: 8 } : { first: 10, following: 12 };
}
export function orderOperationsFullPageCounts(type: string) {
  const { first, following } = orderOperationsPageCapacity(type);
  return Array.from({ length: Math.floor((ORDER_OPERATIONS_MAX_TASK_COUNT - first) / following) + 1 }, (_, i) => first + i * following);
}
export function orderOperationsPrintPages<T>(tasks: readonly T[], type: string) {
  const capacity = orderOperationsPageCapacity(type), pages: { tasks: T[]; startIndex: number }[] = [];
  for (let startIndex = 0; startIndex < tasks.length;) {
    const count = startIndex === 0 ? capacity.first : capacity.following;
    pages.push({ tasks: tasks.slice(startIndex, startIndex + count), startIndex }); startIndex += count;
  }
  return pages;
}
