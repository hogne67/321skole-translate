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

## Lokal tegnsettingskandidat – oppfølging 30. november 2026

Ansvarlig spor: Kartlegging og prøver. Egen arbeidskopi/gren `codex/grammar-punctuation-review-20261130`, fra ferskt verifisert master `e4ee950bcc4152530e50a16f9efb414409175851` med språkkontrollen `8650603` og prøvenotatet `26091c3` som grunnlag. Baseline i denne grenen er `2b554eb151860a327c527f06000e3123c574e5c6` med identisk innhold fra den tidligere kandidaten. Sluttcommit registreres i leveransen og lokal rapport.

Tegnsetting er et eget, obligatorisk sjekkpunkt i hele-setningsgjennomgangen (`punctuationCorrect`). Det kreves også når alle øvrige sjekkpunkter er positive. Granskeren skal sjekke setningsgrenser, komma, avslutningstegn og anførselstegn i den nøyaktige utfylte setningen og forklaringen. Manglende eller negativt punkt utløser det eksisterende rettingsforsøket eller avvisning.

En avgrenset fast regel stopper den dokumenterte regresjonen «Vi må ___ til timen nå ellers blir vi forsinket.» selv om granskeren gir alle punktene positivt svar. Den krever en enkel utsagnssetning med pronomen og modalverb (`må`/`skal`/`bør`) foran en avsluttende følge med `ellers blir … forsinket` eller flertallsformen. Komma eller annet eksplisitt skilletegn hindrer treff. Spørsmål, sitater, innskutte/underordnede setninger og usikre prefikser klassifiseres ikke av denne regelen; de går til den ordinære granskingen. Dette er en regresjonssperre, ikke en generell kommaparser.

Faktiske lokale prøver:

- 38/38 grammatikk-, språk-, tegnsettings- og utskriftstester bestått. Den dokumenterte kommafeilen avvises; den nøyaktige motprøven med komma godtas. «Det går ellers bra», «Hvor ellers blir vi forsinket?» og siterte spørsmål avvises ikke av den faste regelen. Eksplisitte skilletegn, mellomrom/linjeskift og fravær av et obligatorisk sjekkpunkt er prøvd.
- 13/13 tester av genereringsruten med lokal modellstandin og isolert Firestore-emulator bestått. Kommafeil utløser retting før gransking. To fortsatt feilaktige forsøk gir 422 uten oppgaveark og uten oppgavekvotetrekk. Gyldig komma, ordinær adverbbruk og et sitert «Hvor ellers …?»-spørsmål passerer i ett forsøk. Et negativt tegnsettingspunkt for en annen setningsgrense utløser retting. En gammel gransking uten `punctuationCorrect` blir avvist.
- Testene bruker en egen syntetisk testlærer og bare dens midlertidige profil-/kvotedokumenter. Modellkall er erstattet lokalt, og HTTP-kall er blokkert i testprosessen. Ingen felles emulatorinnhold tømmes, og ingen leverandørkall eller nøkler brukes i dette oppdraget.
- Typekontroll (`tsc --noEmit`) og målrettet ESLint bestått, begge med exit 0. `git diff --check` bestått. Samlet 51 lokale tester bestått; ingen leverandørkall.

Begrensning: andre setningsmønstre og usikre tilfeller avhenger fortsatt av KI-granskeren. Den nye modellen/instruksen er ikke prøvd mot en ekstern leverandør i denne runden. Eksisterende ferdigark, manuelt redigerte/lagrede sett, ordlyd, MCQ-format, lagring, utskrift og Spaces er ikke endret. Antall 10/12/15, tidsrammen og antallet rettingsforsøk beholdes.

Lærerfanen og appen på 3122 står uendret på `26091c3` (appkode `8650603`). Kandidaten er ikke aktivert der. Det eksisterende øvingsmiljøet og tidligere arbeidskopier er bevart. Ingen ny appserver er startet. Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1` og Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` er uendret. Ingen identitets-, tilgangs-, medlemskaps- eller innleveringsendringer.

Tilbakeføring av tegnsettingsendringen til denne grenens `2b554eb` bevarer både den tidligere språkkontrollen og støtten for lagrede 12/15-sett. Ingen migrering er nødvendig. Ingen push eller produksjonssetting inngår.

## Én faktisk KI-prøve av tegnsettingskandidaten – 30. november 2026

Produkteier godkjente uttrykkelig én ny genereringsforespørsel med 12 syntetiske oppgaver. Ansvarlig spor: Kartlegging og prøver. Prøvd apprevisjon: `e6c37e33fe2be43fb3481421749c2431c5f86aa8`, fra det tidligere verifiserte mastergrunnlaget `e4ee950`. Appkoden var uendret. En separat lokal app på port 3124 og en egen skjult nettleserøkt brukte øvingslærer i det eksisterende demo-emulatormiljøet. Produkteiers lærerfane og app på 3122 ble ikke navigert, startet på nytt eller endret.

### Faktisk resultat

- Én POST til genereringsruten: bokmål, B1, verb, antall 12. Oppdiktet skolehverdag med en naturlig mulighet for en følge uttrykt med «ellers». HTTP **422**, etter **103,9 sekunder** målt fra knappetrykk til mottatt svar. Serverloggen oppga omtrent 99 sekunder for selve ruten. Ingen ny forespørsel ble kjørt etter avvisningen.
- Passiv observasjon av de virkelige leverandørsvarene viste fire leverandørkall innen samme forespørsel: utkast, gransking, innebygd rettingsforsøk og ny gransking. Begge interne utkast hadde 12 oppgaver; API-et returnerte bare en feilmelding, uten oppgaveark. Nettleserbildet bekrefter avvisningsmeldingen og tomt oppgaveområde.
- Begge virkelige granskinger brukte skjemaet med obligatorisk `punctuationCorrect`. Begge returnerte 12 utfylte setninger og `punctuationCorrect: true` for alle 12. Ingen tegnsettingsfeil ble rapportert. Komma foran følgeordet «ellers» i oppgave 1 og 6 stod der allerede i første utkast, og setningene ble beholdt i rettingsforsøket. Prøven bekrefter at den reelle tegnsettingskontrollen kjørte og vurderte disse korrekt tegnsatte eksemplene positivt. Den viser **ikke** faktisk oppdagelse eller retting av en manglende kommafeil; det beviset er fortsatt begrenset til de tidligere lokale regresjonsprøvene.
- Avvisningen kom fra `answerNotRevealed: false` på alle 12 oppgaver i begge granskinger. Alle øvrige åtte sjekkpunkter var positive. Første gransking begrunnet dette med at fasitord stod i forklaringene. Disse forklaringene inngår i lærer-/fasitvisningen og vises etter retting, ikke i elevens ubesvarte oppgaver; eksisterende digitale og papirtester dekker dette. Generatoren fjernet fasitordene fra forklaringene ved rettingsforsøket. Den andre granskingen satte likevel alle svarhintpunktene negativt, med begrunnelser om korrekt grammatikk og entydig fasit, uten å peke ut et konkret svarhint. Dette er et konkret funn om mulig feilavvisning og uklar avgrensning av granskerens svarhintkontroll. Det skal ikke rapporteres som et godkjent ark eller som en vellykket språk-reparasjon.

### Manuell gjennomgang og begrensninger

Begge interne 12-oppgaversutkast er gjennomgått manuelt med de kanoniske verbalternativene. Alle 12 verbfasiter er entydige blant de oppgitte formene; ingen fasitform står som eget ord et annet sted i selve oppgavesetningen. Ingen feil av typen «FØr» eller tidligere feilplassert «allerede» ble funnet. Kommaene i de to «ellers»-setningene var til stede fra starten, og leddsetningene i oppgave 3 og 11 hadde avsluttende komma. Forklaringene i andre utkast støtter de tilsiktede verbformene.

To språklige forbehold dokumenteres: første forklaring i oppgave 4 brukte feilformen «infinitivmerker»; andre utkast brukte «infinitivsmerket». Granskeren hadde likevel gitt positiv rettskrivingskontroll i første runde, så denne endringen kan ikke tilskrives en observert oppdagelse. Oppgave 12 har fortsatt en lite naturlig tids-/aspektkombinasjon med «har flyttet … siden i fjor». Den andre granskeren kommenterte ujevn idiomatikk, men satte alle språkfeltene positivt. Avvisningen gjør derfor ikke utkastet språklig feilfritt.

Testhjelperen lagret HTTP-status, tid og råsvar før den feilet i sin etterkontroll: den behandlet Playwrights `response.ok` som en verdi i stedet for å kalle `response.ok()`, og forsøkte dermed å lese oppgaver fra et 422-svar. Dette er en feil i den lokale testhjelperen etter at API-resultatet var mottatt, ikke et appkrasj. Avvisning er uavhengig bekreftet av lagret HTTP-svar, serverlogg og nettleserbilde. Ingen ny generering ble gjort for å gjenta eller reparere målingen.

Rolle/data: syntetisk øvingslærer og oppdiktede setninger; ingen ekte elevdata. Leverandørforbruk er påløpt for fire ordinære modellkall. Avvisningsgrenen når ikke oppgavekvotetrekket i rutekoden; kvotedokumentet er ikke sammenlignet før/etter i denne prøven. Ingen oppgaver ble lagret, skrevet ut, delt eller levert inn. Råutkast, granskinger og øktopplysninger ligger bare lokalt i testmiljøets private mappe; ingen nøkler eller innlogginger er skrevet i notatet.

Prøven er avsluttet med dette ene forsøket. Appkode, tilgang, lagrings-/innleveringsformat og Firebase-regler er uendret; Firestore- og Storage-versjonene er de samme som oppgitt ovenfor. Ingen ny kildekodetest er nødvendig for denne dokumentasjonsleveransen; tidligere 51 lokale tester gjelder fortsatt kandidaten, mens den faktiske KI-prøven **ble avvist**. Separat prøveapp står på `http://127.0.0.1:3124/nb/tools/grammar-tests`; tidligere eiermiljø på 3122 er bevart. Tilbakeføring av dette prøvenotatet er en ren dokumentasjonsrevert; tilbakeføring av appkandidaten beskrives ovenfor. Videre avgrensning av svarhintkontrollen og vurdering av setning 12 gjenstår som egne kodeoppgaver. Ingen push eller produksjonssetting.

## Avgrenset svarhintkontroll – lokal kodeoppfølging 30. november 2026

Ansvarlig spor: Kartlegging og prøver. GitHub-master er på nytt kontrollert til `e4ee950bcc4152530e50a16f9efb414409175851`. Egen arbeidskopi/gren `codex/grammar-visible-hints-20261130` bygger på denne med den avgrensede kandidaten `e6c37e3` og prøvenotatet `f37ff31`. Grunnlaget før rettelsen er `d4db90d` i den nye grenen, med identisk innhold som `f37ff31`. Sluttcommit oppgis i leveransen og lokal rapport.

### Endring

- Granskerens interne inndata skiller `studentVisible` (instruksjon, oppgavesetning og ordinære svaralternativer) fra `answerMaterial` (fasit og forklaring). Ingen endring av lagret oppgaveformat. Instruksen sier uttrykkelig at fasitforklaringen først vises etter retting og kan nevne riktig svar. Korrekt svar blant alternativene og nødvendig grammatisk kontekst er forventet.
- Det brede `answerNotRevealed`-feltet er erstattet med obligatorisk `visiblePromptHint`: `null` uten hint, ellers et konkret sitat og en forklaring på hvordan dette røper svaret. Et sitat som faktisk finnes i oppgaveteksten, prioriteres selv om det også står i fasitmaterialet. Det utløser retting eller avvisning i den eksisterende flyten.
- Et velformet hintutsagn der sitatet bare kan verifiseres i fasitforklaringen eller som et ordinært svaralternativ, faller bort som grunnlag for svarhint. Arket kan da godtas når alle øvrige sjekkpunkter består. Ukjent, manglende eller feilformatert belegg avvises som en ugyldig gransking. Det rapporteres ikke som et påvist synlig hint. Belegget sammenlignes som bokstavelig tekst med Unicode-ordgrenser; «å» midt i «på» og «spise» midt i «spisestedet» blir ikke treff.
- Faglig riktighet, rettskriving og tegnsetting i forklaringene er fortsatt obligatoriske kontroller. De faste sperrene mot gjentatt fasitform i verb-/substantivsetningen, «FØr» og den dokumenterte kommafeilen er beholdt. Eksakt gjengivelse av utfylt setning er fortsatt nødvendig; granskeren kan ikke godkjenne sin egen stille retting.

### Faktiske lokale tester

- **46/46** enhets-, regresjons-, elevvisnings- og utskriftstester bestått. Det nøyaktige første oppgave-/forklaringsparet fra den avviste ekte prøven er med. Prøvene dekker både korrekt avgrenset gransking og et simulert feilutsagn om hint bare i forklaringen/svaralternativet. Negative motprøver dekker konkrete synlige hint, ukjent/manglende/feilformatert belegg, falske delordtreff, uriktig faglig forklaring og språk-/tegnsettingsfeil. Tidligere grammatikk-, ferdigark- og utskriftsprøver er beholdt.
- **23/23** tester av den faktiske POST-ruten med lokale, simulerte modellsvar og isolert Firestore-emulator bestått. De to sentrale regresjonsprøvene sender en uriktig hintpåstand som siterer henholdsvis den korrekte fasitforklaringen og det ordinære alternativet «spist»: begge gir **HTTP 200, 12 oppgaver, uendret forklaring og fasit**, uten ekstra rettingsforsøk. En korrekt avgrenset gransking av samme eksempel gir også 200.
- Rutetesten viser konkret synlig hint → retting → 200, og fortsatt synlig hint etter begge forsøk → 422 uten oppgaveark eller oppgavekvotetrekk. Gjentatt fasitform stoppes fortsatt lokalt før gransking. En faglig feil forklaring gir 422 selv om hintfeltet er tomt. De eksisterende prøvene for feil ordstilling, rettskriving, manglende granskerfelt, komma og stille omskriving består fortsatt. Gyldige motprøver med «ellers» og sitert spørsmål består.
- Den faktiske elevkomponenten er rendret med 12 oppgaver både ubesvart, utfylt før retting og etter retting. Forklaringer og «Riktig svar» mangler i begge før-visningene, mens alternativet fortsatt finnes. Etter retting vises forklaring og 12 av 12 riktige. Elevark skjuler forklaringen; separat fasit viser den. Ingen endring i elevkomponenten var nødvendig. Den ordinære elevsiden sender fortsatt `submitted` til komponentens `showResults`; det er ikke kjørt en ny full Spaces-/nettleserinnlevering i denne avgrensede kodeprøven.
- TypeScript (`tsc --noEmit`), målrettet ESLint og `git diff --check` bestått. Samlet **69 lokale tester**. Ingen faktisk leverandørgenerering, ekstern KI-gransking eller andre modellkall inngår; testprosessen har en syntetisk nøkkel, erstatter modellkallene og blokkerer HTTP-fetch. Resultatene dokumenterer kontrakt og ruteflyt med testdobbel, ikke ny empirisk kvalitet hos leverandørmodellen.

Rolle/data: bare den særskilte syntetiske testlæreren `grammar-visible-hints-integration` og dens midlertidige profil-/kvotedokumenter i demo-emulatoren på 8314. Disse ble ryddet av testen, uten å tømme emulatoren eller endre andre øvingskontoer. Ingen ekte elevdata, nøkkel, innlogging eller rå granskersvar føres i prosjektfilen. Detaljerte logger er lokale i den nye arbeidskopien.

Appene og lærerfanene på 3122 og 3124 er bevart; kandidaten er ikke aktivert i dem og ingen ny appserver er startet. Lagring, 10/12/15, utskrift, Spaces, innlevering, tidsgrensen og antall rettingsforsøk er uendret. Firestore-blob `e01955a6fb8666e46ba73b929a43f457b85dcbb1` og Storage-blob `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` er uendret. Ingen identitets-, medlemskaps- eller tilgangsendring.

Tilbakeføring av den nye rettelsescommitten til `d4db90d` bevarer lesing av 12/15-sett og forrige språk-/tegnsettingskontroll. Det interne granskerskjemaet følger appkoden samlet; ingen lagrede sett må migreres. Åpent: en eventuell senere virkelig KI-prøve trenger eget oppdrag; setning 12 fra forrige ekte utkast er ikke endret i dette arbeidet. Granskeren kan fortsatt vurdere innhold feil selv med avgrenset kontrakt. Ingen push eller produksjonssetting.
