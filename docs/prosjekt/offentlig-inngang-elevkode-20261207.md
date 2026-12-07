# Offentlig inngang for gjester og elever med kode

7. desember 2026. Ansvarlig spor: Design og internasjonalisering.
Grunnlag: Verifisert GitHub-master d7f32989753fa9a9c6548eb61732e7cf11d967b2.
Gren: codex/public-entry-pupil-code-20261207. Bare lokal leveranse.

## Endring

Innloggingssiden har en tydelig «Jeg har elevkode» over kontovalgene. Forklaringsteksten er fjernet etter produkteiers gjennomgang; bare selve elevkodevalget vises. Lenken gjenbruker studentEntryLinks(locale).code og den eksisterende /join?method=code. Den oppretter ikke medlemskap eller endrer innmeldingsflyten.

«Se deg rundt uten konto» er et sekundært valg. Nye besøkende går til den eksisterende gjesteinngangen for rollen i en kjent next-sti, ellers student. For en eksisterende anonym økt brukes /post-login?from=home, som allerede håndterer gjester og gjenfinning av kodebaserte rom.

Den felles offentlige toppmenyen viser nå «Åpne plattformen» (mobil: «Min side») for alle eksisterende Firebase-økter, inkludert anonyme. Tidligere ble anonyme økter behandlet som nye besøkende i denne knappen. Uten økt beholdes «Logg inn». Returmålet er fortsatt den eksisterende /post-login?from=home.

Norsk, engelsk og portugisisk har nye oversettelser. Kontoinnlogging, registrering, Feide, aldersbekreftelse og juridiske tekster er ikke endret. Det er ingen endring i elevidentitet, medlemskap, API-er, tilganger eller datamodell. Dette er inngangslenker og presentasjon.

## Faktiske kontroller

- ESLint på de to berørte TSX-filene: bestått.
- Avgrenset TypeScript-kontroll av de to filene og deres importer: bestått.
- Eksisterende publicSite/navigation.test.ts og publicSite/studentsLanding.test.ts: 10 av 10 bestod.
- git diff --check: bestått.
- Lokal nettleserprøve med demo-entry-review, Auth-emulator og Firestore-emulator. Ingen produksjonskonto eller elevdata ble brukt.
- Førstegangsbesøk på forsiden viste «Logg inn» og gikk til /nb/login.
- «Jeg har elevkode» åpnet /nb/join?method=code med feltene romkode og personlig elevkode. Innsending uten kode ble stoppet av feltvalideringen.
- «Se deg rundt uten konto» åpnet den eksisterende studentgjesteinngangen. Retur til forsiden ga «Min side» på mobil med /nb/post-login?from=home. Klikk returnerte til studentinngangen.
- Visuell kontroll av innlogging på stor skjerm og 390 px mobil. Portugisisk kontrollert ved 320 px: dokumentet holdt seg innenfor tilgjengelig bredde, og elevkodelenken hadde 64 px trykkhøyde uten horisontal tekstklipping.
- Med aktiv anonym økt ble sekundærlenken bekreftet som /pt/post-login?from=home etter at autentisering var lastet.

Dette er en kontroll av inngang og retur, ikke en ny full sikkerhetsrevisjon. Vellykket rominnmelding og retur til et godkjent kodebasert rom ble ikke prøvd på nytt. Disse uendrede flytene går gjennom eksisterende JoinClient, API og post-login. Google-, Feide- og e-postinnlogging ble ikke sendt inn i denne prøven.

## Leveranse og tilbakeføring

Berørte roller: Førstegangsbesøkende, anonyme gjester og elever med kode; vanlige kontoer beholder samme returadresse. Appgrunnlag er d7f32989753fa9a9c6548eb61732e7cf11d967b2 pluss denne lokale leveransecommitten.

Firebase-regler er uendret: Firestore e01955a6fb8666e46ba73b929a43f457b85dcbb1 og Storage 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c. Ingen app eller regler er publisert.

Tilbakeføring: Reverter leveransecommitten i en separat arbeidskopi. Ingen datatilbakeføring er nødvendig. Mobiljusteringene fra forrige oppdrag, 76e2030f, ligger i sin egen gren og inngår ikke her. Eierens vurdering og publiseringsbeslutning gjenstår.
