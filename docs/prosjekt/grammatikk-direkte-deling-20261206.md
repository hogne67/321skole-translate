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

Lokal adresse: `http://127.0.0.1:3154/nb/tools/grammar-tests`, med samme private øvingslærer som tidligere. Ingen push, produksjonssetting eller endring av GitHub-master er utført i denne oppfølgingen. Den lokale automatiske Next-AGENTS-filen og testbevis er bevart usporet. Før eventuell publisering avstemmes fersk master og aktiv produksjonskilde med hovedsporet. Endringen kan reverseres med bare appcommitten; allerede lagrede øvinger, revisjoner og romsnapshot bruker uendret format og består.
