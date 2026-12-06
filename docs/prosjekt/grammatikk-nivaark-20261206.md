# Nivåtilpassede grammatikkark – lokal kandidat 6. desember 2026

Produkteier har godkjent en ryddigere venstrekolonne, nye valg fra A1 Start til B2 og ferdigark på alle disse nivåene. Ansvarlig spor: Kartlegging og prøver. Publisering inngår ikke i denne leveransen.

## Grunnlag og aksept

Egen arbeidskopi `tmp/grammar-levels-20261206`, gren `codex/grammar-levels-20261206`, opprettet fra verifisert GitHub-master **`9f343043445c930f036a037af757fdf7917a57d5`**. Den publiserte grammatikktilbakemeldingen er deretter bevart gjennom fast-forward til **`b6689dba42e337a231979a792e52e535195ffd57`**. Rotarbeidskopiens lokale endringer og tidligere eiermiljøer er ikke endret. **Appkandidat: `190aa3a5921d5092a8a58861e159871af68996ce`.**

- Forklaringen står over **Hent oppgaveark**. Tema for KI og **Lag med KI** følger etter henteknappen, som et eget valg. Ingen oppgaver vises før lærer velger en av handlingene.
- Nye ferdigark og KI-forespørsler tilbyr bare **A1 Start, A1, A2, B1 og B2**. Både grensesnittet og genereringsruten avgrenser nye nivåvalg.
- Alle fem emner har ferdigark på alle fem nivåer: Og eller å, Den eller det, Blandet ordvalg, Riktig form av verbet og Riktig form av substantivet. Hvert valg støtter 10, 12 og 15 oppgaver, med 12 som standard. Totalt 25 grunnsett / 75 antallsvarianter; blandet ordvalg gjenbruker de to ordvalgsbankene. De fire grunnemnene inneholder til sammen 300 setninger, hvorav 240 er nye.
- Språket går fra korte, konkrete hverdagssituasjoner på A1 Start til lengre setninger om samfunn og arbeidsliv på B2. Verbarbeidet utvides med blant annet sammensatte tider, modalverb og passiv. Nivået gjelder språket i øvingen; dette er ikke en standardisert nivåprøve eller dokumentasjon av elevens samlede nivå.
- Eldre C1-/C2-sett åpnes, redigeres og lagres med sitt opprinnelige nivå. Den lagrede formatkontrakten og listen `GRAMMAR_LEVELS` er uendret. I et åpent eldre sett vises nivået som «C1 – lagret sett» / «C2 – lagret sett»; det relabelleres ikke.
- **Bruk øvingen** beholder handlingene. Den gjentatte innledningen og den ekstra Mitt innhold-lenken er fjernet. Kort hjelp står rett ved deling: «Lagres automatisk i Mitt innhold ved deling.» Eksisterende automatisk lagring ved deling er bevart.

Under manuell innholdsgjennomgang ble substantivalternativer strammet inn for å unngå at gyldige stilvarianter blir markert feil. Språkrådets omtale av [enkel og dobbel bestemthet](https://sprakradet.no/klarsprak/sprak-i-lover-og-forskrifter/skriverad/rad-om-ordvalg-i-lover-og-forskrifter/ordformer-og-stiltrekk/) er brukt som underlag. Enkelte oppgaver har derfor to alternativer. A2-setningen og fasiten er bevart, mens seks oppgaver har tydeligere feilalternativer og forklaringer. Allerede lagrede ark endres ikke.

## Faktiske kontroller

**49/49** eksisterende og utvidede enhets-/renderingstester bestod etter siste innholdsendring: grammatikk, ferdigark, språkkontroll, tegnsetting, svarhint og utskrift. Alle 75 ferdigarkvarianter ble parset, kontrollert for antall og ulike oppgavesetninger og rettet med både riktige og ubesvarte svar. Før siste kjøring ble en feilaktig `react-server`-testbryter brukt på klientkomponenttester; disse feilet ved import av React-hooks. Korrekt klienttestkommando uten bryteren bestod alle 49. Dette var testoppsett, ingen apprettelse.

**3/3** nye rutetester bestod mot eget emulatorprosjekt `demo-grammar-levels-20261206`, Firestore 8336, syntetisk lærer og kontrollærer:

- Nye C1-/C2-genereringer avvises med 400 før modellkall og forbruk.
- Ferdigark på alle fem nivåer lagres og gjenåpnes gjennom de faktiske rutene uten generering.
- Eldre C1-/C2-ark kan endres og lagres uten nivåendring. Utdatert revisjon gir 409, en annen lærers private lesing gir 404.

HTTP mot eksterne tjenester og modellkall var blokkert i rutetesten. Prosjektets egne syntetiske testdokumenter ble ryddet etter kjøring; andre emulatorprosjekter ble bevart.

Vanlig lærerflate er prøvd i en separat nettleserøkt på **`http://127.0.0.1:3156/nb/tools/grammar-tests`**, med eksisterende lokal øvingslærer og Auth-/Firestore-/Storage-emulatorer. Hent er prøvd på alle fem nivåer med forskjellige emner. Ingen oppgaver åpnes ved første sidevisning, og ingen KI-genereringsforespørsler ble sendt. Eldre C1 og C2 ble opprettet som syntetiske lagrede eksempler, åpnet via `?edit=`, endret og lagret gjennom lærerflaten med nivå bevart. Ingen produksjonssett ble brukt.

A1 Start med 12 og B2 med 15 ble delt direkte til et eget syntetisk Space. Automatisk privat lagring, innhold og nivå i romoppgavens snapshot ble kontrollert. Mobilbredde 390 px hadde ingen horisontal overflyt. Ingen nettleserfeil ble registrert. Den ordinære elevinnleveringen er uendret og ikke kjørt på nytt i denne avgrensede nettleserprøven; automatisk retting og elev-/utskriftsrendering inngår i testpakken ovenfor.

Fire faktiske A4-PDF-er ble produsert fra appen og alle seks sidene rendret og visuelt kontrollert:

- A1 Start / 12: ett elevark og én separat fasitside.
- B2 / 15: to elevarksider og to separate fasitsider.
- Alle oppgaver og alternativer er med. Elevarkene inneholder ingen fasitforklaringer; fasiten har riktig alternativ og forklaring for hver oppgave. Ingen klipping eller oppsplitting av enkeltoppgaver ble observert. To sider for B2 beholdes med gjeldende utskriftsstil.

Full TypeScript-kontroll (`tsc --noEmit`) og målrettet ESLint bestod. React-gjennomgang av de to berørte komponentene kontrollerte etiketter, knapptyper, deaktivert tilstand ved arbeid/åpent sett, bevaring av utkast og eksisterende avbryt-handling. Detaljlogger, PDF-er, skjermbilder og syntetiske testdata ligger bare i arbeidskopiens lokale `tmp/local`, `tmp/pdfs` og `output/pdf`. Ingen innlogginger eller nøkler inngår i prosjektfilene.

## Data, reversering og neste leveranse

Lærer, syntetiske private innholdssett og et eget syntetisk Space er berørt. Ingen reelle elevdata, nye profiler, identitets-/medlemskapsendringer, felles oppgave-/innleveringsformat eller tilgangsendringer. Ingen leverandørgenerering eller lydkall er utført. Eksisterende KI-gransking, tilgang og forbrukskontroll er bevart; nye nivåvalg avgrenses før forbruk.

Appens uendrede regelkilder: Firestore **`e01955a6fb8666e46ba73b929a43f457b85dcbb1`**, Storage **`21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`**. Ingen Firebase-regler er publisert eller endret.

Eierprøven kan åpnes på port 3156 med samme lokale øvingslærer som tidligere. Lokal app og øvingsdata er beholdt. Åpne punkter: produkteiers vurdering av de nye setningene og eventuell senere godkjenning av publisering. Ferdigarkene er manuelt gjennomgått, men nivåplasseringen er ikke eksternt normert. KI-genereringens serveravgrensning er prøvd uten et nytt faktisk leverandørkall.

Tilbakeføring: reverser kandidatens appcommit for å gjenopprette tidligere venstrekolonne og ferdigbank. Alle nye ark bruker eksisterende versjon 1 og nivåer som forrige parser allerede støttet, så de kan fortsatt leses etter tilbakeføring. Ingen migrering. Før eventuell produksjonssetting må fersk master, aktiv appkilde og andre spor avstemmes; denne leveransen inneholder ingen push, domenebytte eller produksjonssetting.

## Godkjent publisering – klargjøring

Produkteier godkjente deretter publisering for egen liveprøve og samordning med hovedsporet. En separat utgivelseskopi `tmp/grammar-levels-release-20261206` ble opprettet fra ferskt verifisert GitHub-master **`c5269fb5643eec9d7a58d3f2d87865eba8f82474`**. De godkjente committene ble tatt inn som `d2ec8096` og `a1d99863` på grenen `codex/grammar-levels-release-20261206`, som er pushet. Sammenligning av hele app-, komponent- og lib-koden mot den lokalt prøvde kandidaten ga ingen forskjeller. Alle **49/49** regresjonstester bestod også i utgivelseskopien.

Første produksjonsbygg **`dpl_3qMB4enMvpPDnJDnbdPuYoRned9D`** ble bygget med eksplisitt `--skip-domain`; det fikk ingen alias. Tre beskyttede GET-er ga 200 med dette byggets ID. Mens det bygget, kom nyere master med skolevalg og fjerning av gamle guider. Derfor ble dette bygget ikke lagt live. CLI-arkivopplastingen viste bare arkivdelen i kildemanifestet; den ble ikke brukt som filvis innholdsbevis.

Fersk master **`d7f32989753fa9a9c6548eb61732e7cf11d967b2`** ble deretter slått inn uten konflikt, som **`f5817e391ea5a50f5495ac3ccd217eb7e5170d6e`**. Diffen fra denne masteren inneholder bare grammatikkleveransen og notatene. Den sammensatte kandidaten bestod på nytt **49/49** regresjonstester. Produksjonsbygget **`dpl_6Pp9EWJpGXuArwGqFj4sh2UDN3H3`**, URL `321skole-translate-o7ri3be3i-jan-hogne-christiansens-projects.vercel.app`, ble READY med `alias=[]`, ordinær kompilering og full TypeScript-kontroll.

Fire kildefiler i det delvise Vercel-manifestet har UID/SHA1 lik de faktiske lokale filene: `GrammarPracticeControls.tsx` **`eb790bfd2584675065e9775be650bf2036565708`**, `GrammarTestTool.tsx` **`3d5638707152d790001043a4244b91530b719aff`**, `catalog.ts` **`b3a3e606e191a6d25f5463025af71a8f53f52aeb`** og den bevarte `PupilAccessSettings.tsx` **`cf12f5b80b7aa270f65ff9321b1e0a041d62ae30`**. Manifestet utelot andre filer, som derfor ikke ble regnet som manglende. Ferdigbankens leverte tekst kontrolleres i kompilert Javascript.

Ved siste avlesning under klargjøringen var felles aktiv kilde **`d7f3298` / `dpl_HwpXpT4SBHPHNEEW5tmoM69LW51R`**. Dette er et kompatibelt returpunkt som fortsatt leser 10/12/15 og alle lagrede grammatikk-nivåer, også nye ark i eksisterende format. De tre produksjonsinnstillingene ble avlest som `READING_REALTIME_BOKMAL=true`, `LISTENING_REALTIME_BOKMAL=true` og `LISTENING_REALTIME_LANGUAGES=en,pt-BR`; ingen miljøinnstillinger er endret.

Hovedsporet er informert om revisjoner, ny master, kandidat og returpunkt. Publiseringens faktiske domene- og etterkontroll registreres nedenfor når den er utført. Ingen reelle elevdata, innloggede produksjonskontoer eller leverandørkall brukes i vår kontroll. Lokale eiermiljøer beholdes.

## Publisert og etterkontrollert

**Faktisk publisert appkilde: `f5817e391ea5a50f5495ac3ccd217eb7e5170d6e` / `dpl_6Pp9EWJpGXuArwGqFj4sh2UDN3H3`.** Før byttet ble 321school.com lest tilbake som forventet på `dpl_HwpXpT4SBHPHNEEW5tmoM69LW51R` / `d7f3298`. De tre lydinnstillingene var fortsatt uendret som oppgitt ovenfor. Hovedsporet fikk kilde, kontrollresultater, konkret byttevarsel og returpunkt før handlingen. Bare aliaset **321school.com** ble deretter flyttet, gjennom en eksplisitt aliasoperasjon. Ny tildeling ble lest tilbake fra både domenet og prosjektets aliasliste. De øvrige seks aliasene står på HwpXpT4SBHPHNEEW5tmoM69LW51R. Master er ikke flyttet av dette sporet.

Den beskyttede kontrollen bestod tre GET-er med 200 og riktig bygg-ID: grammatikk, Lytteprøver og Tallrekker. Grammatikkens leverte Javascript inneholder alle de 25 grunnsettenes **375 oppgaveforekomster ved 15-valget**, kontrollert mot de lokale bankene, samt de nye tekstene i venstrekolonnen og markeringen for eldre lagrede sett. Første tekstkontroll feilet fordi minifikatoren representerer norske bokstaver med `\\xNN`/`\\uNNNN`; etter korrekt tegnavlesning bestod kontrollen uten endring i appen. POST til generering og lagring uten appinnlogging ga forventet **401**, uten generering eller lagring.

Faktisk etterkontroll på det offentlige domenet bestod **åtte kontroller**: fem sider med 200 og riktig bygg-ID (grammatikk, Tools, Lytteprøver, Tallrekker og Tallinje), byteidentisk grammatikk-Javascript med den beskyttede kandidaten, samt de samme to forventede 401-avslagene. Første error-/fatal-oppslag for denne produksjonsrevisjonen i siste ti minutter hadde ingen treff. Dette er en innledende driftskontroll, ikke vedvarende overvåking.

Eksisterende C1-/C2-lagring, ordinær lærerflyt, faktisk lokal Spaces-deling og utskrift har bevisene fra den lokale prøven ovenfor; dette er ikke gjentatt med innloggede produksjonskontoer. Produkteier prøver ferdigarkene selv live. Ingen nye reelle elevoppgaver, innleveringer, KI- eller lydleverandørkall er opprettet i vår etterkontroll.

**Tilbakeføring for det avgrensede domenet:** sett 321school.com tilbake til **`dpl_HwpXpT4SBHPHNEEW5tmoM69LW51R` / `d7f32989753fa9a9c6548eb61732e7cf11d967b2`**. Det bevarer skolevalgene, guidefjerningen, smal grammatikktilbakemelding, automatisk deling og lesing av 10/12/15 samt A1 Start–C2. Nye lagrede ferdigark kan fortsatt leses; ferdigbank og nye valg i editoren går tilbake. Avstem nyere publiseringer før eventuell tilbakeføring. Firebase-kildeblobene er fortsatt Firestore e01955a6fb8666e46ba73b929a43f457b85dcbb1 og Storage 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c; ingen regler er publisert.

Hovedsporet har fått faktisk aktiv revisjon og returpunkt til neste integrering. Detaljerte bygge-, kilde-, beskyttede og offentlige kontroller ligger lokalt under utgivelseskopiens `tmp/release-checks`, utelukket fra opplasting. Den opprinnelige forhåndsvisningen på port 3156 og tidligere eiermiljøer er bevart.
