# Sannsynlighet og tilfeldighet – lokal leveranse 6. desember 2026

Ansvarlig spor: Mattegeneratorer. Bestilling: fire oppgavetyper, tre nivåer, valgfri visuell støtte og samme utskrift, lagring, Space-deling og retting som eksisterende generatorer.

## Grunnlag og omfang

Egen arbeidskopi `tmp/probability-generator-20261206`, gren `codex/probability-generator-20261206`, opprettet fra verifisert GitHub-master `1f109f2b3334800ec659bb85cb1dac5c3f9f8478`. Allerede publisert mattepakke `c85212b79b39d2fcae6c3843e1303d242c3dfd7f` er bevart. Andre arbeidskopier og lokale endringer er ikke endret. Overlapp og ansvar for additiv registrering av `probability` ble meldt til hovedagenten etter AGENTS.md. Ingen endring i eksisterende innleveringsstruktur, identitet, medlemskap, Firebase-regler eller filtilgang.

- Vurder sannsynlighet, finn sannsynlighet, sammenlign sjanser og utforsk to forsøk. Blandet kan velges, men standard er «Finn sannsynligheten».
- Tre nivåer: enkle forsøk; flere utfall og sammenligning; sammensatte forsøk. To forsøk bruker mynt på nivå 1, terninger på nivå 2 og kuler med/uten tilbakelegging på nivå 3. Rekkefølgen er uttrykkelig oppgitt, og hver kule regnes som et eget utfall.
- Seks oppgaver med støtte er standard. Hele ark: 6/12/18 med støtte; 8/18/28 uten. Eget antall er mulig, opptil 60. Papirark har to kolonner, navn/dato/klasse og separat valgfri fasit.
- Brøk, desimaltall og prosent godtas. Likeverdige brøker sammenlignes eksakt; oppgitt avrunding til minst to desimaler godtas for desimaltall/prosent. To-forsøksoppgaver har to like vektede svarfelt.
- Visuell støtte har farge og tekst/symboler. Terningers ordnede utfall vises i tabell. Feilmarkering er både tekstlig og visuell og gjelder elev og lærer. Stor resultatsammendrag og automatisk fokus/rulling bruker eksisterende mønster.
- Bokmål, engelsk og portugisisk. Lagring er privat; editor, forhåndsvisning, utskrift, Mitt innhold, Space-lesere og lærers retting kjenner igjen den nye familien.

## Faktiske kontroller

- Installasjon fra egen låsefil med `npm ci --ignore-scripts`; ingen avhengigheter i andre arbeidskopier ble endret. En tidligere gjenbrukt kopi manglet den eksisterende lydavhengigheten `@breezystack/lamejs`; det ble løst med arbeidskopiens komplette installasjon.
- Full TypeScript-kontroll bestod. ESLint på de nye generatorfilene bestod. `git diff --check` bestod.
- 30 målrettede tester bestod: generator/API, alle kombinasjoner av oppgavetype/nivå/språk, eksakte sannsynligheter og to-forsøksutfall, likeverdige/avrundede svar, ugyldige innstillinger og lagrede data, sidetelling, skjult fasit, delvis uttelling, samsvarende elev-/lærermarkering og regresjon for Målestokk og Tallrekker.
- Den brede matteregresjonen ble stoppet for å begrense ressurskonkurranse; de første 112 testene hadde bestått. Den regnes ikke som en fullført samlet regresjon. Den målrettede prøven ovenfor ble fullført.
- Lokal API-prøve bestod med bevarte syntetiske kontoer i demo-Firebase: generering ga seks oppgaver, lagring var privat, gjenlest kilde og delt Space-kopi var identiske, eleven kunne lese oppgaven, kladd beholdt svarene uten autoresultat, levering beholdt alle svar og ga forventet 2 riktige / 2 delvis riktige / 1 feil / 1 ubesvart / 50 %. Eierlæreren kunne lese besvarelsen. Annen lærer ble avvist både ved lesing og forsøk på innlevering. Lagring uten innlogging ga 401 og ugyldig ark ga 400. [API-bevis](../../tmp/probability-qa/api-flow-result.json). Alle prøvens påstander fullførte; hjelpeprosessen ble avsluttet etterpå fordi Firestore holdt en åpen klientforbindelse.
- Appens uendrede regelkilder er Firestore `b2e74899` (SHA-256 `D50E51D471259A1B7C25FEF66245E9514A314F96FFA63C1E5AE576BC706F625E`) og Storage `87a78afb` (SHA-256 `C183BC8A9D0A5F56675D0C6EE93355455452E61D30380E70A331D76F4DA8931F`). Ingen regelutrulling eller kontroll av aktive produksjonsregler inngår i oppdraget.

## Åpent og lokalt testoppsett

Manuell nettleser-/PDF-prøve og faktisk knappflyt for lagring/deling/levering er **ikke bekreftet**. IAB kunne ikke opprette testfanen; forsøk på å binde en gammel feilfane ble avvist. Native nettleserkontroll ble deretter stoppet fordi verktøyet ikke kunne fastslå aktiv URL med tilstrekkelig sikkerhet. Ingen videre UI-inndata ble sendt etter stoppet. Ikke merk disse kontrollene som bestått ut fra komponent- eller API-tester.

Lokal adresse: `http://127.0.0.1:3141/nb/producer/math/probability`. Appen kjøres med testmiljøvariabler og separat lokal bootstrap som bare godtar demo-prosjektet `demo-math-feedback-20261205` på loopback. Ingen produksjonsnøkler er hentet, ingen KI-/lydkall er gjort og ingen reelle elevdata brukes. Midlertidige scripts, logger, eksport og automatisk Next-generert AGENTS.md er ikke del av leveransen. De ordinære app- og regelkildene er bevart.

Ingen push eller publisering er utført for generatoren. Ved eventuell reversering fjernes generatorens commit etter avstemming med nyere arbeid; bevar eksisterende mattepakke og lesestøtte for eventuelle lagrede sannsynlighetsark dersom generatoren tas i bruk.
