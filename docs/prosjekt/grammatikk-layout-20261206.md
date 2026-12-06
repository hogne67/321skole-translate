# Grammatikkøving – inngang og venstrekolonne, 6. desember 2026

Oppdrag fra produkteier: bruk samme kortdesign som øvrige verktøy, behold Beta, flytt «Bruk øvingen» til venstre kolonne som i mattegeneratorene, og fjern grammatikk fra Kartlegging og prøver. Ansvarlig spor: Kartlegging og prøver.

Grunnlag: GitHub-master verifisert som `8abb2fd053d21a414c4e0ad8a3d4f6e120b72e08`. Ren egen arbeidskopi `tmp/grammar-layout-20261206`, gren `codex/grammar-layout-20261206`. Appendring **`93dd34a1f60be5d168aa77c0e486dc49c95c242f`**. Ingen produksjonssetting eller endring av GitHub-master er utført i denne oppfølgingen.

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
