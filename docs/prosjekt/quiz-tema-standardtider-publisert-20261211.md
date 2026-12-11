# Quiztema og standardtider – publisering 11. desember 2026

Produkteier har uttrykkelig godkjent publisering av bare quizendringene etter den lokale gjennomgangen. Ansvarlig spor og integrator: Design og internasjonalisering, denne chatten.

## Avgrensning og grunnlag

Godkjent appcommit er `30f0641082dcb8d0410ef376afe8ab6c077e8d25`. GitHub-master ble verifisert til `11f390cb5e8a4b46fee964620d2b86438931226f`. Egne utgivelsesmapper ble opprettet fra denne og videreført til hvert aktivt kildegrunnlag før bare appcommiten ble lagt til.

| Variant | Aktiv kilde før publisering | Ny appkilde | Returbygg |
| --- | --- | --- | --- |
| 321school.com | `01182de5f02053371b04f685f5eaa81cc6df20fb` | `d92d3a581665245ddcf47950afc5ba37fce53116` | `dpl_CsR9SMzZECJWFzJjcEXCCupfXTrs` |
| Øvrige aktive appaliaser | `c31b37c84eb5b5711acdacf538759c61e841df9a` | `61f40544ebdb6aefeb4b05960e4c3f1c21be9a06` | `dpl_3qmtTosCvdX3t4JowHP3hRAiHJXo` |

Diff mot hvert grunnlag inneholder nøyaktig de tolv godkjente quizfilene. Filinnholdet er sammenlignet med godkjent appcommit i begge mapper. Ingen annen lokal appkode, miljøfiler eller syntetiske prøvedata inngår. Poengmotoren, svarruten, grammatikkpilotens åpning, Firebase-regler og eksisterende innloggingskode er uendret.

## Leveransen

Verktøy på lærerens quizskjerm har Lys bakgrunn / Mørk bakgrunn på bokmål, engelsk og portugisisk. Valget gjelder den åpne skjermvisningen. Mørk er fortsatt utgangspunktet. Nye økter bruker 30 sekunder svarfrist, 10 sekunder fasit, 10 sekunder resultat og 5 sekunder nedtelling. Én ren delt konstant brukes av opprettelse, API-fallback, kontrollrute og skjerm. Eksplisitt lagrede tidsvalg i eksisterende økter beholdes. Riktig svar med tidsbonus beholdes etter produkteiers uttrykkelige avklaring.

De tre eksisterende offentlige skolevalgene settes fortsatt til true ved både bygg og kjøring: `NEXT_PUBLIC_PRIVATE_PUPIL_CODE_ENABLED`, `NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED` og `NEXT_PUBLIC_PRIVATE_PUPIL_REMEMBER_BROWSER`. `PRIVATE_PUPIL_CODE_ENABLED=true` videreføres ved kjøring. Verdiene er dokumentert i forrige aktive utgivelse og er nødvendige for å bevare personlig elevkode og husk-valg. Ingen globale prosjektverdier endres. Fellesutgaven beholder sitt aktive miljøoppsett.

## Prøvebevis

Typekontroll, målrettet ESLint, fire quizvisningstester per variant og git diff --check bestod i de isolerte utgivelsesmappene. De lokale prøvene bekreftet begge temaer, ventebilde, spørsmål, fasit, pall, QR- og avslutningsdialog på PC og mobil. Ny økt opprettet gjennom lokalt API fikk 30 / 10 / 10 / 5. Fire syntetiske svar bekreftet poeng og faktisk svartid; uautentisert innstillingsendring ga 401. Språknøkler samsvarer. Se lokal rapport `docs/prosjekt/quiz-tema-standardtider-lokalt-20261211.md` på grenen `codex/quiz-theme-timings-20261211`.

Appkildenes regelversjoner er Firestore `20c45115b2e7d51ded32d72798d5afde5bf5c77e` på skoleutgaven og `e01955a6fb8666e46ba73b929a43f457b85dcbb1` på fellesutgaven, Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` begge steder. Dette er kildeblobene; ingen Firebase-regler er publisert eller uavhengig avlest i denne leveransen.

## Tilbakeføring

Les domenene på nytt før eventuell tilbakeføring, og bruk hvert sitt returbygg i tabellen. Disse bevarer den publiserte grammatikkpiloten/leseren og elevkodeinngangen. Ingen migrering eller elevsvar må endres. Økter som allerede er opprettet, beholder sine lagrede tider. Ingen produksjonsquiz opprettes som del av kontrollene.

Endelige bygg og etterkontroller følger nedenfor.

**Samtidig publisering bevart:** Før byttet viste fersk avlesning at 321school.com var flyttet til dpl_CsR9SMzZECJWFzJjcEXCCupfXTrs. Spaces-sporets publiseringsrapport og leverte romvelger bekreftet kilde 01182de5, med to filer endret over 1b706c1e. Skolekandidaten ble videreført til d92d3a58. Diff mot den nye aktive kilden inneholder fortsatt bare de tolv godkjente quizfilene. Den første skolekandidaten dpl_8iBEYb2CZoZx2ceKk6o3juihRaAs fikk ikke hoveddomenet. Felleskandidaten er uendret. Kildereferansen ble lest fra det relevante sporets rapport; ingen melding ble sendt til andre chatter.

## Publisert og verifisert

| Variant | Bygg | URL | Miljø / status | Byggetid |
| --- | --- | --- | --- | --- |
| Skole | `dpl_7XbJsdNs9W513V4yLpoNCwvWRYVk` | https://321school.com | Production / READY | ca. 2 min 38 sek |
| Felles | `dpl_DN2RdqL8d9nc5PH1LcSVZtDkGnhd` | https://321skole-translate.vercel.app | Production / READY | ca. 2 min 41 sek |

Begge Next.js-fullbygg, inkludert full TypeScript-kjøring, bestod. 24 kontroller mot de beskyttede byggene og 36 offentlige kontroller bestod: quizens faktiske JavaScript/CSS og felles tidskonstant på tre språk, Live, Sorter sammen, ordsky, deltakerinngang og forventede 401/404-avslag. Skolebyggets HTML hadde fortsatt ett personlig elevkodefelt og husk-valg, både før byttet og i den ferdige kandidaten.

De fire appaliasene er flyttet og lest tilbake: 321school.com til skolebygget, www.321escola.com.br, www.321skole.no og 321skole-translate.vercel.app til fellesbygget. Alle sju tildelinger, inkludert tre uendrede Vercel-omdirigeringer, er bekreftet. Fire offentlige omdirigeringer er prøvd; www.321skole.no sender fortsatt til 321school.com/nb gjennom appen. Master er ikke flyttet.

Den offentlige elevkodeinngangen ble også åpnet i nettleser etter byttet: For den eksisterende kontoinnloggingen viste den forventet beskjed om at kontoen må logges ut før elevkode kan brukes. Skjemaets kodefelt og husk-valg var også bevart i offentlig HTML. Ingen kode ble sendt inn eller konto logget ut. Quiztema, dialoger, kontrast og mobil er tidligere prøvd med syntetiske identiteter i det separate miljøet. Produksjonsquiz ble ikke startet eller endret i etterkontrollen.

Første oppslag etter error/fatal for begge nye bygg ga ingen grupper i kontrollvinduet. Dette er et avgrenset oppslag, ikke kontinuerlig overvåking. Ingen globale miljøinnstillinger eller Firebase-regler ble endret.

Lokale kontrollbevis: hovedmappens tmp/quiz-theme-release/scope.json, stage-final-checks.json, public-all-checks.json og aliases-final.json. De inneholder ingen elevsvar eller autentiseringshemmeligheter og er ikke del av appopplastingen. Appkilde og rapport er lagret i egne codex-grener for hver utgivelsesvariant.
