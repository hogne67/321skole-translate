# Grammatikk og rettskriving – samlet lokal eierprøve 4. desember 2026

Ansvarlig spor: Kartlegging og prøver. Produkteier ba om full lokal prøve med øvingsdata for 12 og 15 oppgaver, lagring, utskrift og Spaces-innlevering, og en forhåndsvisning til egen testing. Lokal levering; ingen push eller produksjonssetting.

## Grunnlag og forhåndsvisning

GitHub-master er verifisert og hentet som `2302fea53d663d980020504aa35318d29710883c`. Egen arbeidskopi/gren: `tmp/grammar-owner-e2e-20261204`, `codex/grammar-owner-e2e-20261204`. Felles plan og arbeidsregler er lest. Den delte hovedkopien med eksisterende endringer og tidligere prøveapper er bevart.

Den publiserte Parents-/landingsside-/mattekjeden fram til `c622b1ccc17b081c419e82eaae69f808d7ff6788` er tatt inn før grammatikkandidaten. Den nye grenens `45edb36f` har identisk Git-tre med `c622b1cc` (`b0314ecedeec68f8a862c825ea30f0b20bb8e9d3`). Deretter er den avgrensede grammatikkandidaten `22dd7fb` tatt inn uten konflikter. Prøvd appkode er **`aa2f2c29e785742116521d5a4d959f79a2d7d65b`**. Ingen apprettelse var nødvendig under denne prøven. Sluttcommit med rapporten følger leveransen.

Forhåndsvisning: **http://127.0.0.1:3136/nb/tools/grammar-tests**. Egen lokal demo `demo-grammar-owner-e2e-20261204`, Auth 9336, Firestore 8336 og Storage 9436; hub 4536 og egne øvrige porter. App og emulatorer er startet skjult og beholdes for eierprøven. KI-nøkkel er ikke lastet; bruk **Hent oppgaveark**. Lydarbeidet ligger fortsatt hos hoved-/lesesporet.

Normale, syntetiske lærere og elever bruker faktisk Firebase Auth-emulator og de uendrede regelkopiene. Innlogginger ligger bare i `tmp/local/private/LESMEG.md`; ingen passord eller token er ført i prosjektfilene. Produkteier har en egen elev **Din øvingselev**, som kan åpne begge arkene, men ikke har svart eller levert. Bruk elevkontoen i et privat nettleservindu ved siden av lærerøkten.

## Faktisk lærer- og elevflyt

| Kontroll | 12 oppgaver | 15 oppgaver |
| --- | --- | --- |
| Ferdigark og nivå | Og eller å, bokmål A2 | Verb, bokmål A2 |
| Hent og rediger | Tittel og første setning endret | Tittel endret |
| Lagre og gjenåpne | Bestått, endringene beholdt | Bestått, 15 oppgaver beholdt |
| Åpne fra Mitt innhold | Bestått via Åpne-knappen | Bestått via Åpne-knappen |
| Elevark og separat fasit | Én A4-side hver | To A4-sider hver |
| Deling til Øvingsrom – Grammatikk | Bestått | Bestått |
| Ordinær elevinnlevering | 11 riktige, 1 feil, 0 ubesvart | 14 riktige, 1 feil, 0 ubesvart |
| Automatisk resultat hos elev og lærer | 11/12 og 92 % | 14/15 og 93 % |
| Fasitforklaring | Skjult før retting, synlig etter | Skjult før retting, synlig etter |
| Oppgavestatus i dagens Space-visning | Levert | Levert |

En eldre lagret prøve med **10** oppgaver er også åpnet uten å bli omgjort til 12. Den tomme inngangen viser ingen oppgaver før eksplisitt henting, og 12 er standard. Alle prøvde ark har lydstøtte av.

Sluttprøven bruker vanlig lærerinnlogging, editoren, normal lagring og romdeling, en vanlig innlogget testelevs **Send til lærer**, og lærerens ordinære innleveringsside. Ingen av disse API-svarene er simulert. Før og etter utfylling var alle fasitforklaringer skjult. Etter innlevering var alle 12/15 forklaringer synlige, valgene låst og riktig/galt markert. Oppgavestatusen ble kontrollert i rommets vanlige elevvisning.

Uavhengig lesing av Firestore bekreftet private originalsett, romsnapshot med riktig antall og identiske oppgaver, status `submitted` samt korrekt poengsum i **både rommets innlevering og `spaceSubmissions`-indeksen**. Produkteiers egen elev hadde null innleveringer i begge oppgavene, også etter en egen normal innloggings-/åpningsprøve uten utfylling. Automattestene brukte andre øvingselever. Et udeltt utkast fra første oppsettsforsøk er arkivert; de to eierarkene og resultatene er beholdt.

Relevante avslag er prøvd: privat sett uten innlogging **401**, en annen lærers private lesing **404** og deling fra eier til den andre lærerens kontrollrom **403**. Ingen endring av tilgangskontroll.

## Utskrift og øvrige kontroller

- **60/60 målrettede regresjonstester** bestått: grammatikk, ferdigark, språk-/svarhint-/tegnsettingskontroll, utskrift og de bevarte matteendringenes svarretting. TypeScript bestått med exit 0. `git diff --check` bestått.
- Fire PDF-er er skrevet fra den faktiske utskriftsforhåndsvisningen. Pypdf bekrefter alle oppgavenumre og at Riktig svar bare finnes i fasitene. Poppler bekrefter A4, én side for 12-arkene og to sider for 15-arkene. **Alle seks sider** er rendret og visuelt kontrollert: ingen avkuttet tekst, ingen oppgave eller tilhørende svaralternativer delt uheldig over sidene, og ingen fasit i elevarket. 15-verbarket har oppgave 14–15 på side 2; fasiten har 13–15 på side 2. Dette er eksisterende lesbart oppsett, ikke et nytt kompakt ett-sidesoppsett.
- Ingen KI-genereringskall i nettleserprøven, ingen nye leverandørkall og ingen kjøring av lydmodellen. Sluttprøven hadde ingen nettleserkjøretidsfeil. Service Worker var bevisst blokkert i automattestens egne Chrome-kontekster.
- Miljøet er eksportert lokalt til `tmp/local/private/owner-ready`. Oppstartsskriptet kan importere denne kopien ved en senere lokal omstart. Det installeres ingen automatisk oppstartsjobb. App og emulatorer kjører fortsatt; en omstart/gjenoppretting er ikke prøvd, siden den ville avbrutt det klargjorte miljøet.

Prøven ble fullført i flere kjøringer på samme uendrede appkode. Første kompilering av innloggingssiden tok omtrent 109 sekunder. En tidlig kjører startet reload før lagret URL var ferdig oppdatert; en annen lette etter en lenke der Mitt innhold bruker Åpne-knapp. Begge testhjelperne ble rettet. En tidlig venting på innleveringsrespons tidsavbrøt; senere ordinær elevøkt og den avsluttende prøven med egen testelev ga begge vellykket innlevering uten appendring. Bare sluttkontrollene og faktisk lagrede resultater er brukt som akseptbevis. Tidligere avbrudd/logg er beholdt lokalt.

## Eierprøve, data og reversering

Produkteier kan nå logge inn som øvingslærer, åpne de to prøvde arkene fra Mitt innhold eller hente nye A2-ark, og dele til øvingsrommet. Din øvingselev har begge eksisterende ark ubesvart. De fire eksempel-PDF-ene ligger i `output/pdf`; innlogging og eventuelle eksportdata er private i `tmp/local/private`. Detaljerte mål-/testlogger, skjermbilder og testkjørere ligger i `tmp/local`, ikke i prosjektfilene.

Rolle/dataomfang: private syntetiske lærer-/elevkontoer, et øvingsrom og et separat kontrollrom, lokale private sett, romsnapshot og innleveringsindeks. Ingen ekte elevdata, aggregert elevprofil, migrering, endring av virkelige kontoer eller publisering. `grammar_test`, versjon 1, MCQ-felter, ordinære svar og serverretting beholdes. Støtten for 10/12/15 må følge alle lesere/rettere samlet.

Firestore-kildeblob **`e01955a6fb8666e46ba73b929a43f457b85dcbb1`** og Storage-kildeblob **`21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`** er uendret og kopiert til de separate emulatorene. Lokal kompatibilitetscommit **`33ca9c12`** beholder lesing av 12/15 og den publiserte kjeden fra `c622b1cc`. Gå ikke tilbake til bare `2302fea` etter at 12/15-sett finnes. En eventuell produksjonsreserve må avstemmes av hovedagenten; ingen reserve er aktivert her. Lokalt kan bare dette miljøets prosesser stoppes via referansene i `tmp/local/processes.json`, og de syntetiske dataene kan gjenopprettes fra den private eksporten. Ingen andre testmiljøer skal stoppes.

Lokal leveranse er klar til eierprøve. Produksjonsintegrering, KI-/lydaktivering, nye språk/nivåpakker og eventuell tettere utskrift er separate valg. Hovedagenten koordinerer neste produksjonssetting.
