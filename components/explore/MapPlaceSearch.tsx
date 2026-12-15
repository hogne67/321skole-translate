"use client";

import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from "react";
import { checkedPoint, type Point } from "@/lib/explore/guide";
import type { ExploreCopy } from "./copy";

type Result = { point: Point; name: string; context: string; priority?: number; kind: "place" | "address" };
type SearchRequest = { term: string; immediate: boolean };
type SearchResult = { matches: Result[]; error: boolean };

const BASE_URL = "https://ws.geonorge.no/";
const MIN_SEARCH_LENGTH = 3;
const EMPTY_RESULTS: SearchResult = { matches: [], error: false };

async function lookup<T>(path: string, term: string, signal: AbortSignal): Promise<T> {
  const parameters = new URLSearchParams({ sok: term, treffPerSide: "12" });
  const response = await fetch(BASE_URL + path + "?" + parameters, {
    signal, credentials: "omit", referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw new Error("Location search unavailable");
  return response.json();
}

async function findPlaces(term: string, signal: AbortSignal): Promise<Result[]> {
  const data = await lookup<{ navn?: Array<{
    skrivemåte?: string;
    navneobjekttype?: string;
    kommuner?: Array<{ kommunenavn?: string }>;
    representasjonspunkt?: { nord?: number; øst?: number };
  }> }>("stedsnavn/v1/navn", term + "*", signal);

  return (data.navn ?? []).flatMap(match => {
    const { nord, øst } = match.representasjonspunkt ?? {};
    const point = typeof nord === "number" && typeof øst === "number" ? checkedPoint(nord, øst) : null;
    if (!point || !match.skrivemåte) return [];
    const municipality = match.kommuner?.[0]?.kommunenavn;
    const context = [match.navneobjekttype, municipality !== match.skrivemåte && municipality].filter(Boolean).join(" · ");
    const priority = ["By", "Tettsted", "Bydel", "Idrettsanlegg"].includes(match.navneobjekttype ?? "") ? 2 : 0;
    return [{ point, name: match.skrivemåte, context, priority, kind: "place" }];
  });
}

async function findAddresses(term: string, signal: AbortSignal): Promise<Result[]> {
  const data = await lookup<{ adresser?: Array<{
    adressetekst?: string;
    poststed?: string;
    representasjonspunkt?: { lat?: number; lon?: number };
  }> }>("adresser/v1/sok", /\d/.test(term) ? term : term + "*", signal);

  return (data.adresser ?? []).flatMap(match => {
    const { lat, lon } = match.representasjonspunkt ?? {};
    const point = typeof lat === "number" && typeof lon === "number" ? checkedPoint(lat, lon) : null;
    return point && match.adressetekst
      ? [{ point, name: match.adressetekst, context: match.poststed ?? "", kind: "address" }]
      : [];
  });
}

function rank(matches: Result[], term: string) {
  const query = term.toLocaleLowerCase("nb");
  const hasNumber = /\d/.test(term);
  function score(match: Result) {
    const name = match.name.toLocaleLowerCase("nb");
    let value = match.priority ?? 0;
    if (name === query) value += 8;
    else if (name.startsWith(query)) value += 4;
    if (match.kind === "address" && hasNumber) value += 8;
    return value;
  }

  const unique = new Set<string>();
  return matches.sort((a, b) => score(b) - score(a)).filter(match => {
    const identity = [match.name, match.context, match.point.lat, match.point.lng].join("|");
    if (unique.has(identity)) return false;
    unique.add(identity);
    return true;
  }).slice(0, 8);
}

export default function MapPlaceSearch({ copy, onSelect }: {
  copy: ExploreCopy;
  onSelect: (point: Point, zoom: number) => void;
}) {
  const list = useId();
  const [query, setQuery] = useState("");
  const [request, setRequest] = useState<SearchRequest | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [composing, setComposing] = useState(false);
  const { matches, error } = result ?? EMPTY_RESULTS;
  const expanded = open && matches.length > 0;

  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    let timeout: number | undefined;
    let disposed = false;
    const timer = window.setTimeout(async () => {
      timeout = window.setTimeout(() => controller.abort(), 7000);
      const { term } = request;
      const lookups = [findPlaces(term, controller.signal)];
      if (term.length >= 4) lookups.push(findAddresses(term, controller.signal));
      const responses = await Promise.allSettled(lookups);
      window.clearTimeout(timeout);
      if (disposed) return;
      const found = responses.flatMap(response => response.status === "fulfilled" ? response.value : []);
      const totalFailure = responses.every(response => response.status === "rejected");
      setResult({ matches: rank(found, term), error: totalFailure || (found.length === 0 && controller.signal.aborted) });
    }, request.immediate ? 0 : 350);
    return () => {
      disposed = true;
      controller.abort();
      window.clearTimeout(timer);
      window.clearTimeout(timeout);
    };
  }, [request]);

  function begin(value: string, immediate = false) {
    const term = value.trim().replace(/\*/g, "").trim();
    setOpen(true);
    setActive(-1);
    setResult(null);
    setRequest(term.length >= MIN_SEARCH_LENGTH ? { term, immediate } : null);
  }

  function select(match: Result) {
    setQuery(match.name);
    setOpen(false);
    setRequest(null);
    setResult(null);
    setActive(-1);
    onSelect(match.point, match.kind === "address" ? 17 : 15);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (expanded && matches[active]) select(matches[active]);
    else if (matches.length > 0) setOpen(true);
    else begin(query, true);
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      setActive(-1);
      return;
    }
    if (!matches.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "ArrowDown" ? (active + 1) % matches.length
      : (active < 0 ? matches.length - 1 : (active - 1 + matches.length) % matches.length);
    setOpen(true);
    setActive(next);
    document.getElementById(list + "-" + next)?.scrollIntoView({ block: "nearest" });
  }

  return <div className="explore-map-search" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setOpen(false);
      setActive(-1);
    }
  }}>
    <form className="explore-actions" onSubmit={submit}>
      <label>{copy.placeSearch}<input type="search" role="combobox" maxLength={100} value={query}
        autoComplete="off" aria-autocomplete="list" aria-expanded={expanded} aria-controls={expanded ? list : undefined}
        aria-activedescendant={expanded && active >= 0 ? list + "-" + active : undefined}
        onChange={event => {
          setQuery(event.target.value);
          if (!composing) begin(event.target.value);
        }}
        onCompositionStart={() => { setComposing(true); setRequest(null); setResult(null); }} onCompositionEnd={event => {
          setComposing(false);
          begin(event.currentTarget.value);
        }} onKeyDown={keyDown} onFocus={() => setOpen(true)} /></label>
      <button type="submit" disabled={query.trim().length < MIN_SEARCH_LENGTH}>{copy.searchPlaces}</button>
    </form>
    {expanded && <ul className="explore-place-results" id={list} role="listbox" aria-label={copy.placeResults}>
      {matches.map((match, index) => <li key={index} id={list + "-" + index} role="option"
        aria-selected={active === index} onMouseDown={event => event.preventDefault()} onClick={() => select(match)}>
        <span>{match.name}</span>{match.context && <small>{match.context}</small>}
      </li>)}
    </ul>}
    <small role="status">{open && request && matches.length === 0
      ? result ? error ? copy.placeSearchError : copy.noPlaces : copy.searchingPlaces
      : copy.mapSearchSource}</small>
  </div>;
}
