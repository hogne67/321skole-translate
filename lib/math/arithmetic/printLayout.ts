import type { ArithmeticLayout } from "./types";

const counts = {
  grid: { default: 100, maximum: 500, perPage: 100 },
  vertical: { default: 32, maximum: 160, perPage: 32 },
  visual: { default: 8, maximum: 40, perPage: 8 },
} as const;

export function defaultArithmeticTaskCount(layout: ArithmeticLayout): number { return counts[layout].default; }
export function maxArithmeticTaskCount(layout: ArithmeticLayout): number { return counts[layout].maximum; }
export function arithmeticTasksPerPage(layout: ArithmeticLayout): number { return counts[layout].perPage; }
export function arithmeticFullPageCounts(layout: ArithmeticLayout): number[] {
  const perPage = arithmeticTasksPerPage(layout);
  return Array.from({ length: Math.floor(maxArithmeticTaskCount(layout) / perPage) }, (_, page) => (page + 1) * perPage);
}
export function arithmeticCountAfterLayoutChange(count: number, previous: ArithmeticLayout, next: ArithmeticLayout, custom: boolean): number {
  if (custom) return Math.min(count, maxArithmeticTaskCount(next));
  const page = Math.max(0, arithmeticFullPageCounts(previous).indexOf(count));
  const nextCounts = arithmeticFullPageCounts(next);
  return nextCounts[Math.min(page, nextCounts.length - 1)];
}
export function arithmeticPrintPages<T>(tasks: readonly T[], layout: ArithmeticLayout): T[][] {
  const perPage = arithmeticTasksPerPage(layout);
  return Array.from({ length: Math.ceil(tasks.length / perPage) }, (_, page) => tasks.slice(page * perPage, (page + 1) * perPage));
}
