# Adjektiv – lokal klargjøring 7. desember 2026

**Oppdatert 10. desember:** Produkteier har godkjent publisering. Adjektiv er nå åpnet på 321school.com i appkilde `0201759b7cdda8531305ff3d715ea856212a7a48`, bygg `dpl_HJ1sy7FX3wfRNsvS85gb3KmMJUoV`. Det opprinnelige lokale prøvenotatet nedenfor er historikk. Publisering og etterkontroll er beskrevet til slutt.

Ansvarlig spor: Kartlegging og prøver. Produkteier har bedt om ferdigark fra A1 Start til B2, 12 oppgaver som standard, korte forklaringer og samme utskrift/Spaces-deling. Ingen publisering er bestilt.

Egen arbeidskopi `tmp/grammar-adjectives-20261207`, gren `codex/grammar-adjectives-20261207`, opprettet fra verifisert GitHub-master `d7f32989753fa9a9c6548eb61732e7cf11d967b2`. Gårsdagens publiserte grammatikkarbeid og notat er bevart gjennom fast-forward til `0f26694666943173eb6e5548d7e45bb108aebc2c`. Rotarbeidskopiens lokale arbeid er bevart.

## Forberedt innhold

`lib/grammarTests/adjectiveBank.ts` inneholder 75 egne bokmålssetninger, 15 per nivå. Antallvalgene 10/12/15 kan dermed gjenbrukes. A1 Start har korte konkrete setninger med kjønn og flertall. A1/A2 utvider med bestemt form, predikativ og andre vanlige bøyingsmønstre. B1/B2 har blant annet sammenligning og bestemt superlativ i lengre sammenhenger. Hvert punkt har en kort forklaring, to eller tre forskjellige alternativer og en grammatisk ramme for eventuell senere tematilpasning. Nivåplasseringen er ikke eksternt normert.

Setningene er skrevet for denne plattformen. [NTNUs oversikt over adjektiv](https://www.ntnu.edu/now2/4/grammatikk) og [LearnNoW2](https://www.ntnu.edu/learnnow2-hs/3/grammatikk/) er brukt til kontroll av bøyingsmønstre, ikke som oppgavebank. Tillatte variantformer brukes ikke som feilalternativer. Komparativ uten sammenligningsledd brukes ikke som feilalternativ der begge former kan passe.

Faktisk foreløpig datakontroll: 15 rader per nivå, 15 forskjellige oppgavesetninger per nivå, ulike svaralternativer og at alle grammatiske rammer finnes i setningene. En ramme med feil ordstilling i B1 ble justert til setningens faktiske ordstilling. Ingen modell- eller lydkall, kontoendringer eller elevdata er brukt. Dette er ikke en full flytprøve av adjektiv i appen.

## Integrering og samordning

Produkteier godkjente deretter uttrykkelig samordning med hovedagenten og fullføring av den lokale versjonen. Hovedsporet fikk en avgrenset melding om ny `focus=adjective`, leser-/retteravhengigheter og Kartlegging og prøvers integreringsansvar før endringen. Ingen andre felt, versjonsnummer eller innleveringspayload er endret. **Ferdig lokal appkandidat: `f2768c89bfdc1f09a6c89c9f8be8138192d98d21`**, som inkluderer datacommit `eedf092e`.

Adjektiv finnes nå som «Riktig form av adjektivet» under Grammatikk. Ferdigark, parser, lagring, delingssnapshot, ordinær automatisk retting, oppgavebasert KI-tilbakemelding og utskrift bruker samme felles kontrakt. Standard er 12, med 10 og 15 som øvrige valg. Eldre emner og C1/C2 beholdes. Ingen oppgaver åpnes før Hent oppgaveark eller Lag med KI.

Den eksisterende valgfrie KI-knappen bruker egne adjektivmål, ikke substantivfallet i tidligere kode. Målene beholder kjønn, tall, bestemthet eller nødvendig sammenligningskontekst og fast fasit/alternativer. Generering og uavhengig gransking får eksplisitt adjektivkontroll. Den faste svarhintkontrollen gjelder også gjentatt adjektivfasit i elevens setning; forklaringen etter retting kan fortsatt nevne svaret. Ingen ny automatisk KI-utløser eller leverandørtilkobling er lagt til.

## Faktiske tester

**59/59 tester bestod** med biblioteksettet som matcher låsefilen: 54 enhets-/renderingstester og fem nye rutetester. Full `tsc --noEmit` og målrettet ESLint bestod. En første typekontroll fant manglende `@breezystack/lamejs` i rotarbeidskopiens eldre biblioteksett. Bare denne arbeidskopiens avhengighetskobling og app ble byttet til det eksisterende, komplette settet i `tmp/probability-generator-20261206/node_modules` (Next 16.4.6, React 19.3.1 og lamejs 1.2.7). Delte biblioteker ble ikke skrevet om. Den fullførte nettleserprøven ble kjørt på riktig sett.

- Alle 15 nye nivå-/antallsvarianter parset og rettet riktig for korrekte, feil og ubesvarte svar. De generelle testene dekker nå alle 90 ferdigarkvarianter. Separat sammenligning av de 75 eldre variantene mot tilstanden før endringen ga identisk innhold og fasit.
- Elevvisning har nedtrekk uten forklaringer før retting; etter retting vises forklaring per oppgave. Elevark og separat fasit beholder alle oppgavene. Valgfri tilbakemelding bruker korrekt adjektivemne og konkrete svar-/feil-/ubesvart-antall.
- Rutetesten brukte eget prosjekt `demo-grammar-adjective-routes-20261207` på Firestore-emulator 8360, syntetisk lærer/kontrollærer, blokkert ekstern HTTP og simulerte modellsvar. Alle fem nivåer og alle tre antall ble lagret/gjenåpnet gjennom de faktiske rutene. Fremmed privat lesing ga 404. Genereringsruten valgte adjektivmål og obligatorisk gransker. Gjentatt fasitform ble rettet før gransking, feil forklaring krevde faktisk retting av utkastet, og to negative tegnsettingsgranskinger ga 422 uten utkast eller forbruk. Kun dette rutetestprosjektets syntetiske dokumenter ble ryddet.

## Vanlig lærer- og elevflyt

Ny lokal app på **`http://127.0.0.1:3160/nb/tools/grammar-tests`**, demo-prosjekt `demo-grammar-adjectives-20261207`, Firestore 8360, Auth 9360 og Storage 9460. Firebase-reglene er kopiert uendret til øvingsmiljøet. Nye syntetiske kontoer og et eget øvings-Space brukes; tidligere miljøer og brukerens nettleserfane er ikke navigert eller endret. Første kompilering av innloggings- og mellomsidene tok rundt to minutter per side. Ferdig oppvarmet flyt er beholdt for eierprøven.

Den faktiske nettleserprøven bestod:

- Vanlig lærerinnlogging → tom arbeidsflate med 12 som standard → Grammatikk / Riktig form av adjektivet. Alle fem nivåer åpnet riktig nivåinnhold uten KI-kall.
- A1 Start / 12 og B2 / 15: direkte Del til Space lagret først privat, delte korrekt snapshot og kunne gjenåpnes som adjektiv i samme editor.
- Eldre lagrede C1- og C2-sett åpnet med opprinnelig nivå, uten relabellering.
- Ordinær elevinnlevering med én feil og én ubesvart per ark ga **10/12 (83 %)** og **13/15 (87 %)**. Forklaringene var skjult før innlevering og synlige etter retting; feltene ble låst ved innlevering. Lærerens ordinære innleveringsside viste resultatene.
- En separat databasekontroll bekreftet samme autoritative retting i både rommets innlevering og `spaceSubmissions`-indeksen, beregnet fra oppgavens eget snapshot og lagrede elevsvar.
- Uinnlogget privat lesing ga 401, annen lærers lesing ga 404 og deling til annen lærers rom ga 403. Ingen nettleserfeil eller KI-genereringsforespørsler i sluttprøven.

Fire faktiske A4-PDF-er ble laget med appens vanlige utskriftsknapp. Alle seks sider ble rendret og visuelt kontrollert: A1 Start / 12 gir ett elevark og én fasitside; B2 / 15 gir to elevarksider og to fasitsider. Alle oppgaver, alternativer og fasitforklaringer er med, uten klipping eller oppsplitting av enkeltoppgaver. Elevarkene viser ingen fasitforklaringer.

Detaljlogger, PDF-er, skjermbilder, syntetiske kontoer og resultater ligger bare lokalt under `tmp/local`, `tmp/pdfs` og `output/pdf`. Øvingslærerens innlogging er i lokal privat fil `tmp/local/private/teacher-access.txt`, ikke i prosjektfilene. App og emulatorer er beholdt for produkteiers prøve. Ingen faktiske KI-/lydleverandørkall, produksjonskontoer eller reelle elevdata er brukt.

## Videre integrering og reversering

Ved en senere produksjonssetting må returbygget også kunne lese lagrede adjektivsett. Tidligere bygg avviser ukjent fokusverdi selv om feltstruktur og versjon ellers beholdes. Ingen migrering eller produksjonssetting inngår nå.

Regelkilder er uendret: Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1` og Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`. Ingen endring av identitet, medlemskap, tilgangsmodell eller filregler. Berørte roller/data er de syntetiske lærerne, øvingseleven, private ark, Space-snapshot og ordinære innleveringer i demo-prosjektene. Ingen push eller produksjonssetting er utført.

Neste leveranse er produkteiers lokale prøve og hovedsporets senere avstemming mot nyere master/aktiv app, inkludert nyere felles elevvisning. Ingen faktisk leverandørgenerering er kjørt; de fem simulerte rutetestene bekrefter kontrollflyt, ikke kvaliteten på et nytt virkelig KI-svar. Nivåplasseringen av ferdigarkene bør vurderes av produkteier i vanlig bruk.

Lokal reversering kan stoppe kun denne appens/emulatorenes egne launchere og reversere integrerings-/bankcommittene. Bevar øvingsdata og leserstøtten hvis nye lokale adjektivsett skal åpnes igjen. Før en eventuell godkjent produksjonssetting må hovedsporet sikre en kompatibel returleser som også kjenner `adjective`; et eldre bygg som bare kjenner de fem tidligere emnene vil avvise nye lagrede adjektivsett. Ingen migrering er nødvendig for de eldre emnene.

## Publisering og etterkontroll 10. desember 2026

Ansvarlig spor er Kartlegging og prøver. Produkteier godkjente felles leserstøtte før åpning på bare 321school.com og samordning med hovedagenten. Felles leserstøtte var allerede innarbeidet på verifisert GitHub-master `11f390cb5e8a4b46fee964620d2b86438931226f` og publisert på de øvrige appadressene. En egen arbeidskopi fra denne masteren ble avstemt til hovedagentens bekreftede aktive kilde `76e9a95844086cc53cea3738e5b4bbe6cce5cbec`. Arbeidskopi: `tmp/grammar-adjective-open-20261210`, gren `codex/grammar-adjective-open-20261210`.

Appkandidaten `0201759b7cdda8531305ff3d715ea856212a7a48` åpner bare emnevalget og den eksisterende KI-ruten for nye adjektivark, med tilpassede tester. Ferdigbank, ordlyd, nivåer, oppgaveformat, delingssnapshot og innleveringsformat er uendret. Spaces, ordsky og Regnerekkefølge fra den aktive kilden følger med. Standard er 12 oppgaver, med 10 og 15 som øvrige valg; ferdigark dekker A1 Start, A1, A2, B1 og B2. Eldre C1-/C2-sett beholdes.

Kandidaten ble først bygget som et beskyttet produksjonsbygg uten domenetildeling. Disse eksisterende innstillingene ble uttrykkelig videreført ved både bygging og kjøring: `NEXT_PUBLIC_PRIVATE_PUPIL_CODE_ENABLED=true`, `NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED=true` og `NEXT_PUBLIC_PRIVATE_PUPIL_REMEMBER_BROWSER=true`. Runtime hadde også `PRIVATE_PUPIL_CODE_ENABLED=true`. Prosjektets globale miljø ble ikke endret. Rett før domenebyttet ble lydinnstillingene lest tilbake som `READING_REALTIME_BOKMAL=true`, `LISTENING_REALTIME_BOKMAL=true` og `LISTENING_REALTIME_LANGUAGES=en,pt-BR`.

### Faktisk prøve av utgivelsen

- **56/56 enhets- og visningstester**, fem rutetester og målrettet ESLint bestod. Cloud-byggets TypeScript og produksjonskompilering bestod. Første rutekjøring kunne ikke nå lokal emulator fra sandkassen; ny kjøring med lokal nettverkstilgang bestod. Ingen kode ble endret for å omgå tilgangskontroll.
- Rutetestene brukte bare egne syntetiske læreridentiteter og demo-prosjektet `demo-grammar-adjective-routes-20261207`. Alle 15 nivå-/antallsvarianter ble lagret og gjenåpnet gjennom de ordinære rutene; annen lærers private lesing ga 404. Simulerte KI-svar bekreftet mål, uavhengig gransking, retting av gjentatt fasitform og feil forklaring, samt avvisning etter to negative tegnsettingsgranskinger. Ingen faktisk leverandørforespørsel ble kjørt.
- Beskyttet kandidat: seks innganger svarte 200 med riktig bygg, og alle 450 setningsforekomster i 30 nivå-/emneark med 15 oppgaver ble funnet i den serverte grammatikkpakken. Fire varianter av elevinngangen hadde de forventede feltene. Uinnlogget generering og lagring ga 401.
- Etter byttet: grammatikk, Verktøy, lytteprøver, Funksjoner, Vinkler og Regnerekkefølge svarte 200 med den nye bygg-ID-en. Den offentlige grammatikkpakken var byteidentisk med den beskyttede kandidaten; SHA-256 `04f33790c20527299b9642d65fd67b0cbce4bd633441d1c450d7c4c8da774a72`. Uinnlogget generering og lagring ga fortsatt 401.
- Den eksisterende nettleserprøven av felleskode, kontoinngang, eldre romkode/elevkode og retur til Mine spaces bestod på 390 og 1440 piksler både før og etter domenebyttet. Den brukte oppdiktet romkode, bare GET/HEAD og blokkerte API-kall. Ingen produksjonsinnlogging eller innlevering ble laget.
- Publiserte parser- og rettemoduler ble lastet ned og kjørt isolert lokalt med syntetiske adjektivark: fem nye nivåer og eldre C1/C2, både 12 og 15 oppgaver, én feil og én ubesvart. Alle 14 tilfeller per undersøkte appinngang ga forventet resultat. Dette prøver den faktisk serverte leser-/retterkoden, ikke en ny produksjonsinnlevering. Den ordinære lærer-/elevflyten med utskrift og Spaces er dokumentert i den tidligere lokale prøven ovenfor.
- Bare domenetildelingen for 321school.com ble endret. De seks øvrige registrerte appadressene beholdt byggene sine. Videresendinger betyr at www.321school.com og 321skole.no følger den kanoniske 321school.com-adressen. Brasilianske adresser beholdt `dpl_9azBMwUmpWvT3vAo7A35Rc6dJqre` og bestod de samme syntetiske leserprøvene. `www.321skole.no/nb/tools/grammar-tests` videresendte til `321school.com/nb` allerede før byttet og prøvde dermed ikke grammatikkmodulen via akkurat denne stien. Dette eksisterende rutepunktet er meldt til hovedagenten, uten endring i denne leveransen.
- Første driftskontroll for det nye bygget viste ingen `error`/`fatal` i et ti minutters søkevindu. Ingen faktiske elevdata, produksjonskontoer eller KI-/lydleverandørkall ble brukt av prøven.

### Aktiv versjon, regler og returpunkt

Fersk avlesning etter byttet bekreftet `321school.com` på **`dpl_HJ1sy7FX3wfRNsvS85gb3KmMJUoV` / `0201759b7cdda8531305ff3d715ea856212a7a48`**. GitHub-master og øvrige domenetildelinger ble ikke flyttet av dette sporet. Hovedagenten fikk eksakt revisjon, resultat, eksisterende rutepunkt og melding om avsluttet byttevindu.

Kompatibelt returbygg er **`dpl_5w3yYNqz8SNxuKR4XRj81xQ1Yh1d` / `76e9a95844086cc53cea3738e5b4bbe6cce5cbec`**. Det har samme bank, leser og retting for adjektiv samt 10/12/15 oppgaver, men holder ny adjektivopprettelse stengt. Tilbakeføring av bare 321school.com til dette bygget bevarer nye lagrede ark og den siste Spaces-/kodeflyten. Ingen migrering trengs.

Appens regelkilder er uendret fra det aktive grunnlaget: Firestore `20c45115b2e7d51ded32d72798d5afde5bf5c77e`, Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`. Ingen Firebase-regler ble publisert; dette er kildeblobene, ikke en ny uavhengig avlesning av utrullede regler. Berørte roller og data i testene er syntetisk lærer/kontrollærer og egne demo-ark. Lokale detaljlogger og kontrollskript ligger i arbeidskopiens `tmp/release-checks` og er utelatt fra appopplastingen. En virkelig ny KI-generering og en ny innlogget produksjonsinnlevering inngår ikke i denne etterkontrollen. Produkteier tester nivåark, utskrift og Spaces videre live.
