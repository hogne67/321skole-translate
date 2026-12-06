# Funksjoner og grafer

Ansvarlig spor og integrator: Mattegeneratorer. Produkteier bestilte fire oppgavetyper, tre nivåer, funksjonsmaskin som standard, utskrift, lagring, Space-deling og tydelig retting hos elev og lærer. Egen arbeidskopi `tmp/functions-generator-20261206`, gren `codex/functions-generator-20261206`, er opprettet fra GitHub-master `d7f32989753fa9a9c6548eb61732e7cf11d967b2`, verifisert mot origin. Den publiserte Vinkler-/grammatikk-kilden `508405a9020079fe66ca2196099a476763d7326a` er tatt inn før endringene. Andre arbeidskopier og lokale endringer er bevart. Ingen push eller publisering er bestilt i denne runden.

## Funksjon og akseptkriterier

- Funksjonsmaskin: finn manglende tall inn eller ut. Regel og regneoperasjoner vises i riktig rekkefølge. Standard er nivå 1 med visuell støtte og 10 oppgaver.
- Verditabell: beregn tre y-verdier fra en lineær regel.
- Graf: veksler mellom avlesning og plassering av tre punkter. Eleven kan velge punkt og trykke i koordinatsystemet eller skrive y-verdiene i merkede felt. De oppgitte x-verdiene beholdes. Linjen tegnes gjennom elevens punkter. Ved feil vises riktig linje stiplet etter retting.
- Finn regelen: fyll inn a og b i `y = a · x + b`. Tabellen har fire forskjellige x-verdier, inkludert 0. Høyeste nivå omfatter også startpris og pris per enhet.
- Nivå 1: én enkel regneoperasjon og ikke-negative heltall. Nivå 2: to steg, negative tall og fallende grafer. Nivå 3: halve tall, desimaltall og praktiske prissammenhenger. Blandede oppgaver må velges aktivt.
- Desimalkomma, desimalpunktum, vanlig minustegn og matematisk minustegn godtas. Hvert felt teller like mye innenfor sin oppgave. Riktige, delvis riktige, feil og ubesvarte oppgaver skilles i oppgavevisningen og sammendraget. Forklaring vurderes av læreren.
- Felt har egne navn, rød/grønn markering og skriftlig fasit etter retting. Elev og lærer bruker samme renderer og retter. Stort resultatsammendrag får fokus og rulles frem ved levering, med hensyn til redusert bevegelse.
- Papir: to kolonner, navnefelt på første ark, egne fortsettelsesark og separat valgfri fasit. Funksjonsmaskin 10/12 oppgaver på første/neste ark; tabell 8/10; graf og blandet 4/6; regel 6/8. Hele ark og eget antall støttes, opptil 60 oppgaver. Papirarket viser ikke digitale elevsvar eller rettingsmarkeringer.
- Eksisterende knapper og hjelpere brukes for lagring, gjenåpning med innstillinger, Mitt innhold, forhåndsvisning, utskrift og Space-deling. Egen type `functions_worksheet` / `math_functions` og svar `{values, working}`. Eksisterende oppgavekonvolutt, tilganger, elevidentitet og medlemskap er uendret. Integrering omfatter bare den nye typens registre, leser, renderer og retter; ingen migrering.
- Bokmål, engelsk og portugisisk, med eksisterende MathText-støtte for oversettelse og opplesing.

## Bekreftede kontroller

28/28 målrettede tester bestod samlet for Funksjoner, Vinkler og felles mattestøtte. En separat serverprøve av uinnlogget lagring bestod (1/1). Testene dekker alle kombinasjoner av oppgavetype, nivå og språk, kanonisk lagring/gjenåpning, progresjon, grafskala, feil og delvis uttelling, desimaltall, ugyldige ark, sidetelling, fortløpende nummerering, papir uten elevdata/fasit, elev-/lærersamsvar og korrekt Space-adapter. Full TypeScript-kontroll og ESLint for alle berørte kildefiler bestod. API- og klientkomponenter kompilerte i den lokale Next-appen.

En separat prøve mot ordinære lokale API-er og uendrede regler brukte syntetisk lærer, elev og en annen lærer. Det samme åtteoppgavearket ble generert, lagret privat, lest tilbake og delt til Space. Innstillinger og alle oppgaver var identiske. Eleven kunne lese romkopien, mens privat original ble avvist med 403. Elevadapteren kjente igjen Funksjoner og ikke Geometri. Grafkladd og forklaring ble lagret og lest tilbake. Innlevering ga 6 riktige, 1 delvis riktig, 0 feil og 1 ubesvart / 83 %. Eierlæreren kunne lese identiske svar og retting; annen lærer fikk 403. Uinnlogget lagring ga 401 og ugyldig ark ga 400. Eksisterende testoppgaver ble ikke overskrevet.

Prøven kjører i egen lokal app på 3145 og demo-emulatorer på Firestore 18388, Auth 19388 og Storage 19488, hub 14588. Prosjektet er `demo-math-feedback-20261205`; importgrunnlaget er tidligere verifisert syntetisk eksport fra Vinkler-prøven. Ingen reelle elevdata eller produksjonsnøkler er brukt. Detaljert, ikke-sporet bevis ligger i `tmp/functions-qa/space-result.json`, `space-flow.log`, server-/emulatorlogger og `tmp/tests-final.log`, `save-tests.log`, `typecheck-verified.log`, `lint-all-changed.log`.

## Åpne kontroller og tilbakeføring

Den manuelle nettleserprøven stoppet før utfylling: den innebygde nettleseren ble utilgjengelig etter verktøyomstart, og Edge ga `failed to activate captured window` også etter ny vindusbinding. Dette er en begrensning i testverktøyet, ikke bevis for en appfeil. Pekerplassering, faktisk fokus/rulling, full manuell lagre-/deleknappflyt og visuell PDF-eksport er derfor ikke bekreftet. Statisk rendering, feltnavn og statusmarkeringer er testet. Sidekapasitet og fortsettelsesstiler er implementert, men fysisk sidehøyde er ikke målt i nettleseren. Disse punktene må prøves visuelt før de regnes som bekreftet.

Det lokale prøveoppsettet med syntetiske data er bevart. Eksport fra hub 14588, kontrollert mot egne porter før eksport, ga OK og ligger i `tmp/functions-qa/private/verified-export-20261206`. Den egne appen og de egne emulatorprosessene er stoppet; andre prosesser er bevart. Midlertidige QA-ruter er flyttet ut av appen og bevart i QA-mappen. De, emulatorfiler, kontotilgang og logger inngår ikke i leveransen eller en senere produksjonsutgivelse. Regelkildene er Firestore `b2e74899` og Storage `87a78afb`; sist dokumenterte produksjonsregelutgivelser er `e01955a` / `21498da`. Ingen regel-, miljø- eller tilgangsendring er gjort.

Før publisering kan egen commit reverseres. Etter eventuell elevbruk må leser, renderer og retting for `functions_worksheet` bevares, slik at lagrede ark og elevsvar fortsatt kan åpnes. En senere publisering må avstemmes mot fersk master og aktiv domenekilde.
