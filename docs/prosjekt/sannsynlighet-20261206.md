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

## Manuell Space-prøve 6. desember – fullført

Prøven startet på `b050fdf0` i det lokale utviklingsbygget med syntetisk lærer og kontoelev. Ingen produksjonsdata eller sikkerhetsinnstillinger ble endret.

1. Læreren genererte seks oppgaver med standardinnstillingene, visuell støtte på og fasit av, og åpnet utskriften. Samme ark ble lagret med «Lagre til mitt innhold».
2. «Mitt innhold» → «Rediger» åpnet samme seks oppgaver, med identisk oppgavetekst og bevarte innstillinger. «Del til Space» → «Del her» tildelte arket til det private øvingsrommet. [Bevis for lagring/gjenåpning/deling](../../tmp/probability-qa/manual-flow.json).
3. Eleven åpnet oppgaven fra sin oppgaveoversikt. Svarene `6/14`, `0%`, `1/3`, tomt, `4/7`, `1/2` og forklaringen ble skrevet i de faktiske feltene. «Lagre kladd» og sidegjenåpning beholdt alle 12 svar-/forklaringsfelt; automatisk retting var skjult.
4. «Send til lærer» ga forventet 3 riktige, 2 feil, 1 ubesvart og 50 %. `6/14` ble godkjent som `3/7`. Resultatregionen fikk fokus og ble rullet til ca. 96 px fra toppen; resultatverdiene hadde 30 px skrift ved den smale testvisningen. [Elevbevis](../../tmp/probability-qa/manual-student.json) · [skjermbilde](../../tmp/probability-qa/manual-student.jpg).
5. Læreren åpnet samme innlevering gjennom rommets «Se alle besvarelser» → «Åpne besvarelse». Alle svar og forklaringen samsvarte, feltene var skrivebeskyttet, og riktige/feil/ubesvarte oppgaver hadde identiske markeringer. [Lærerbevis](../../tmp/probability-qa/manual-teacher.json) · [skjermbilde](../../tmp/probability-qa/manual-teacher.jpg).
6. Et tidligere API-innsendt syntetisk ark med to forsøk ble også åpnet manuelt hos læreren. To oppgaver var delvis riktige med gul oppgaveramme, grønt riktig felt og rødt feil felt. Dette er en visningskontroll av den tidligere API-innleveringen, ikke en ny manuell elevlevering. [Bevis](../../tmp/probability-qa/manual-partial.json) · [skjermbilde](../../tmp/probability-qa/manual-partial.jpg).

Prøven avdekket manglende subtype-tekst i Mitt innhold. Teksten er lagt til i bokmål, engelsk og portugisisk. JSON-filene ble validert, og faktisk bokmålsvisning ble kontrollert etterpå: riktig oppgavenavn vises uten oversettelsesnøkkel. Ingen øvrig applikasjonskode måtte endres.

Hele emulatoroppsettet etter elevleveringen er eksportert til `tmp/probability-qa/private/manual-ui-export-20261206`. Eksporten og tidligere oppsett er bevart separat og inngår ikke i Git. Appens uendrede regelkilder er fortsatt Firestore `b2e74899` og Storage `87a78afb`.

## PDF-kontroll og lokalt testoppsett

**PDF-kontrollen er fortsatt åpen.** Læreren åpnet faktisk utskrift av seksoppgavearket uten fasit. Utskriftsdialogen krevde manuell håndtering, og produkteier bekreftet deretter at PDF-en var lagret og dialogen lukket. Filen finnes imidlertid ikke på den avtalte stien `tmp/probability-qa/sannsynlighet-6-uten-fasit.pdf`, og avgrenset søk i testmappen samt aktuelle standardmapper fant den ikke. Full filsti er etterspurt. Sidetall, sidefylling og fravær av fasit i den faktisk lagrede PDF-en skal ikke merkes som manuelt bekreftet før filen er funnet og gjengitt. De tidligere feilene i nettleserverktøyet er historikk; Space-knappflyten over ble fullført etter at kontrollen kunne gjenopptas.

Lokal adresse: `http://127.0.0.1:3141/nb/producer/math/probability`. Appen kjøres med testmiljøvariabler og separat lokal bootstrap som bare godtar demo-prosjektet `demo-math-feedback-20261205` på loopback. Ingen produksjonsnøkler er hentet, ingen KI-/lydkall er gjort og ingen reelle elevdata brukes. Midlertidige scripts, logger, eksport og automatisk Next-generert AGENTS.md er ikke del av leveransen. De ordinære app- og regelkildene er bevart.

## Brøkfelt og godkjent liveprøve

Produkteier har 6. desember bedt om brøk som standard, teller over nevner, egne valg for desimaltall og prosent, samt push og publisering på 321school.com for videre liveprøve. Den tidligere manuelle PDF-kontrollen er fortsatt ubekreftet; etter produkteiers nye prioritering er den ikke lenger et krav om lokal medvirkning før publisering.

Brøkfeltene har tydelige navn og numerisk mobiltastatur. Prosenttegnet står ved feltet. Valgt format lagres som et valgfritt presentasjonsfelt i sannsynlighetens eget svarobjekt; den eksisterende `value`-strengen og felles innleveringskonvolutt er bevart. Formatbytte endrer bare visningen, slik at eksempelvis `1/3` ikke blir avrundet i lagringen ved prosentvisning. Gamle desimal- og prosentsvar gjenkjennes. Fasit, riktig-svar-tilbakemelding og papirfelt viser oppstilt brøk. Ingen andre generatorers inndata er endret.

Implementering `ea4b96ce` er samlet med verifisert GitHub-master / aktiv produksjonskilde `8abb2fd0` i `c53f30fb`. Ny grammatikk, Spaces og Realtime-språk fra master er dermed bevart. Ansvarlig spor: Mattegeneratorer; integrator: samme spor. Identitet, medlemskap, Firebase-regler og filtilgang er uendret.

32 målrettede tester for sannsynlighet, tallrekker og målestokk bestod, samt ESLint på endrede TypeScript-filer. Testene omfatter gamle svar, uferdige brøker, ugyldige formater, bevaring av presisjon, retting, tre språk, papir uten svar og separat fasit. React-kontrollen bekreftet navngitte felter, tastaturbetjente formatknapper, eksisterende feilbeskrivelser og skrivebeskyttet lærervisning.

På det samlede lokale bygget ble en separat syntetisk oppgave `EDYid09QdkManetT1wkN` tildelt fra det samme tidligere kontrollerte seksoppgavearket. Tidligere oppsett/innleveringer er bevart. Elevens kladd beholdt `6/14`, prosent `0`, desimaltall `0,33`, `4/7` og uferdig `1/`. Etter gjenåpning ble siste brøk fullført til `1/3` og vist som prosent. Levering ga forventet **4 riktige, 1 feil, 1 ubesvart / 67 %**, inkludert godkjent likeverdig brøk. Alle felt ble skrivebeskyttet, feil viste riktig svar som oppstilt brøk, og resultatregionen fikk fokus og rullet til ca. 96 px fra toppen. Bevis: `tmp/probability-qa/fraction-student.json` og `fraction-scroll.json`.

Produksjonsbygg og etterkontroll registreres nedenfor. Returpunkt før publisering er `8abb2fd0` / `dpl_4vPZBrp3sqhMp2N6MDnwJ7a12qqj`. Ved tilbakeføring må eventuelle nyere leveranser avstemmes, og lagrede sannsynlighetsark bevares.

## Publisert 6. desember

Applikasjonskilde **`063c45709fb55cb0f42523bbc0511ca0210bd962`** er pushet til **`codex/probability-release-20261206`** og publisert på **321school.com** som **`dpl_F3TrNsKZS1v9tVPB6yL5ebqPkcdo`**. Det ordinære Vercel-kildebygget bestod kompilering, full TypeScript-kontroll og produksjonsbygg. Domenet ble avstemt med aktiv `8abb2fd0` umiddelbart før byttet og lest tilbake etterpå. De seks andre tildelingene og omdirigeringene ble bevart. Begge bokmålslydbryterne er videreført som true og språklisten som `en,pt-BR`. Ingen regler ble utrullet; appens regelkilder er Firestore `b2e74899` og Storage `87a78afb`, mens siste dokumenterte produksjonsutgivelse av reglene er henholdsvis `e01955a` og `21498da`.

Etter sammenslåingen bestod de samme 32 målrettede testene. Den manuelle syntetiske lærerprøven av den nye innleveringen viste identiske ni feltverdier, skrivebeskyttelse og markeringer som elevvisningen. Det samlede testoppsettet etter brøkprøven er eksportert separat til `tmp/probability-qa/private/fraction-ui-export-20261206`; eldre eksport og innleveringer er bevart.

**45 offentlige HTTP-kontroller bestod** etter domenebyttet: produsentruten på tre språk, publiserte JavaScript-komponenter for brøkfelt/formatvalg, alle fire oppgavetyper med seks spørsmål uten fasit på tre språk, ugyldige innstillinger (400) og manglende innlogging for lagring/elevlevering/KI-tilbakemelding (401). Første driftsoppslag hadde ingen error-/fatal-treff. En tidlig etterkontroll måtte korrigeres fordi Nexts skjulte fallback-tekst finnes i HTML-strømmen også ved HTTP 200, og fordi komponenten ligger i en delt chunk. Den korrigerte kontrollen verifiserte den faktiske rute-chunken og alle refererte skript; dette krevde ingen appendring. Bevis er bevart lokalt i `tmp/probability-qa/live-check.json`, `publication.json` og `fraction-teacher.json`.

Produkteier tester videre live på `/nb/producer/math/probability`. En faktisk lagret PDF er fortsatt ikke manuelt gjengitt og kontrollert. Papirfelter, sidetelling uten tom etterside, fravær av elevsvar/fasit når fasit er av, samt separat oppstilt fasit er automatisk kontrollert. Ingen reelle elevdata ble brukt i prøvene.
