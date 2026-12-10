export type CloudWord = { word: string; count: number };
export type CloudAnchor = { x: number; y: number };
export type CloudPlacement = CloudWord & { x: number; y: number; width: number; height: number; fontSize: number };
export type CloudLayout = { items: CloudPlacement[]; omitted: number; width: number; height: number };
type Measure = (word: string, fontSize: number) => number;

export function cloudRectsOverlap(a: Pick<CloudPlacement, "x" | "y" | "width" | "height">, b: Pick<CloudPlacement, "x" | "y" | "width" | "height">, gap = 6): boolean {
  return Math.abs(a.x - b.x) < (a.width + b.width) / 2 + gap && Math.abs(a.y - b.y) < (a.height + b.height) / 2 + gap;
}

/** Deterministic rectangle packing. Font measurements come from the actual display font. */
export function layoutWordCloud(words: CloudWord[], width: number, height: number, measure: Measure, anchors: Record<string, CloudAnchor> = {}): CloudLayout {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 40 || height < 40) return { items: [], omitted: words.length, width, height };
  const seen = new Set<string>();
  const valid = words.filter(item => {
    if (!item.word.trim() || !Number.isFinite(item.count) || item.count <= 0 || seen.has(item.word)) return false;
    seen.add(item.word); return true;
  }).sort((a, b) => b.count - a.count || Number(Boolean(anchors[b.word])) - Number(Boolean(anchors[a.word])) || (a.word < b.word ? -1 : a.word > b.word ? 1 : 0));
  if (!valid.length) return { items: [], omitted: 0, width, height };
  const margin = 10;
  const maxCount = valid[0].count;
  const minCount = valid[valid.length - 1].count;
  const maxFont = Math.min(132, width * .145, height * .245);
  const minFont = Math.min(25, Math.max(16, width * .023));
  const fontFor = (item: CloudWord) => maxCount === minCount
    ? Math.min(maxFont, Math.max(28, maxFont * .64))
    : minFont + Math.sqrt((item.count - minCount) / (maxCount - minCount)) * (maxFont - minFont);
  const initialArea = valid.reduce((sum, item) => { const size = fontFor(item); return sum + (measure(item.word, size) + 10) * (size * 1.13 + 10); }, 0);
  let scale = Math.min(1, Math.sqrt(width * height * .48 / Math.max(1, initialArea)));
  let best: CloudPlacement[] = [];
  const aspect = Math.max(.55, Math.min(2.2, width / height));
  const steps = Math.min(24000, Math.max(3500, Math.ceil((Math.max(width / aspect, height) / 4.5) ** 2)));
  for (let attempt = 0; attempt < 13; attempt += 1) {
    const placed: CloudPlacement[] = [];
    for (const item of valid) {
      let fontSize = Math.max(14, fontFor(item) * scale);
      const measured = measure(item.word, fontSize);
      if (measured > width - margin * 2 - 6) fontSize *= (width - margin * 2 - 6) / measured;
      fontSize = Math.max(8, Math.floor(fontSize * 10) / 10);
      const box = { ...item, fontSize, width: Math.ceil(measure(item.word, fontSize)) + 6, height: Math.ceil(fontSize * 1.13) + 2 };
      const fits = (x: number, y: number) => x - box.width / 2 >= margin && x + box.width / 2 <= width - margin
        && y - box.height / 2 >= margin && y + box.height / 2 <= height - margin
        && !placed.some(other => Math.abs(x - other.x) < (box.width + other.width) / 2 + 6 && Math.abs(y - other.y) < (box.height + other.height) / 2 + 6);
      const anchor = anchors[item.word];
      if (anchor && Number.isFinite(anchor.x) && Number.isFinite(anchor.y) && fits(anchor.x * width, anchor.y * height)) {
        placed.push({ ...box, x: anchor.x * width, y: anchor.y * height }); continue;
      }
      for (let step = 0; step < steps; step += 1) {
        const radius = 2.25 * Math.sqrt(step);
        const angle = step * 2.399963229728653;
        const x = width / 2 + Math.cos(angle) * radius * aspect;
        const y = height / 2 + Math.sin(angle) * radius;
        if (fits(x, y)) { placed.push({ ...box, x, y }); break; }
      }
    }
    if (placed.length > best.length) best = placed;
    if (placed.length === valid.length) return { items: placed, omitted: words.length - placed.length, width, height };
    scale *= .88;
  }
  return { items: best, omitted: words.length - best.length, width, height };
}

export function wordCloudTone(word: string): number {
  let hash = 2166136261;
  for (const char of word) hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 16777619);
  return (hash >>> 0) % 6;
}
