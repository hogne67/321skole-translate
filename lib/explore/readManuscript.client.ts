import { MAX_SOURCE_BYTES, MAX_SOURCE_TEXT } from "./manuscriptImport";

type Line = { text: string; heading?: boolean; size?: number; gap?: boolean };

function asSource(lines: Line[]) {
  let first = true;
  const text = lines.map(line => {
    if (!line.text.trim()) return "";
    const prefix = line.heading ? first ? "# " : "## " : "";
    first = false;
    return (line.gap ? "\n" : "") + prefix + line.text;
  }).join("\n").trim();
  if (!text) throw new Error("empty");
  if (text.length > MAX_SOURCE_TEXT) throw new Error("tooLarge");
  return text;
}

const wordNs = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

async function readWord(file: File, signal: AbortSignal) {
  const { ZipReader, BlobReader } = await import("@zip.js/zip.js/lib/zip-native.js");
  const reader = new ZipReader(new BlobReader(file), { useWebWorkers: false });
  const xml = new Map<string, Document>();
  try {
    let count = 0;
    for await (const entry of reader.getEntriesGenerator()) {
      signal.throwIfAborted();
      if (++count > 4096) throw new Error("tooLarge");
      if (entry.directory || !["word/document.xml", "word/styles.xml"].includes(entry.filename)) continue;
      const limit = 4 * 1024 * 1024;
      if (entry.uncompressedSize > limit) throw new Error("tooLarge");
      if (xml.has(entry.filename) || entry.encrypted) throw new Error("unreadable");
      const decoder = new TextDecoder();
      const chunks: string[] = [];
      let bytes = 0;
      await entry.getData(new WritableStream<Uint8Array>({
        write(chunk) {
          bytes += chunk.length;
          if (bytes > limit) throw new Error("tooLarge");
          chunks.push(decoder.decode(chunk, { stream: true }));
        },
      }), { checkSignature: true, signal });
      const value = chunks.join("") + decoder.decode();
      if (/<!DOCTYPE|<!ENTITY/i.test(value)) throw new Error("unreadable");
      const doc = new DOMParser().parseFromString(value, "application/xml");
      if (doc.getElementsByTagName("parsererror").length) throw new Error("unreadable");
      xml.set(entry.filename, doc);
    }
  } finally { await reader.close(); }
  const doc = xml.get("word/document.xml");
  if (doc?.documentElement.localName !== "document") throw new Error("unreadable");
  const ns = doc.documentElement.namespaceURI || wordNs;
  const val = (el?: Element) => el?.getAttributeNS(ns, "val") || "";
  const isHeading = (style: string) => /^(?:title|tittel|título|heading|overskrift|titulo)\s*\d*$/iu.test(style);
  const styles = new Set<string>();
  for (const style of xml.get("word/styles.xml")?.getElementsByTagNameNS(ns, "style") ?? []) {
    const level = val(style.getElementsByTagNameNS(ns, "outlineLvl")[0]);
    if (/^[0-8]$/.test(level) || isHeading(val(style.getElementsByTagNameNS(ns, "name")[0]))) {
      styles.add(style.getAttributeNS(ns, "styleId") || "");
    }
  }
  const lines: Line[] = [];
  for (const p of doc.getElementsByTagNameNS(ns, "p")) {
    const id = val(p.getElementsByTagNameNS(ns, "pStyle")[0]);
    const level = val(p.getElementsByTagNameNS(ns, "outlineLvl")[0]);
    const text = Array.from(p.getElementsByTagNameNS(ns, "*"))
      .filter(el => ["t", "tab", "br", "cr"].includes(el.localName))
      .map(el => el.localName === "t" ? el.textContent : el.localName === "tab" ? "\t" : "\n").join("");
    lines.push({ text, heading: isHeading(id) || styles.has(id) || /^[0-8]$/.test(level), gap: true });
  }
  return asSource(lines);
}

async function readPdf(file: File, signal: AbortSignal) {
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
  GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const loading = getDocument({ data: new Uint8Array(await file.arrayBuffer()),
    useWorkerFetch: false, useWasm: false, useSystemFonts: true });
  const cancel = () => { void loading.destroy(); };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    signal.throwIfAborted();
    const pdf = await loading.promise;
    if (pdf.numPages > 150) throw new Error("tooManyPages");
    const lines: Line[] = [];
    const fontWeights = new Map<number, number>();
    let characters = 0;
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();
      let line: Line = { text: "", gap: n > 1 };
      let y: number | undefined;
      let right = 0;
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const size = Math.round(Math.abs(item.height) || Math.hypot(item.transform[2], item.transform[3]));
        const dy = y === undefined ? 0 : Math.abs(item.transform[5] - y);
        if (dy > Math.max(size * 0.5, 2)) {
          if (line.text) lines.push(line);
          line = { text: "", gap: dy > size * 1.7 };
        }
        if (item.str) {
          if (line.text && item.transform[4] - right > size * 0.16 && !/\s$/.test(line.text)) line.text += " ";
          line.text += item.str;
          line.size = Math.max(line.size || 0, size);
          fontWeights.set(size, (fontWeights.get(size) || 0) + item.str.trim().length);
          characters += item.str.length;
          if (characters > MAX_SOURCE_TEXT) throw new Error("tooLarge");
          y = item.transform[5];
          right = item.transform[4] + item.width;
        }
        if (item.hasEOL && line.text) { lines.push(line); line = { text: "" }; }
      }
      if (line.text) lines.push(line);
      page.cleanup();
    }
    if (!lines.some(line => line.text.trim())) throw new Error("scan");
    const bodySize = [...fontWeights].sort((a, b) => b[1] - a[1])[0]?.[0] || 0;
    for (const line of lines) line.heading = !!bodySize && (line.size || 0) >= bodySize * 1.16 && line.text.length <= 120;
    return asSource(lines);
  } finally { signal.removeEventListener("abort", cancel); await loading.destroy(); }
}

export async function readManuscriptFile(file: File, signal: AbortSignal) {
  signal.throwIfAborted();
  if (file.size > MAX_SOURCE_BYTES) throw new Error("tooLarge");
  if (/\.docx$/i.test(file.name)) return readWord(file, signal);
  if (/\.pdf$/i.test(file.name)) return readPdf(file, signal);
  throw new Error("format");
}
