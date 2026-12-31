# Ferdig Pernille-lyd i biblioteket og Spaces

Master koordinerte prøven fra verifisert GitHub-master `b56a9638` og den lokale biblioteklydkandidaten `007cd7eb`. Prøven gjelder egne bokmålsoriginaler. Firebase-regelkildene er uendret, Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1` og Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`.

| Leksjon | Opptak | Lengde |
|---|---|---:|
| Identitet. Hvem er jeg? | Nytt opptak av hele originalteksten, 1826 tegn | 114,48 s |
| På bordet | Nytt opptak av de sju katalogsetningene | 13,68 s |
| I hagen | Tidligere verifisert S0-opptak av øvingsleksjonens original | 7,94 s |

Begge nye kallene svarte 200 på Azure Speech S0 i Norway East med `nb-NO-PernilleNeural`, MP3 mono 24 kHz. Den maskerte lokale prosessen sendte bare de to originalmanusene. Oppgaver, svar, tilbakemelding, data fra skoler og nøkler inngår ikke i bygg eller bevis. Avspillingen sender ingen tekst til Azure. Ny MP3-import i emulatorkandidaten verifiserer manus- og filavtrykk og lagrer én privat generasjonsbundet fil per original.

Den lokale prøven brukte ordinær publiserings- og tildelingsrute med Firebase-emulatorer og syntetiske kontoer. Alle seks avspillingene gjennom bibliotek- og Spaces-rutene spilte helt ferdig i Chrome. Hver leksjon ga samme SHA-256 i de to rutene. Manglende innlogging, romtilgang, direkte lagringsoppslag og endret tekst ble avvist. Fire eksisterende WAV-tester bestod i en egen ren emulatorøkt. I første kombinerte kjøring kolliderte de gamle øvingskontoene med den nye prøven. MP3-prøven bestod og WAV-suiten ble kjørt separat. TypeScript, ESLint og Git-kontroll bestod. [Rute- og nettleserbevis](../../.vercel/pernille-audio-checks/browser.json)

Den [beskyttede visningsprøven](https://321skole-translate-8j98r3y6n-jan-hogne-christiansens-projects.vercel.app) er Vercel Preview `dpl_BHpTsxJNCEq6KvfGs8PXDzgUYtr6`, med ferdige filer og avspillingskomponenter for de to visningene. Den demonstrerer standardopplesing på ett trykk og viser at stemmen er KI-generert. Preview bruker ikke produksjons-Firebase eller ordinære brukerkontoer. De ordinære tilgangskontrollene ble testet separat i emulator. Både siden og de tre filene krevde Vercel-innlogging. Preview har ingen aliaser. Skole- og fellesdomenene ble lest tilbake på samme bygg som før prøven.

Logget inn leverte Vercel identisk JavaScript, CSS og tre MP3-filer. Vercel la til sin vanlige verktøylinje i HTML-svaret. Prøvens Content Security Policy begrenser skript til samme origin. Lydrutene svarte `audio/mpeg` og `private,no-store`. [Beskyttet filkontroll](../../.vercel/pernille-audio-checks/protected-delivery.json) · [Anon avslag](../../.vercel/pernille-audio-checks/anonymous.json)

En Chrome-test av den samme bygde visningspakken spilte alle tre opptakene fra standardknappen i begge visninger, bibliotek på 1280 px og Spaces på 390 px. Alle seks nådde slutten, og nettleseren ba bare om den tilsvarende ferdigfila. Testen foregikk lokalt med raskere avspilling for å bekrefte hele klippet. Fysisk mobil inngikk ikke. [Avspilling i den bygde visningspakken](../../.vercel/pernille-audio-checks/preview-smoke.json)

Prøven er avgrenset til ferdig originaltekst. Ingen automatisk produksjon av lyd, ny skolelydprofil, GitHub-push, regelpublisering eller produksjonsutrulling. Lokal kode kan utelates ved å bruke `007cd7eb` som returpunkt.
