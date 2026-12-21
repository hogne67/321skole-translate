import { Headphones, Route } from "lucide-react";
import type { PrintableTour } from "@/lib/explore/tourBook";
import { exploreCopy } from "./copy";
import { outdoorCopy } from "./outdoorCopy";
import "./bookCover.css";

export function bookCoverCopy(locale: string) {
  if (locale === "nb") return {
    cover: "Forside", qr: "QR-kode til guiden", open: "Åpne guiden",
    scan: "Skann QR-koden med mobilen for å følge turen.",
  };
  if (locale === "pt") return {
    cover: "Capa", qr: "Código QR do guia", open: "Abra o guia",
    scan: "Escaneie o código QR com o celular para acompanhar o roteiro.",
  };
  return {
    cover: "Cover", qr: "Guide QR code", open: "Open the guide",
    scan: "Scan the QR code with your phone to follow the tour.",
  };
}

export function BookCover({ book, level, pictures, qr }: {
  book: PrintableTour; level: string; pictures: boolean; qr?: string;
}) {
  const locale = book.language.split("-")[0];
  const ui = bookCoverCopy(locale);
  const labels = outdoorCopy(locale);
  const title = book.title.text || exploreCopy(locale).untitled;
  const photo = pictures && book.coverPhoto;
  return <header className="book-cover">
    <div className="book-meta">
      <Route size={22} aria-hidden />
      {labels.title}
      <span>{book.stops.length} {book.stops.length === 1 ? labels.stop : labels.stops} · {level}</span>
    </div>
    <h2 lang={book.title.language} dir="auto" data-long={title.length > 60}>{title}</h2>
    <div className="book-cover-art">
      {photo ? <img className="book-cover-photo" src={photo.source} alt={photo.alt} loading="eager" /> :
        <svg viewBox="0 0 480 160" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
          <path d="M30 124C118 124 80 37 162 37S240 120 313 120 360 40 450 40" strokeDasharray="6 8" />
          <circle cx="30" cy="124" r="10" fill="white" />
          <circle cx="162" cy="37" r="10" fill="white" />
          <circle cx="313" cy="120" r="10" fill="white" />
          <circle cx="450" cy="40" r="13" fill="white" />
          <circle cx="450" cy="40" r="5" fill="currentColor" />
        </svg>}
    </div>
    {qr && <div className="book-cover-link">
      <img className="book-cover-qr" src={qr} alt={ui.qr} loading="eager" />
      <div>
        <strong><Headphones size={21} aria-hidden />{ui.open}</strong>
        {ui.scan}
      </div>
    </div>}
  </header>;
}
