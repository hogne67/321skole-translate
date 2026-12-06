# Automatisk lagring før Space-deling – grammatikk, 6. desember 2026

Produkteier påpekte at grammatikk krevde separat lagring før deling, mens matte lagrer automatisk. Kartlegging og prøver har tilpasset klientflyten til samme prinsipp.

## Kilde og omfang

GitHub-master ble verifisert som `8abb2fd053d21a414c4e0ad8a3d4f6e120b72e08`. Egen ren arbeidskopi `tmp/grammar-share-20261206`, gren `codex/grammar-share-20261206`, ble opprettet derfra og spolt frem til den publiserte samlekilden med dokumentasjon `b0eed8c8` (utplassert appkilde b1316e7e). Den avgrensede appcommitten er **`d8c05ebc5863be58c0bfd3af4ff4a6e6de9b2ea1`** og endrer bare `GrammarTestTool.tsx`.

- Del til Space er aktiv for gyldige, også ulagrede, øvinger.
- Nye/endrede øvinger lagres privat gjennom eksisterende endepunkt før romvalget åpnes. Endringer på et lagret sett bruker samme ID og eksisterende revisjonskontroll.
- Et uendret lagret sett åpner romvalget direkte uten ny lagring. Separat Lagre i Mitt innhold består.
- Lagringsfeil og avbryt åpner ikke romvalget; utkastet beholdes. Eksisterende vern mot samtidige kall beholdes. Hjelpeteksten forklarer automatisk lagring ved trykk på Del til Space.

## Faktisk prøve

32 eksisterende tester for grammatikk, ferdigark, svarhint og elevark/fasit bestod. Full TypeScript-kontroll og ESLint på den endrede komponenten bestod. React-gjennomgangen bekreftet eksisterende avbryt-/kontobyttevern, låsing ved pågående arbeid og bruk av eksisterende lagrings- og romvelgerflyt. Ingen ny enhetstest som speiler implementasjonen ble lagt til.

Egen lokal app på **3154**, syntetisk lærer og separat øvingsrom i demo-miljøet ble brukt til ni faktiske nettleserkontroller:

1. Direkte deling av nytt 12-sett lagret privat innhold, egne tekstendringer og lydvalg før romvalget åpnet. Lukking av romvalget beholdt den lagrede øvingen.
2. Nytt trykk på Del til Space uten endringer sendte ingen ny lagringsforespørsel. Ordinær deling opprettet et romsnapshot med identiske oppgaver.
3. Egen endring av tittel, første setning og lydvalg ble lagret på samme ID med ny revisjon før deling. Neste romsnapshot samsvarte med de nye oppgavene. Første snapshot ble bevart uendret.
4. Separat manuell lagring av 15-sett og påfølgende deling fungerte uten overflødig lagring.
5. Ugyldig oppgave blokkerte delingsknappen. Simulert 503 ved lagring beholdt lokale endringer og åpnet ikke romvalget; serverens tidligere lagrede tittel var bevart.
6. To raske klikk ga én lagringsforespørsel. Avbryt under en kontrollert forsinkelse stoppet åpning av romvalget og gjorde knappen tilgjengelig igjen.
7. Mobil ved 390 px hadde ingen horisontal rulling. Skjermbildet er visuelt kontrollert.
8. Ordinært forsøk på deling til en annen lærers kontrollrom ga 403; uinnlogget lagring ga 401.
9. Ingen nettleserkjøretidsfeil eller KI-/lydkall. Det ble laget to nye syntetiske private øvingsark og to romsnapshot; ingen ekte data ble brukt. Normal innlogging oppdaterer syntetisk lærers siste-innloggingstid.

De faktiske lagrings-/delingsforespørslene gikk til lokale API-er. Bare feil- og forsinkelsestilfellene ble simulert i nettleseren. Rommet er et eget syntetisk øvingsrom for denne prøven. Tidligere eierark og romsnapshot er bevart. Detaljert kjører, resultater og skjermbilde ligger i arbeidskopiens `tmp/local`; eksisterende private testinnlogging ble lest fra forrige eiermiljø og ble ikke kopiert til prosjektfilene.

## Versjoner, tilbakeføring og neste steg

Ingen endring i servertilgang, identitet, medlemskap, filtilgang, felles oppgave-/innleveringsformat eller Firebase-regler. Begge lagrings- og delingstrinn bruker eksisterende serverstyrt kontroll. Appens regelkilder er uendret: Firestore Git-blob `e01955a6fb8666e46ba73b929a43f457b85dcbb1`, Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`. Ingen regler er publisert.

Lokal adresse: `http://127.0.0.1:3154/nb/tools/grammar-tests`, med samme private øvingslærer som tidligere. Den lokale klargjøringen utførte ingen push, produksjonssetting eller endring av GitHub-master. Den senere godkjente publiseringen er dokumentert nedenfor. Den lokale automatiske Next-AGENTS-filen og testbevis er bevart usporet. Før eventuell publisering avstemmes fersk master og aktiv produksjonskilde med hovedsporet. Endringen kan reverseres med bare appcommitten; allerede lagrede øvinger, revisjoner og romsnapshot bruker uendret format og består.

## Godkjent publisering av direkte deling

Produkteier godkjente deretter publisering. Verifisert GitHub-master ved klargjøringen var 8abb2fd0, men aktiv 321school.com hadde fått de tre offentlige rettelsene i **`6264e817d8be97997f0f5727063b9082c58e5ed2`** / `dpl_HeFjARQs2wzZFJtxUHRW4QcLRE2w`. Den aktive kilden inkluderer b1316e7e og ble derfor bevart i en egen ren utgivelseskopi `tmp/grammar-share-release-20261206`, gren `codex/grammar-share-release-20261206` (pushet).

Bare den godkjente appdiffen ble tatt med som `4517ceda`, sammen med det opprinnelige testnotatet. Faktisk utplassert kilderevisjon er **`6860ff8916fcce4742acb73bda7224049b0ea979`**. Produksjonsbygget **`dpl_Gt6YvVd2QNVtYG3FSphJxJ1k6N2y`**, URL `321skole-translate-985gpymwk-jan-hogne-christiansens-projects.vercel.app`, fikk READY etter kompilering og full TypeScript-kontroll. Kildekontroll bekreftet at den ene endrede komponenten er byteidentisk med den faktisk nettleserprøvde d8c05ebc. Øvrige appflyter, API-er, matematikk, lyd, offentlige sider, språkfiler og regelkilder er identiske med 6264e817. 32 relevante tester ble kjørt på nytt på utgivelseskilden og bestod.

Hovedsporet hadde byttevinduet for fellesutrullingen først. Ingen domenetildeling ble gjort før hovedsporet hadde oppdatert master til 6264e817 og bekreftet avsluttet produksjonskontroll av fellesbygget **`dpl_FadG8rK12jUZqBuxsmbkJMbKy2Qd`**. Vårt beskyttede bygg ble i ventetiden kontrollert på fire sider: grammatikk, Sannsynlighet, lærerinngang og priser. Alle svarte 200 med riktig bygg-ID. Den faktiske grammatikk-klientpakken inneholdt automatisk lagring før romvalg og den nye hjelpeteksten. En første kontrollhjelper overså normal JavaScript-escaping av norske tegn; etter dekoding bestod kontrollen uten appendring.

Etter frigitt vindu ble domenet og lydinnstillingene lest tilbake. De var fortsatt fellesbygget FadG8rK12jUZqBuxsmbkJMbKy2Qd, `READING_REALTIME_BOKMAL=true`, `LISTENING_REALTIME_BOKMAL=true` og `LISTENING_REALTIME_LANGUAGES=en,pt-BR`. Deretter ble **bare 321school.com** flyttet til Gt6YvVd2QNVtYG3FSphJxJ1k6N2y. Den nye tildelingen ble lest tilbake. Master og øvrige domener er ikke endret av dette sporet og står under hovedsporets koordinering.

Faktisk etterkontroll:

- Sju sider svarte **200** med det nye bygg-ID-et: grammatikk, Tools, kartleggingsoversikt, Sannsynlighet, Lytteprøver, lærerinngang og priser.
- Den faktiske klientpakken på live-domenet inneholdt den kontrollerte automatiske delingsflyten og ikke den tidligere instruksen om separat lagring før deling.
- Uinnlogget POST til grammatikkens lagring og KI-generering svarte **401**. Ingen modellkall, ekte kontoer, innleveringer eller oppgaveark ble opprettet i produksjon av denne etterkontrollen. Den reelle lærer-/lagrings-/romsnapshotprøven med øvingsdata er dokumentert ovenfor; produkteier tester selv videre live.
- Første error-/fatal-oppslag for bygget viste ingen oppføringer. Dette er en innledende kontroll, ikke vedvarende overvåking.

**Returpunkt for denne avgrensede utrullingen:** `6264e817` / **`dpl_FadG8rK12jUZqBuxsmbkJMbKy2Qd`**. Dette bevarer offentlige rettelser, Sannsynlighet med brøkfelt, grammatikk 10/12/15 og lydspråkene. De nye automatisk lagrede øvingene og romsnapshottene bruker samme format og kan fortsatt leses etter retur til dette bygget; bare lærerens delingsknapp får den tidligere manuelle lagringsflyten. Avstem nyere leveranser og aktivt domene før en eventuell tilbakeføring. Ingen miljøvariabler eller Firebase-regler ble endret; regelkildene er fortsatt Firestore e01955a6fb8666e46ba73b929a43f457b85dcbb1 og Storage 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c.

Detaljerte bygge-/livekontroller ligger i publiseringskopiens lokale `tmp/release-checks`, utelukket fra opplasting. De tidligere lokale eiermiljøene er bevart. Hovedsporet er varslet om faktisk aktiv kilde og kompatibelt returbygg for neste felles avstemming.
