"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslations } from "next-intl";
import { cloudRectsOverlap, layoutWordCloud, wordCloudTone, type CloudAnchor, type CloudLayout, type CloudWord, type CloudPlacement } from "@/lib/wordCloudLayout";

type Props = {
  words: CloudWord[];
  motion: "calm" | "alive" | "energy";
  moveMode: boolean;
  positions: Record<string, CloudAnchor>;
  onMove: (word: string, position: CloudAnchor) => void;
};

export default function WordCloud({ words, motion, moveMode, positions, onMove }: Props) {
  const t = useTranslations("teacherBoardIndex.wordCloud");
  const plot = useRef<HTMLDivElement>(null);
  const anchors = useRef<Record<string, CloudAnchor>>({});
  const drag = useRef<{ word: string; dx: number; dy: number } | null>(null);
  const [layout, setLayout] = useState<CloudLayout>({ items: [], omitted: 0, width: 0, height: 0 });
  const [selected, setSelected] = useState<string | null>(null);
  const signature = JSON.stringify(words.slice(0, 42));
  const positionSignature = JSON.stringify(positions);

  useEffect(() => {
    const element = plot.current;
    if (!element) return;
    const context = document.createElement("canvas").getContext("2d");
    if (!context) return;
    let active = true;
    let frame = 0;
    const input = JSON.parse(signature) as CloudWord[];
    const manual = JSON.parse(positionSignature) as Record<string, CloudAnchor>;
    const compute = () => {
      if (!active) return;
      const width = element.clientWidth, height = element.clientHeight;
      const family = getComputedStyle(element).fontFamily;
      const measured = layoutWordCloud(input, width, height, (word, size) => {
        context.font = "750 " + size + "px " + family;
        return context.measureText(word).width;
      }, { ...anchors.current, ...manual });
      if (width > 0 && height > 0) anchors.current = Object.fromEntries(measured.items.map(item => [item.word, { x: item.x / width, y: item.y / height }]));
      setLayout(measured);
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(compute); };
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    void document.fonts.ready.then(() => { if (active) schedule(); });
    schedule();
    return () => { active = false; observer.disconnect(); cancelAnimationFrame(frame); };
  }, [signature, positionSignature]);

  function move(item: CloudPlacement, x: number, y: number) {
    x = Math.max(item.width / 2 + 10, Math.min(layout.width - item.width / 2 - 10, x));
    y = Math.max(item.height / 2 + 10, Math.min(layout.height - item.height / 2 - 10, y));
    if (layout.items.some(other => other.word !== item.word && cloudRectsOverlap({ ...item, x, y }, other))) return;
    onMove(item.word, { x: x / layout.width, y: y / layout.height });
  }

  function beginDrag(event: PointerEvent<HTMLButtonElement>, item: CloudPlacement) {
    if (!moveMode || !plot.current) return;
    const rect = plot.current.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { word: item.word, dx: (event.clientX - rect.left) * layout.width / rect.width - item.x, dy: (event.clientY - rect.top) * layout.height / rect.height - item.y };
    setSelected(item.word);
  }

  function movePointer(event: PointerEvent<HTMLButtonElement>, item: CloudPlacement) {
    if (!moveMode || drag.current?.word !== item.word || !plot.current) return;
    const rect = plot.current.getBoundingClientRect();
    move(item, (event.clientX - rect.left) * layout.width / rect.width - drag.current.dx, (event.clientY - rect.top) * layout.height / rect.height - drag.current.dy);
  }

  function moveKey(event: KeyboardEvent<HTMLButtonElement>, item: CloudPlacement) {
    if (!moveMode) return;
    const offset: Record<string, [number, number]> = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] };
    const delta = offset[event.key];
    if (!delta) return;
    event.preventDefault(); move(item, item.x + delta[0], item.y + delta[1]);
  }

  const selectedWord = words.find(item => item.word === selected);
  return (
    <div className="word-cloud" data-motion={motion} data-moving={moveMode}>
      <div ref={plot} className="word-cloud-plot" role="group" aria-label={t("cloudLabel")}>
        {layout.items.map(item => (
          <button key={item.word} type="button" className="word-cloud-word" data-tone={wordCloudTone(item.word)} aria-pressed={selected === item.word}
            aria-label={t("wordCount", { word: item.word, count: item.count })} title={t("wordCount", { word: item.word, count: item.count })}
            style={{ left: item.x - item.width / 2, top: item.y - item.height / 2, width: item.width, height: item.height, fontSize: item.fontSize }}
            onClick={() => setSelected(item.word)} onFocus={() => setSelected(item.word)} onPointerDown={event => beginDrag(event, item)}
            onPointerMove={event => movePointer(event, item)} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
            onKeyDown={event => moveKey(event, item)}>
            <span className="word-cloud-text">{item.word}</span>
          </button>
        ))}
      </div>
      <div className="word-cloud-caption">
        <span role="status">{moveMode ? t("moveHint") : selectedWord ? t("wordCount", { word: selectedWord.word, count: selectedWord.count }) : t("sizeHint")}</span>
        <span>{t("visible", { shown: layout.items.length, total: words.length })}</span>
      </div>
    </div>
  );
}
