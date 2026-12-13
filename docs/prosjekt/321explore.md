# 321explore

Generatorsporet har ansvar for lærerens turbygger. Hovedagenten samordner elevaktiviteten med Spaces, lyd og sikkerhet før integrering. Første leveranse tar utgangspunkt i verifisert GitHub-master `11f390cb`. Regelkildene ved dette grunnlaget er Firestore `e01955a6` og Storage `21498da8`.

## Første leveranse

Læreren åpner 321explore fra Verktøy, redigerer poster, plasserer kartnåler og kan legge inn tekst, bilde, lyd og gåter. Det er en felles modell for bygger og guidevisning. Turfilen har formatversjon 1 og kan åpnes igjen med mediene. Visningen har postliste og utskrift. Kartet hentes fra Kartverket ved aktiv åpning. Enhetens posisjon vises bare på enheten ved forespørsel. Piloten bruker øvingsinnhold. En nedlastet turfil kan leses av alle som får filen.

KI tar imot turtittel, språk og nivå fra verifiserte lærerkontoer og reserverer plass i den eksisterende tekstkvoten før kall til leverandøren. KI foreslår redigerbare poster. Læreren plasserer poster og kontrollerer sted og tekst. Turens redigeringsdata og medier ligger i nettleseren eller i den nedlastede turfilen. Kontodata og eksisterende kvotetelling brukes på serveren.

## Kontroll og retur

TypeScript, målrettet ESLint og to tester for turformatet bestod. Chrome med syntetisk lærer, elev og KI-respons dekket verktøykatalog, KI-forslag, redigering, rekkefølge, kartklikk, avvist GPS, lokal turfil med bilde og lyd, gjenåpning, utskriftsvisning og 320 px bredde. Uinnlogget forespørsel, elev fra en annen syntetisk skole og ugyldig språk ga henholdsvis 401, 403 og 400 før KI-kall. Nettleserprøven brukte lokale testfliser. En separat forespørsel til Kartverket svarte med PNG og CORS-header. Feltprøve og produksjonsbygg gjenstår.

Tilbakeføring skjer ved å reversere appcommiten på `codex/321explore-20261213`. Ingen Firebase-regelutrulling eller datamigrering inngår.

## Neste integrering

Bygg elevens flyt fra tildeling til lærerens godkjenning med samme guidevisning. Bind lese- og filtilgang til skole, Space, oppgave og riktig elev. Test avslag mellom rom og skoler med syntetiske brukere. Koble til gjenbrukbar talesyntese og oversettelse under skolens innstillinger. Åpen visning og eventuell bruk fra 321guide.com bygger på godkjente, versjonerte visningskopier og avklares separat.
