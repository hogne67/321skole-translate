# Adjektiv – lokal klargjøring 7. desember 2026

Ansvarlig spor: Kartlegging og prøver. Produkteier har bedt om ferdigark fra A1 Start til B2, 12 oppgaver som standard, korte forklaringer og samme utskrift/Spaces-deling. Ingen publisering er bestilt.

Egen arbeidskopi `tmp/grammar-adjectives-20261207`, gren `codex/grammar-adjectives-20261207`, opprettet fra verifisert GitHub-master `d7f32989753fa9a9c6548eb61732e7cf11d967b2`. Gårsdagens publiserte grammatikkarbeid og notat er bevart gjennom fast-forward til `0f26694666943173eb6e5548d7e45bb108aebc2c`. Rotarbeidskopiens lokale arbeid er bevart.

## Forberedt innhold

`lib/grammarTests/adjectiveBank.ts` inneholder 75 egne bokmålssetninger, 15 per nivå. Antallvalgene 10/12/15 kan dermed gjenbrukes. A1 Start har korte konkrete setninger med kjønn og flertall. A1/A2 utvider med bestemt form, predikativ og andre vanlige bøyingsmønstre. B1/B2 har blant annet sammenligning og bestemt superlativ i lengre sammenhenger. Hvert punkt har en kort forklaring, to eller tre forskjellige alternativer og en grammatisk ramme for eventuell senere tematilpasning. Nivåplasseringen er ikke eksternt normert.

Setningene er skrevet for denne plattformen. [NTNUs oversikt over adjektiv](https://www.ntnu.edu/now2/4/grammatikk) og [LearnNoW2](https://www.ntnu.edu/learnnow2-hs/3/grammatikk/) er brukt til kontroll av bøyingsmønstre, ikke som oppgavebank. Tillatte variantformer brukes ikke som feilalternativer. Komparativ uten sammenligningsledd brukes ikke som feilalternativ der begge former kan passe.

Faktisk foreløpig datakontroll: 15 rader per nivå, 15 forskjellige oppgavesetninger per nivå, ulike svaralternativer og at alle grammatiske rammer finnes i setningene. En ramme med feil ordstilling i B1 ble justert til setningens faktiske ordstilling. Ingen modell- eller lydkall, kontoendringer eller elevdata er brukt. Dette er ikke en full flytprøve av adjektiv i appen.

## Integrering som gjenstår

Den eksisterende `GrammarFocus`-listen og oppgaveparseren har ikke adjektiv. Å merke oppgavene som substantiv eller et annet eksisterende emne vil være feil. Nytt emne må samordnes med hovedsporet før utvidelse av de felles leserne, slik AGENTS.md krever. Spørsmål om tillatelse til å sende samordningsmeldingen er stilt til produkteier; svar avventes. Foreløpig er ingen felles format-/leserfiler endret.

Etter avklaringen: koble til katalog/ferdigark, lærervisning, parser, eksisterende automatiske retter og ordvalg/forklaring i utskrift. Håndter også den eksisterende valgfrie KI-knappen slik at nytt emne aldri faller gjennom til substantivmål. Prøv de faktiske lagrings-, delings- og innleveringsrutene med øvingsdata, og elevark/separat fasit visuelt. Bevar alle eldre emner samt lagrede C1/C2-sett. Det ligger et lokalt utkast til aksepttester; de er ikke kjørt som beståtte appprøver før leserutvidelsen finnes.

Ved en senere produksjonssetting må returbygget også kunne lese lagrede adjektivsett. Tidligere bygg avviser ukjent fokusverdi selv om feltstruktur og versjon ellers beholdes. Ingen migrering eller produksjonssetting inngår nå.

Regelkilder er uendret: Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1` og Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`. Kun lokal kode og egne øvingssetninger. Den foreløpige dataleveransen kan reverseres ved å reversere bank-/notatcommitten; ingen lagrede adjektivsett finnes ennå.
