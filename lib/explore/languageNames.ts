import { guideLanguage } from "./localization";

// Use the language's own short name. Keep regional variants distinguishable.
// A globe represents languages here that span several regions.
const regions: Record<string, string> = {
  nb: "NO", nn: "NO", en: "GB", "pt-BR": "BR", "pt-PT": "PT",
  sv: "SE", da: "DK", fi: "FI", de: "DE", fr: "FR", es: "ES", it: "IT", nl: "NL",
  pl: "PL", cs: "CZ", sk: "SK", hu: "HU", ro: "RO", bg: "BG", el: "GR", ru: "RU", uk: "UA",
  sr: "RS", tr: "TR", lv: "LV", lt: "LT", so: "SO", am: "ET", sq: "AL", "fa-AF": "AF",
  fa: "IR", ur: "PK", hi: "IN", bn: "BD", rw: "RW", vi: "VN", th: "TH", "zh-CN": "CN",
  "zh-TW": "TW", ja: "JP", ko: "KR", tl: "PH", ceb: "PH",
};
const names: Record<string, string> = {
  nb: "Norsk bokmål", nn: "Norsk nynorsk", "pt-BR": "Português (BR)", "pt-PT": "Português (PT)",
  kmr: "Kurdî (Kurmancî)", ckb: "کوردی (سۆرانی)",
};
export function tourLanguageName(code: string) {
  const label = guideLanguage(code)?.label;
  const name = names[code] ?? label?.split(" – ").at(-1) ?? code;
  const region = regions[code];
  const icon = region ? String.fromCodePoint(...Array.from(region, c => c.charCodeAt(0) + 127397)) : "🌐";
  return icon + " " + name;
}
