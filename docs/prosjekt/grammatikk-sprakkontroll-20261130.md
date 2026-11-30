# Språkkontroll i Grammatikk og rettskriving – lokal kandidat

Ansvarlig spor: Kartlegging og prøver. Oppdrag 30. november 2026: fange språkfeilene fra den forrige KI-prøven og beholde det godkjente oppsettet. Grunnlag: ferskt verifisert GitHub-master `e4ee950bcc4152530e50a16f9efb414409175851`, med lokal versjon 2 `34365a3` tatt inn som `1e7cf5b`. Egen arbeidskopi/gren `codex/grammar-language-review-20261130`. Ingen push eller produksjonssetting.

## Endring og aksept

- Lokale genereringsregler avviser feilaktig store bokstaver i vanlige bokmålsfunksjonsord, blant annet «FØr». Egennavn og forkortelser som iPad og NTNU rammes ikke av denne begrensede ordlisten.
- I verb-/substantivoppgaver avvises fasitformen dersom den står som et eget ord ellers i setningen. Vanlig gjentakelse av og/å eller den/det avvises ikke automatisk.
- KI-granskingen må godkjenne hele setningens ordstilling, rettskriving og fravær av svarhint som tre egne, obligatoriske sjekkpunkter. Ett negativt eller manglende punkt avviser utkastet selv om verbformen og fasiten er riktige.
- Granskeren må gjengi den nøyaktige setningen med fasit satt inn. En stille omskriving eller retting i granskerens svar godkjenner ikke den opprinnelige feilsetningen.
- Konkret tilbakemelding og forrige utkast brukes ved rettingsforsøket. Maksimalt to forsøk og 110 sekunders samlet tidsramme beholdes. Etter to feil returneres 422 uten oppgaver og uten forbruk av oppgavekvoten.

## Faktisk kontroll

- 31/31 regresjons-/grammatikk-/utskriftstester bestått, inkludert de faktiske eksemplene «FØr», gjentatt «sett» og feilplasseringen av «allerede». Positive motprøver dekker rettede setninger, naturlig adverbplassering etter objektet, egennavn/forkortelser og eksisterende ferdigark.
- 6/6 lokale rutetester bestått mot isolert Firestore-emulator med egen syntetisk testlærer og lokal modellstandin: retting før granskeren, ordstillingsavslag, manglende sjekkpunkter, stille omskriving, 422 etter to avslag og oppgavekvote bare ved godkjent resultat. Ingen felles emulatorinnhold tømmes. Testens egne profil-/kvotedokumenter fjernes etter prøven.
- Den nye KI-granskingen er prøvd mot det faktiske, syntetiske 12-oppgaversutkastet fra forrige versjon. På ca. 28,8 sekunder avviste granskeren ordstillingen i oppgave 1 og rettskrivingen i oppgave 5. Lokal kontroll avviste både oppgave 5 og den gjentatte fasitformen i oppgave 7. Hele det gamle utkastet blir dermed avvist. Granskeren alene overså svarhintet i oppgave 7; dette bekrefter behovet for den faste kontrollen. De ni øvrige oppgavene fikk positive sjekkpunkter og korrekt gjengitt full setning.
- Typekontroll og målrettet ESLint bestått. Nettleserprøven av lokal lærerflate bestod: ingen oppgaver før valg, et kontrollert 422-svar viser ingen utkast, og eksisterende ferdigark med 12 oppgaver samt lagrings-/utskriftsknapper fungerer. Nettleserens KI-feilsvar var en lokal testdobbel; selve reparasjonsruten er prøvd separat mot emulatoren.
- Detaljerte logger, syntetiske utkast og eventuelle senere prøver ligger kun i testmiljøets lokale rapportmappe; sluttcommit og endelig prøvestatus registreres ved levering.

### Én ny genereringsprøve etter uttrykkelig godkjenning

Produkteier ba 30. november hovedagenten sende dette sporet én ny prøve. Prøven ble kjørt mot apprevisjon `8650603c5ea62a841462bda8f8dc2821f1d62a8b` på port 3122 i en separat, skjult nettleserøkt som øvingslærer. Lærerfanen for produkteiers egen testing ble ikke navigert eller endret.

- Én faktisk POST til genereringsruten, med den ordinære genererings-/granskerflyten og eventuelle innebygde rettingsforsøk. Ingen flere genereringer er kjørt.
- HTTP 200 og automatisk godkjent ark: bokmål, B1, verb, 12 oppgaver. Temaet var en vanlig skolehverdag med oppdiktede personer. Målt fra knappen til svar: 65,2 sekunder. API-loggen oppga ca. 50 sekunder for ruten; dette er to ulike målepunkter. Antall interne leverandørkall er ikke instrumentert.
- Manuell gjennomgang: naturlig ordstilling i alle 12 setninger, ingen feil av typen «FØr» og ingen fasitform røpet ellers i oppgaveteksten. Alle 12 fasiter er entydige blant alternativene, og forklaringene støtter fasiten.
- Ett gjenværende tegnsettingsfunn: oppgave 6 mangler komma foran «ellers». Oppgaven er dermed automatisk godkjent, med et konkret manuelt forbedringspunkt. [Ordnetts kommaveiledning](https://ihs.ordnett.no/sprakverktoy/sprakvett/komma/) omtaler komma foran «ellers» ved uønsket følge. Arket er ikke omskrevet, lagret eller delt som del av denne prøven.

Konklusjon: den avtalte enkeltprøven er gjennomført og funksjonsflyten bestod. Den manuelle gjennomgangen viser fortsatt en tegnsettingsfeil som kontrollen overså. Dette registreres som videre kvalitetsarbeid, uten kodeendring eller ny generering i dette oppdraget.

Den lokale appen står på `http://127.0.0.1:3122/nb/tools/grammar-tests`. Den bruker det eksisterende syntetiske demo-miljøet fra versjon 2 på portene 9314/8314/9414. Tidligere forhåndsvisninger på 3118 og 3120 er bevart. Rolle/dataomfang: øvingslærer, genererte syntetiske setninger og lærerens lokale oppgavekvote. Eksisterende, godkjent KI-tilkobling brukes; ingen ekte elevdata inngår.

## Versjoner og reversering

Oppsett, MCQ-/`grammar_test`-format, 10/12/15-støtte, lagring, utskrift, Spaces og innlevering er uendret. Genereringskontrollene anvendes på KI-utkast, ikke på eksisterende lagrede sett eller lærerens egne redigeringer. Ingen migrering.

Firestore-blob `e01955a6fb8666e46ba73b929a43f457b85dcbb1` og Storage-blob `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` er uendret. Ingen identitets-, medlemskaps-, regel- eller tilgangsendringer. KI-granskingens interne svarformat er skjerpet; det lagrede oppgave-/innleveringsformatet er beholdt.

Språkkontrollcommitten kan reverseres til denne grenens foregående `1e7cf5b` (samme funksjon som lokal versjon 2 `34365a3`) med 12/15-lesestøtten beholdt. Ved eventuell senere produksjonsintegrering må hovedsporet bevare et kompatibelt tilbakeføringspunkt; `e4ee950` alene godtar bare 10. Eierprøve og integrerings-/produksjonsbeslutning gjenstår. Språklig KI-kontroll gir ingen garanti for at alle framtidige språkfeil oppdages.
