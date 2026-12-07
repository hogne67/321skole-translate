# Adjektiv – lokal klargjøring 7. desember 2026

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

## Godkjent utgivelse – beskyttet kandidat og kompatibel reserve

Produkteier godkjente deretter publisering av adjektivoppgavene. Ansvarlig spor er fortsatt Kartlegging og prøver, samordnet med hovedsporet. Ny ren utgivelseskopi `tmp/grammar-adjective-release-20261207` / `codex/grammar-adjective-release-20261207` ble opprettet fra ferskt verifisert GitHub-master `d7f32989`. Den bekreftede aktive kilden **`a97aa3f8d7f76bd0e1db7d401c5b1367076eafe2`** ble tatt inn med fast-forward før bare de tre adjektivcommittene ble lagt på. Dermed bevares Vinkler, Funksjoner, tidligere grammatikkark og den nyere felles elevvisningen. Lokale prøveartefakter og emulatorlogger er også eksplisitt utelukket fra Vercel-opplasting.

**Full kandidat:** `b619f118aad0499aaf04722bc9b7b2e201d510b6`, pushet utgivelsesgren. Produksjonsbygg **`dpl_98PF3USzRu6vuYwrtNTszXerTPFZ`**, URL `321skole-translate-94260exlb-jan-hogne-christiansens-projects.vercel.app`, er READY og bygget med `--skip-domain`. Hele grammatikkbiblioteket er identisk med den opprinnelige lokalt prøvde appkandidaten `f2768c89`. **54/54** regresjoner bestod igjen i utgivelseskopien; Vercels ordinære bygg og TypeScript-kontroll bestod.

**Kompatibel reserve:** `8b6c1825970742931e6ef9b2edc4edbfc5b37dbe`, gren `codex/grammar-adjective-reserve-20261207`, egen kopi `tmp/grammar-adjective-reserve-20261207`. Produksjonsbygg **`dpl_3UdWHpGGq8FnCeXZkQ5i7gMjvYZ3`**, URL `321skole-translate-k16r3jwh2-jan-hogne-christiansens-projects.vercel.app`, er READY og også bygget uten domenetildeling. Reserven beholder alle lesere, automatisk retting, lagring og deling for adjektiv, men skjuler emnet når nye ark velges. Et allerede åpnet adjektivsett viser fortsatt korrekt emne. Nye KI-adjektivforespørsler gir 503 før modellkall eller forbruk. Det er ikke en ny tilgangsregel; eksisterende ark og lagring fortsetter i samme kontrakt. Gamle faner kan fortsatt ha ferdigarkkoden i nettleseren.

Reserven bestod **56/56** enhets-/renderingstester, inkludert to konkrete kontroller av skjult nytt valg og korrekt visning av åpnet adjektivsett. **2/2** målrettede rutetester bekreftet lagring/gjenåpning av alle 15 nye nivå-/antallsvarianter samt pauset KI-opprettelse uten modell eller forbruk. Samme isolerte rutetestprosjekt ble brukt, uten eksterne kall.

Begge beskyttede bygg bestod fire sidekontroller med 200 og riktig bygg-ID: grammatikk, Lytteprøver, Funksjoner og Vinkler. Hver grammatikkpakke inneholder alle 30 grunnsett / 450 oppgaveforekomster ved 15-valget, kontrollert mot bankene, og de relevante meny-/hjelpetekstene. Uinnlogget generering og lagring ga 401. Ingen innloggede produksjonskontoer, innleveringer eller leverandørgenereringer inngikk.

Vanlig lærer-/elevflyt ble gjentatt på den sammensatte a97-baserte kilden i egen app **3170**, med egne syntetiske kontonavn og rom i det eksisterende demo-miljøet, uten å endre eierprøven på 3160. En e-postkollisjon ved første opprettelse ble løst ved å bruke egne adresser; et tidlig nettleserforsøk traff før appen lyttet og ble kjørt på nytt etter oppstart. Sluttprøven bestod alle fem nivåer, utskrift, direkte automatisk lagring/deling, gjenåpning, eldre C1/C2, ordinær innlevering/retter og lærerresultat for 12/15. Datakontrollen bekreftet igjen 10/12 og 13/15 med samme retting i begge lagringssteder. Alle seks nyproduserte PDF-sider ble rendret, og hver PNG var hash-identisk med den tidligere visuelt kontrollerte siden. Ingen nettleserfeil eller KI-kall i sluttprøven.

## Felles leserstøtte før eksponering

Mens byggene ble klargjort, fullførte hovedsporet fellesutrullingen av `a97aa3f8` til GitHub-master og alle sju alias på **`dpl_6aRC2xtTSkCspav4XzAnZYZVNtrV`**. Dette er samme appgrunnlag som kandidat og reserve.

En konkret avhengighet må håndteres før nye adjektivsett eksponeres: domenene deler lagrede ark og Spaces-data. A97-parseren avviser den nye fokusverdien. Elevvisningen viser da at grammatikkprøven ikke kan åpnes, og den ordinære innleveringsruten gir 503 for et ugyldig grammatikkgrunnlag. Et rent bytte bare på 321school.com ville derfor etterlate gamle lesere på de øvrige inngangene.

Hovedsporet anbefaler felles lesestøtte via GitHub-master først, slik at også senere bygg beholder kontrakten. Deretter kan full opprettelse av adjektivark eksponeres på 321school.com. Produkteier er bedt om denne avklaringen. **Ingen alias eller master er flyttet av Kartlegging og prøver på dette tidspunktet.** Begge konkrete bygg, prøver og kildegrener er klare. Ingen Firebase-regler eller miljøinnstillinger er endret.
