# Grammatikkøving – inngang og venstrekolonne, 6. desember 2026

Oppdrag fra produkteier: bruk samme kortdesign som øvrige verktøy, behold Beta, flytt «Bruk øvingen» til venstre kolonne som i mattegeneratorene, og fjern grammatikk fra Kartlegging og prøver. Ansvarlig spor: Kartlegging og prøver.

Grunnlag: GitHub-master verifisert som `8abb2fd053d21a414c4e0ad8a3d4f6e120b72e08`. Ren egen arbeidskopi `tmp/grammar-layout-20261206`, gren `codex/grammar-layout-20261206`. Appendring **`93dd34a1f60be5d168aa77c0e486dc49c95c242f`**. Den lokale klargjøringen endret ikke produksjon eller GitHub-master. Den senere godkjente publiseringen er dokumentert nedenfor.

## Ferdig endring

- Grammatikk og rettskriving ligger som ett vanlig kort i generatorrutenettet på `/tools`, med felles Beta-merke. Bokmål fremgår av beskrivelsen. Bokmål, engelsk og portugisisk plattformspråk bruker samme kortmal og eksisterende innloggingslenker. Feide- og selvstudiumskontroll er bevart.
- Grammatikkortet er fjernet fra Kartlegging og prøver, og redigeringen har tilbakevei til Ny oppgave. Direkte redigeringslenker er beholdt.
- «Bruk øvingen», lydvalg, lagring, deling, elevvisning og utskriftsknapp står i venstrekolonnen. På mobil følger de innstillingene før hovedfeltet.
- Utskriftsforhåndsvisningen åpnes i det brede hovedfeltet. Felles utskriftskomponent har en valgfri DOM-målflate; eksisterende lese-/lytteprøver som ikke oppgir den, bruker sin tidligere plassering. Utskriftens portal til dokumentets body og separat elevark/fasit er bevart. Elevforhåndsvisningen får fokus ved åpning.

## Faktiske kontroller

- 24 eksisterende grammatikk-/ferdigark-/svarhinttester og 8 eksisterende utskriftstester bestod: **32/32**. Ingen nye implementasjonsspeilende enhetstester er lagt til.
- Full lokal TypeScript-kontroll og ESLint på fire berørte TSX-filer bestod. React-sjekklisten er gjennomgått: stabile hooks, valgfri portal, fokus og eksisterende kontokontroller. Låsefilene samsvarer med de gjenbrukte lokale avhengighetenes prosjekt.
- Ordinær innlogging som syntetisk øvingslærer i egen nettleserøkt på port **3152** bestod. Brukerens tidligere fane og port 3136 er bevart. Første kompilering av innlogging tok 41 sekunder.
- Desktop 1440 px og mobil 390 px: ett standard Beta-kort, oppgaver først etter Hent, 12 som standard, handlinger i venstre kolonne, elevvisning/forklaringer etter retting, utskriftsknapp i sidekolonne og bred forhåndsvisning i hovedfeltet. Elevarket viser 12 oppgaver uten fasit; separat fasit viser 12 svar. Utskriftsroten blir synlig i nettleserens printmedie. Mobil har ingen horisontal rulling. Skjermbilder er visuelt kontrollert.
- Eldre lagret 10-sett åpnet via `?edit=`, og nytt 15-ark åpnet. Alle tre plattformspråk viste ett grammatikkort i Tools og ingen grammatikklenke i kartleggingsoversikten.
- Ingen KI-generering, nye øvingsark eller nye innleveringer i denne nettleserprøven. Normal innlogging oppdaterte syntetisk lærers siste-innloggingstid; den gamle testloggens generelle «no writes»-etikett er derfor for vid. Ingen nettleserkjøretidsfeil. Lagring og Spaces-innlevering er uendret fra tidligere fullførte eier-/produksjonsprøver og ble ikke levert på nytt i denne layoutprøven. Deling er korrekt låst før lagring.

## Data, versjoner og reversering

Rolle/dataomfang: syntetisk lærer i separat lokal app, lesing av tidligere øvingssett og arbeid med nye utkast i minnet. Ingen ekte kontoer eller elevdata, nye leverandørkall, datamigrering, identitets-/medlemskapsendring, filtilgang eller endring av felles oppgave-/innleveringsformat. Firestore-kildeblob `e01955a6fb8666e46ba73b929a43f457b85dcbb1` og Storage-kildeblob `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` er uendret; ingen regler er publisert.

Lokal forhåndsvisning: `http://127.0.0.1:3152/nb/tools`, med samme private øvingslærer som i tidligere eiermiljø. Detaljerte kjørere, logger og skjermbilder ligger i arbeidskopiens lokale `tmp/local`; ingen tilgangsopplysninger er kopiert inn i prosjektfilene. Den automatiske lokale Next-AGENTS-filen er beholdt usporet og inngår ikke i leveransen.

Reversering: reverser bare appcommitten ovenfor. Dette gjenoppretter tidligere innganger og plassering; lesing av 10/12/15, lagrede sett, lyd og retting fra master består. Integrering og eventuell ny produksjonssetting avstemmes med hovedsporet på fersk master og aktivt domenebygg.

## Godkjent publisering 6. desember

Produkteier godkjente etter lokal eierprøve publisering av disse justeringene. Ren publiseringskopi: `tmp/grammar-layout-release-20261206`, gren `codex/grammar-layout-release-20261206` (pushet). Den godkjente UI-diffen er identisk med den lokalt prøvde `93dd34a1`; publiseringskopiens tilsvarende appcommit er `158291dc`.

Hovedsporet samordnet samtidige utrullinger: Sannsynlighet fikk byttevinduet først. Første grammatikkbygg `aab56b9e` / `dpl_DquyNeSGB6xxVoFXm3ovAzN8NAPZ` bestod produksjonsbygg og tre beskyttede sidekontroller, men ble aldri tildelt 321school.com. Etter bekreftet publisering av Sannsynlighet ble aktiv kilde `063c45709fb55cb0f42523bbc0511ca0210bd962` bevart i sammensatt **`b1316e7e3f69e1dc667af583aa35988e1d8bc734`**. Diffen fra 063c4570 består bare av de åtte godkjente UI-/språkfilene og dette opprinnelige testnotatet; matematikk, lyd, API-er, grammatikkformat, innleveringsformat og regelkilder er identiske med den da aktive kilden.

Faktisk publisert bygg: **`dpl_29fyyeMZQKXFx1sf5iQp2wukF7jG`**, `321skole-translate-2yk32jdyd-jan-hogne-christiansens-projects.vercel.app`. Bare **321school.com** er flyttet. Ny tildeling er lest tilbake. GitHub-master var fortsatt verifisert som 8abb2fd0 og ble ikke endret av dette sporet; øvrige domener er beholdt til neste felles avstemming.

Den sammensatte kandidaten bestod:

- **43/43** målrettede tester: grammatikk, ferdigark, svarhint, utskrift og Sannsynlighet med genererings-API. Vercel-produksjonsbygget bestod kompilering og full TypeScript-kontroll.
- Alle ni kontrollpunktene i den ordinære syntetiske lærerprøven ble gjentatt på sammensatt kilde i egen app på port 3153: felles kortmal, aktivt valg før oppgaver vises, venstrekolonne, 12 oppgaver, eldre 10-sett, 15-sett, elevvisning/retting, bred elevark-/fasitvisning og 390 px mobil uten horisontal rulling. Alle tre plattformspråk ble kontrollert. Ingen KI-kall, nye øvingsark, nye innleveringer eller nettleserkjøretidsfeil. Første kjører startet før lokal server lyttet og fikk connection refused; gjentatt kjøring etter Ready bestod uten appendring.
- Fire sider og de tre berørte faktiske klientpakkene bestod i beskyttet produksjonsbygg. Klientpakkene bekreftet normal kortmal, venstrekolonne, bred målflate for utskriftsvisning og ingen grammatikklenke i kartleggingsoversikten.
- Etter domenebytte svarte seks publiserte innganger **200** med det nye bygg-ID-et: Tools, grammatikk, kartlegging, leseprøve, lytteprøve og Sannsynlighet. De tre faktiske klientpakkene ble kontrollert igjen på live-domenet. Uinnlogget POST til grammatikkens lagring og KI-generering svarte **401**. Ingen reelle brukere eller innleveringer ble opprettet i produksjon av denne prøven.
- Første error-/fatal-oppslag for bygget viste ingen oppføringer. Dette er en innledende driftskontroll, ikke langvarig overvåking.

Rett før byttet ble både domenet og produksjonsinnstillingene lest tilbake: `READING_REALTIME_BOKMAL=true`, `LISTENING_REALTIME_BOKMAL=true`, `LISTENING_REALTIME_LANGUAGES=en,pt-BR`. Ingen miljøvariabler eller Firebase-regler er endret. Regelkildene er fortsatt Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1` og Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`.

**Returpunkt:** Sannsynlighetskilde `063c4570` / **`dpl_F3TrNsKZS1v9tVPB6yL5ebqPkcdo`**. Dette beholder Sannsynlighet, alle lydspråk, de tidligere grammatikkfunksjonene og lesing av 10/12/15. Ved behov flyttes bare 321school.com til dette bygget etter fersk avstemming; første layoutbygg uten Sannsynlighet skal ikke brukes som returpunkt etter at den nye generatoren er tatt i bruk. Hovedsporet fikk sammensatt kilde og returbygg før byttet, og endelig status meldes etter kontroll. Detaljert lokal prøve og livebevis ligger i publiseringskopiens `tmp/local` og `tmp/release-checks`, utelukket fra opplasting.
