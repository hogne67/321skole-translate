# Foreldre- og studentinnganger – publisert 13. desember 2026

Ansvarlig spor og integrering: Design og internasjonalisering, denne chatten. Produkteier godkjente det lokale forslaget aec422ea560ea85c4ab5159b90095a68e6aab527. Begge isolerte utgivelser er opprettet fra ferskt verifisert GitHub-master 11f390cb5e8a4b46fee964620d2b86438931226f og videreført til de aktive produksjonsgrunnlagene, med publisert forside/lærerside, quiz, priser og Trust bevart.

| Variant | Dokumentert grunnlag | Utgitt app | Bygg | Returbygg |
| --- | --- | --- | --- | --- |
| school | 3f71c51b | 8b7f485c6dc6aa8afbc7caddd1d2eea65bef3f6d | dpl_EHHAUHHqJXfUNutiF3aUKNdzA5t7 | dpl_4nm39nDCxEudA9e2iRb3Qpdu9w8j |
| common | eae89b7e | 22f4020482486244b3a42fe9e638c945435a9245 | dpl_GemJjVHa8VGGLTcHMctxQvDGnLf4 | dpl_8SwrARxS1M1Wx4HdHd9UoVibNQqZ |

## Godkjent endring

Bare de fjorten godkjente app-/språkfilene er endret per variant. Foreldre- og studentpresentasjonene har rolige topper uten handlingsknapper, tydelige utforskerinnganger i modulene og «Finn din plan» nederst. Foreldrenes eksempeldialog er beholdt som egen handling. Elevkodeknappen ligger synlig i studentens klasseromsmodul; skolekontoens forklaring og lenke er beholdt i utvidelsen.

Toppmenyen har samme «Åpne plattformen»-valg som forside og lærerside. Nye besøkende går til riktig eksisterende gjesteinngang. Kjente konto-/anonyme økter bruker eksisterende post-login-retur; knappen venter på avklart auth-status. Planlenkene velger foreldre- eller studentvisning på prissiden. Rolleparameteren valideres på serveren og er bare en presentasjonsinnstilling. Priser, kontorolle, fakturering, bruksgrenser og betalingshandlinger er uendret.

Skolevariantens eksisterende flaggstyrte elevkodetekst og fire innstillinger er bevart. Fellesvarianten beholder sin eksisterende kodevisning. Alle andre appfiler har identisk innhold med sitt respektive aktive grunnlag.

## Faktisk verifikasjon

Målrettet TypeScript, ESLint på seks TSX-filer, diffkontroll og fem eksisterende gjeste-/kodegrensetester bestod for begge kandidater. De fjorten godkjente kildefilene er kontrollert mot forslaget, med nøyaktig bevart eksisterende StudentShowcase-forskjell i fellesvarianten. Språknøkkelparitet bestod på nb/en/pt.

Begge Vercel-bygg bestod full bygging med Next.js 16.4.6 og TypeScript. 96 beskyttede og 96 offentlige kontroller bestod: seks rollepresentasjoner på tre språk per variant, ingen hero-handlinger, riktige gjeste- og planlenker, synlig kodeknapp utenfor details, kontoalternativ, beholdt foreldreeksempel, foreldre-/studentplan og ugyldig rolle, eksisterende kodefelt og beholdt forside/lærerside. Sju domenetildelinger og fire eksisterende 308-omdirigeringer er bekreftet etter publisering.

Produksjonsnettleseren bekreftet foreldrenes eksempeldialog på 390 px, Escape og fokusretur. Dialogbredden var 362 px i et 390 px vindu. Studentsiden hadde ingen horisontal overflyt ved 390 px, og elevkodeknappen var utenfor utvidelsen. Faktiske planlenker valgte Forelder og Selvstudium med to planer. Konsolloppslag var tomme for begge faner. Første aggregerte error/fatal-oppslag for begge bygg hadde ingen rader.

Tidligere lokal prøving bekreftet faktiske foreldre-/studentgjesteinnganger, elevkodefelt og eksempler med syntetisk lokal emulator, samt 320 px og portugisisk. Ingen nye produksjonskontoer, elevkoder, KI-kall eller betalingshandlinger ble utført. Ordinær innlogging og ny elevkodeutstedelse er ikke prøvd på nytt; de er uendret.

## Data, regelversjoner og tilbakeføring

Berørte roller er offentlige foreldre-/studentbesøkende og gjesteøkter. Ingen produksjonsdata, elevidentitet, medlemskap, filtilgang, KI-styring, kvoter eller Firebase-regler er endret. Firestore-kildeblob er 20c45115b2e7d51ded32d72798d5afde5bf5c77e for skole og e01955a6fb8666e46ba73b929a43f457b85dcbb1 for felles. Storage-kildeblob er 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c i begge. Ingen regler er distribuert; produksjonens regelsett-ID-er er ikke avlest på nytt. Ingen globale miljøverdier er endret.

321school.com bruker skolebygget. www.321escola.com.br, www.321skole.no og 321skole-translate.vercel.app bruker fellesbygget. De tre øvrige omdirigeringsaliasene er urørt. Kontroller aktive tildelinger før eventuell tilbakeføring, og sett appaliasene til sine respektive returbygg i tabellen. Dette bevarer publisert forside/lærerside, quiz, priser og Trust. Ingen migrering kreves.

Originalarbeidskopiens øvrige lokale arbeid, usporede leveranser og master er bevart. Bare isolerte utgivelsesgrener er pushet. Dokumentasjonscommiter kommer etter apprevisjonene. Ikke-sensitive kontrollresultater ligger lokalt i tmp/parent-student-entry-release.
