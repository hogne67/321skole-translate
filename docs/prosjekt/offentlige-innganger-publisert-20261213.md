# Forside og lærerside – publisert 13. desember 2026

Ansvarlig spor og integrering: Design og internasjonalisering, denne chatten. Produkteier godkjente publisering av det lokale forslaget f75050f5ed39955c6905df01073461253e524002. Arbeidet startet fra ferskt verifisert GitHub-master 11f390cb5e8a4b46fee964620d2b86438931226f og ble samordnet med begge aktive produksjonskilder, inkludert den allerede publiserte quizendringen.

| Variant | Aktivt appgrunnlag | Utgitt app | Bygg | Returbygg |
| --- | --- | --- | --- | --- |
| school | 457303c5246b45214175bba81989ffb2ab9d8122 | 58af0b2b582e62bfd5a9afe2372e633e73611900 | dpl_4nm39nDCxEudA9e2iRb3Qpdu9w8j | dpl_4KRMT9EJPSjPiMFcPcESyZSzvfKe |
| common | 48c3bf9596460820f152eb71b5d1516f164d9626 | 52b2337190643b3e071461c0ad75ae2d45273faa | dpl_8SwrARxS1M1Wx4HdHd9UoVibNQqZ | dpl_2HHkTU3hcVvmLmJkusCYzL3Zf7Ha |

## Godkjent omfang

Tretten app-/språkfiler er endret per variant. Ingen knapper i hero på forsiden eller lærersiden. Lærerens første modul har «Utforsk verktøyene» til katalogen og «Hva kan jeg lage?» til eksisterende oversiktsdialog. «Finn din plan» ligger i avslutningen. Ingen ny separat generator-knapp er lagt til.

Toppmenyen på akkurat disse to sidene har «Åpne plattformen», kort «Åpne» på mobil. Nye besøkende på forsiden får rollevalg, elevkode og innlogging. Nye besøkende på lærersiden går til lærergjesten. Kjente konto-/anonyme økter bruker eksisterende post-login-retur. Auth-status må være avklart før knappen aktiveres. Lærerlenken setter bare eksisterende lokalt visningshint for gjester; den endrer ingen rolle eller tilgang. Skolevariantens eksisterende flaggstyrte elevkodelenke er flyttet til rolleinngangene. Fellesvariantens tidligere fravær av denne lenken er bevart.

## Kontroll

Begge kandidater har nøyaktig tretten godkjente appfiler over sine aktive grunnlag. Alle godkjente kildeblober samsvarer med lokalt forslag, med nødvendig bevaring av fellesvariantens eksisterende HomePresentation-forskjell. Språknøklene samsvarer på nb/en/pt. Målrettet TypeScript, ESLint, diffkontroll og fem eksisterende gjeste-/kodegrensetester bestod per variant. Full Vercel-bygging med Next.js 16.4.6 og TypeScript bestod for begge.

71 beskyttede sluttkontroller og 71 offentlige kontroller bestod: begge sider på tre språk, manglende hero-handlinger, lærerens verktøylenke, planlenker, faktiske kodefelt og bevaring av pris-/Trust-moduler. Sju domenetildelinger og fire 308-omdirigeringer er bekreftet.

Produksjonsnettleseren viste riktige tekster og returlenke for eksisterende økt. Begge sider hadde ingen horisontal overflyt ved 390 px. Lærerens eksisterende dialog ble åpnet; Escape returnerte fokus til utløseren. Konsolloppslag var tomt, og første aggregerte error/fatal-oppslag for begge bygg hadde ingen rader. Lokalt var førstegangsvelger, tre språk, fokus/posisjon, 320 px og faktisk lærergjest til verktøy prøvd tidligere. Full ordinær innlogging og ny elevkodeutstedelse er ikke prøvd på nytt; disse funksjonene er uendret.

## Data, regler og reversering

Berørte roller er offentlige besøkende og gjester på forside/lærerside. Ingen produksjonsdata, medlemskap, elevidentitet, KI-styring, kvoter eller betaling er endret. Firestore-kildeblob er 20c45115b2e7d51ded32d72798d5afde5bf5c77e (skole) og e01955a6fb8666e46ba73b929a43f457b85dcbb1 (felles). Storage-kildeblob er 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c i begge. Ingen regler er distribuert; distribuerte regelsett-ID-er er ikke avlest på nytt. Skolens fire eksisterende elevkodevalg er videreført per bygg, uten globale miljøendringer.

Skolebygget betjener 321school.com. Fellesbygget betjener www.321escola.com.br, www.321skole.no og 321skole-translate.vercel.app. De tre øvrige omdirigeringsaliasene er urørt. Kontroller aktive tildelinger før tilbakeføring, og flytt appaliasene til sine respektive returbygg i tabellen. Dette bevarer allerede publisert quiz, priser og Trust. Ingen migrering kreves.

Originalarbeidskopiens øvrige lokale arbeid, usporede leveranser og master er bevart. Bare isolerte utgivelsesgrener er pushet. Dokumentasjonscommiter kommer etter de angitte apprevisjonene. Detaljerte ikke-sensitive kontrollresultater ligger lokalt i tmp/public-entry-release.
