export const approvedReadingFallbackHeader = "X-321school-Reading-Fallback";
export const approvedReadingFallbackValue = "device";

export function canPlayApprovedReadingOnDevice(response: Pick<Response, "status" | "headers">) {
  return [403, 502, 503, 504].includes(response.status)
    && response.headers.get(approvedReadingFallbackHeader) === approvedReadingFallbackValue;
}
