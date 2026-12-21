import type { PrintableTour } from "@/lib/explore/tourBook";
import { exploreCopy } from "./copy";
import { outdoorCopy } from "./outdoorCopy";
import "./bookCover.css";

export function bookCoverCopy(locale: string) {
  if (locale === "nb") return {
    cover: "Forside", qr: "QR-kode til guiden", open: "Åpne guiden", stopQr: "QR-koder ved postene",
    producer: "Produsent", optional: "Valgfritt, kun på utskriften", group: "Klasse", level: "Nivå",
  };
  if (locale === "pt") return {
    cover: "Capa", qr: "Código QR do guia", open: "Abra o guia", stopQr: "Códigos QR nos pontos",
    producer: "Autor", optional: "Opcional, só na impressão", group: "Turma", level: "Nível",
  };
  return {
    cover: "Cover", qr: "Guide QR code", open: "Open the guide", stopQr: "QR codes at each stop",
    producer: "Author", optional: "Optional, print only", group: "Class", level: "Level",
  };
}

export function BookCover({ book, level, pictures, qr, separate, producer }: {
  book: PrintableTour; level: string; pictures: boolean; qr?: string; separate: boolean; producer: string;
}) {
  const locale = book.language.split("-")[0];
  const ui = bookCoverCopy(locale);
  const labels = outdoorCopy(locale);
  const copy = exploreCopy(locale);
  const title = book.title.text || copy.untitled;
  const photo = separate && pictures && book.coverPhoto;
  return <header className={separate ? "book-cover" : "book-inline-intro"} data-long={book.introduction.text.length > 800}>
    <div className="book-front-heading">
      <div className="book-front-title">
        <div className="book-meta">321school · {labels.title}</div>
        <h2 lang={book.title.language} dir="auto" data-long={title.length > 60}>{title}</h2>
        <div className="book-details">
          {producer && <span>{ui.producer} <bdi>{producer}</bdi></span>}
          <span>{ui.level} {level}</span>
          <span>{book.stops.length} {book.stops.length === 1 ? labels.stop : labels.stops}</span>
        </div>
      </div>
      <div className="book-brand">
        <img src="/logo321ny.png" alt="321school" width={66} height={66} loading="eager" />
        321school.com
      </div>
    </div>
    <div className="book-student">
      <span>{labels.name}</span><span>{labels.date}</span><span>{ui.group}</span>
    </div>
    {photo && <img className="book-cover-photo" src={photo.source} alt={photo.alt} loading="eager" />}
    {(book.introduction.text || qr) && <div className="book-front-intro">
      {qr && <div className="book-cover-link">
        <img className="book-cover-qr" src={qr} alt={ui.qr} loading="eager" />
        <strong>{ui.open}</strong>
      </div>}
      {book.introduction.text && <>
        <h3>{copy.description}</h3>
        <p lang={book.introduction.language} dir="auto">{book.introduction.text}</p>
      </>}
    </div>}
  </header>;
}
