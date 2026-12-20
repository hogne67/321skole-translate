export type TourTimingOptions = { walkingKmh: number; taskMinutes: number; breakMinutes: number };
export const DEFAULT_TOUR_TIMING: TourTimingOptions = { walkingKmh: 4, taskMinutes: 0, breakMinutes: 0 };

function validMinutes(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 600;
}

export function isTourTimingOptions(value: unknown): value is TourTimingOptions {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  if (Object.keys(value).some(key => !Object.hasOwn(DEFAULT_TOUR_TIMING, key))) return false;
  const { walkingKmh, taskMinutes, breakMinutes } = value as Partial<TourTimingOptions>;
  return typeof walkingKmh === "number" && walkingKmh >= 1 && walkingKmh <= 8 && Number.isInteger(walkingKmh * 2)
    && validMinutes(taskMinutes) && validMinutes(breakMinutes);
}
