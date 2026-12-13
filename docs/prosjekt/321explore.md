# 321explore

Generatorsporet har ansvar for lærerens turbygger. Hovedagenten samordner elevaktiviteten med Spaces, lyd og sikkerhet før integrering. Første leveranse tar utgangspunkt i verifisert GitHub-master `11f390cb`. Regelkildene ved dette grunnlaget er Firestore `e01955a6` og Storage `21498da8`.

## Første leveranse

Læreren åpner 321explore fra Verktøy, redigerer poster, plasserer kartnåler og kan legge inn tekst, bilde, lyd og gåter. Det er en felles modell for bygger og guidevisning. Turfilen har formatversjon 1 og kan åpnes igjen med mediene. Visningen har postliste og utskrift. Kartet hentes fra Kartverket ved aktiv åpning. Enhetens posisjon vises bare på enheten ved forespørsel. Piloten bruker øvingsinnhold. En nedlastet turfil kan leses av alle som får filen.

KI tar imot turtittel, språk og nivå fra verifiserte lærerkontoer og reserverer plass i den eksisterende tekstkvoten før kall til leverandøren. KI foreslår redigerbare poster. Læreren plasserer poster og kontrollerer sted og tekst. Turens redigeringsdata og medier ligger i nettleseren eller i den nedlastede turfilen. Kontodata og eksisterende kvotetelling brukes på serveren.

## Kontroll og retur

TypeScript, målrettet ESLint og to tester for turformatet bestod. Chrome med syntetisk lærer, elev og KI-respons dekket verktøykatalog, KI-forslag, redigering, rekkefølge, kartklikk, avvist GPS, lokal turfil med bilde og lyd, gjenåpning, utskriftsvisning og 320 px bredde. Uinnlogget forespørsel, elev fra en annen syntetisk skole og ugyldig språk ga henholdsvis 401, 403 og 400 før KI-kall. Nettleserprøven brukte lokale testfliser. En separat forespørsel til Kartverket svarte med PNG og CORS-header. Feltprøve og produksjonsbygg gjenstår.

Tilbakeføring skjer ved å reversere appcommiten på `codex/321explore-20261213`. Ingen Firebase-regelutrulling eller datamigrering inngår.

## Videre integrering

Koble til privat behandling av bilder og opptak, gjenbrukbar talesyntese og oversettelse under skolens innstillinger. Åpen visning og eventuell bruk fra 321guide.com bygger på godkjente, versjonerte visningskopier og avklares separat.

## Elevverksted i Spaces

Generatorsporet utvidet `2cd852d7` fra verifisert GitHub-master `11f390cb`. Læreren tildeler et turoppdrag fra rommet og kan legge ved en turfil med tekst og kartpunkter som eksempel. Eleven får en privat kladd med samme postredigering og visning, kan gjenåpne den og levere til læreren. Læreren kan åpne guiden, sende den tilbake for ny redigering eller dele den i det aktuelle rommet. Delingen kan trekkes tilbake. Revisjonskontroll avviser samtidige overskrivinger.

Oppdrag og manus ligger under `spaces/{spaceId}/exploreActivities`. Tilgang går gjennom serveren og Spaces sin eksisterende konto-, medlemskaps- og rollekontroll. Den delte visningen inneholder guideinnhold uten registrert elevnavn eller konto-ID. Opptak og bilder avvises i Space-oppdrag inntil beskyttet filflyt er integrert. Den vanlige romslettingen sjekker også Explore-innleveringer. Regelkildene er Firestore `e01955a6` og Storage `21498da8`.

I Chrome med syntetiske lærere og elever i to skoler bestod tildeling fra rommet, lærerens eksempelguide, kladd, gjenåpning, levering, deling, tilbakekalling og ny redigering. Verifiserte avslag for gjest, elev som prøver å tildele eller dele, andre rom og skoler, direkte Firestore-lesing, lesing av privat utkast, mediefiler, utdatert revisjon, skriving i lukket rom og romsletting med innlevering. Elevkode fikk tilgang bare med aktivt medlemskap og skolens tillatelse. Firebase-emulatoren brukte prosjektets Firestore-regler. Skrive- og delingsflyten er prøvd med syntetiske data. Rutiner for eksport og sletting av Explore-data per elev må avstemmes før skolebruk med elevdata.

Tilbakeføring skjer ved å reversere appcommiten for Spaces-leveransen. Fjern øvingsdata fra Firebase-emulatoren hvis de skal ryddes bort.
