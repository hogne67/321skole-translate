# Live – lokalt designforslag 10. desember 2026

Oppdrag: oppfriske lærerens Live-inngang i modulbasert stil. Ansvarlig spor: Design og internasjonalisering. Isolert arbeidskopi `codex/live-design-20261210`, fra GitHub-master `11f390cb5e8a4b46fee964620d2b86438931226f`, kontrollert mot GitHub før oppstart. Kun lokal leveranse, ikke publisert. Studio inngår ikke.

## Resultat og akseptpunkter

- Kompakt topp med «Få hele klassen med.» og eksisterende felles elevinngang.
- Fire moduler: Livequiz, Ordsky, Avstemning og Bildeaktivitet. To kolonner på større skjermer og én på mobil. Kontrasterende farger og dekorativ, kodebasert grafikk.
- Valg åpner ett oppsett under modulene og flytter fokus dit. Lukking returnerer fokus til valget. Skjemaverdier bevares ved bytte.
- Tidtaker ligger som et mindre verktøy. Eksisterende oppstarts-, lagrings- og tilgangslogikk beholdes.
- Ny tekst bruker eksisterende next-intl-system på nb, en og pt. Bilder og illustrasjoner trenger ingen separate språkfiler.

## Faktisk kontroll

- ESLint på begge endrede TSX-filer: bestått. `git diff --check`: bestått.
- Nettleser i isolert `demo-live-design`: syntetisk lærer, ingen produksjonsdata eller produksjonsnøkler. Alle fem oppsett åpnet, ett synlig om gangen. Enter aktiverer valg. Lukkeknappen har skjermlesernavn også når teksten er skjult på mobil. Fokus returnerer til aktivitetsvalget.
- Ordskytekst bevart ved lukking/bytte. Tom instruksjon gir deaktivert start. Utfylt instruksjon startet ordsky: API 200, navigering til eksisterende vertsskjerm, videre innhenting av økten 200 i serverloggen. Ingen oppstart i produksjon.
- Uinnlogget POST til lokal ordskyoppstart: forventet 401.
- Skjermkontroll: vanlig skrivebordsbredde, 768 px, 390 px og 320 px. Norske, engelske og portugisiske tekster rendret. Ingen horisontal dokumentoverflyt i de målte mobil-/nettbrettvisningene. Lange ord i ordskygrafikken ble justert etter mobilkontrollen.
- Typekontroll: bestått for hele prosjektet med en midlertidig tsconfig som peker på den eksakte, allerede låste @breezystack/lamejs 1.2.7-pakken i en lokal testmappe. Første kjøring fant at denne pakken manglet i de gjenbrukte node_modules; ingen kildekode-, pakke- eller låsefilendring var nødvendig. Midlertidig konfigurasjon inngår ikke i leveransen.

Berørte roller/data: lærer/admin får ny inngang; eksisterende gjestemodus bruker samme presentasjon og eksisterende innloggingskrav. Ingen endringer i identitet, medlemskap, API-kontrakter eller Firebase-regler. App-grunnlag og begge regelfilene er fra revisjonen over; ingen regelversjon er utrullet.

Avgrensning: lokal designvurdering. Full oppstart av quiz, bildeopplasting, KI-generering, avstemning med deltakere og reelle elever er ikke prøvd på nytt; deres eksisterende kode er beholdt. Fast Hjelp-knapp følger dagens appskall. Ingen endringer i Studio eller annet lokalt arbeid.

Tilbakeføring: reverser kun leveransecommit i denne arbeidskopien. Ingenting er publisert, og ingen produksjonsdata trenger tilbakeføring. Lokale emulatorer og demooppsett er teststøtte og inngår ikke i commit.
