export const PROBABILITY_ANSWER_FORMATS = ["fraction", "decimal", "percent"] as const;
export type ProbabilityAnswerFormat = typeof PROBABILITY_ANSWER_FORMATS[number];

export function probabilityAnswerFormat(value: string, format?: ProbabilityAnswerFormat): ProbabilityAnswerFormat {
  return format ?? (value.includes("%") ? "percent" : /[.,]/.test(value) ? "decimal" : "fraction");
}

// Presentation only: changing format must never round or replace the stored answer.
export function probabilityAnswerParts(value: string, format: ProbabilityAnswerFormat) {
  const raw = value.trim();
  if (!raw) return { numerator: "", denominator: "", scalar: "" };
  const fraction = /^(\d{0,7})\s*\/\s*(\d{0,7})$/.exec(raw);
  const decimal = /^(\d{1,7})(?:[.,](\d{1,6}))?\s*(%)?$/.exec(raw);
  if (format === "fraction" && fraction) return { numerator: fraction[1], denominator: fraction[2], scalar: raw };
  let numerator: number, denominator: number;
  if (fraction && fraction[1] && Number(fraction[2]) > 0) {
    numerator = Number(fraction[1]); denominator = Number(fraction[2]);
  } else if (decimal) {
    numerator = Number(decimal[1] + (decimal[2] ?? ""));
    denominator = 10 ** (decimal[2]?.length ?? 0) * (decimal[3] ? 100 : 1);
  } else return { numerator: raw, denominator: "", scalar: format === "percent" ? raw.replace(/\s*%$/, "") : raw };
  const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a;
  const divisor = gcd(numerator, denominator);
  return {
    numerator: String(numerator / divisor), denominator: String(denominator / divisor),
    scalar: format !== "fraction" && probabilityAnswerFormat(raw) === format ? raw.replace(/\s*%$/, "") : String(Number((numerator / denominator * (format === "percent" ? 100 : 1)).toFixed(6))),
  };
}
