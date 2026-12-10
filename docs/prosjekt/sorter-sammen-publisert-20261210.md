# Sorter sammen – produksjonsutgivelse 10. desember 2026

Produkteier ba eksplisitt om publisering: «Veldig bra! Kjør live live på nettet :-)». Ansvarlig spor og integrator: Design og internasjonalisering, chatten Fix og design. Verifisert GitHub-master ved publisering: `11f390cb5e8a4b46fee964620d2b86438931226f`. Hovedmappens andre lokale leveranser er ikke med. Master ble lest for versjonsavstemming; ingen melding er sendt til den chatten.

## Avgrenset kildegrunnlag

| Variant | Bevarer aktiv appkilde | Ny apprevisjon | Ferdig produksjonsbygg |
| --- | --- | --- | --- |
| 321school.com | `0201759b7cdda8531305ff3d715ea856212a7a48` / `dpl_HJ1sy7FX3wfRNsvS85gb3KmMJUoV` | `669c3d843338b9d099cc1a561dcea1e523577da9` | `dpl_BZEKkW4ER34UB6mGsHZeRYw29C1r` |
| Øvrige appadresser | `b8a01012ab784ef09b1a30487d0b2ee85c6fba8d` / `dpl_9azBMwUmpWvT3vAo7A35Rc6dJqre` | `5f7c603b10fa4fe95c7a38792300b23cd94a6fbe` | `dpl_8i6DjyZwgBZDzshYanpBQfuygoNs` |

Arbeidskopiene heter `sort-together-school-release-20261210` og `sort-together-release-20261210`, begge under `C:/Users/hogne/.codex/worktrees`, med tilsvarende `codex/`-grener. De ble opprettet fra verifisert master, avstemt til hver publiserte kilde og fikk bare de to Sorter sammen-commitene. Det samlede appavviket er de samme 28 filene i begge varianter. Den nye funksjonskoden er identisk. Ingen eksisterende rom-/elevidentitet, medlemskap, innleveringsformat eller Firebase-regler er endret.

Fellesgrunnlaget er kontrollert mot 1959 filer i det faktiske produksjonsarkivet. For 321school.com bekreftet Vercel Git-revisjonen `0201759b`, og SHA-1 for alle 312 tilgjengelige kildefiler i den delvise Vercel-listingen samsvarte med dette grunnlaget. Listingen var delvis og ble ikke brukt til å konkludere at øvrige filer manglet. Siste grammatikk-/adjektivutgivelse og Spaces-kodeflyt på 321school.com er dermed bevart; de flyttes ikke til andre domener som del av denne utgivelsen.

321school.com-bygget viderefører de fire eksisterende elevkodevalgene, uten global miljøendring: de tre offentlige valgene PRIVATE_PUPIL_CODE_ENABLED, COMMON_PUPIL_CODE_ENABLED og PRIVATE_PUPIL_REMEMBER_BROWSER med NEXT_PUBLIC_-prefiks, samt serverens PRIVATE_PUPIL_CODE_ENABLED. Alle er true, slik de var i forrige utgivelse. Globale lydinnstillinger ble lest som READING_REALTIME_BOKMAL=true, LISTENING_REALTIME_BOKMAL=true og LISTENING_REALTIME_LANGUAGES=en,pt-BR. Fellesutgaven bruker eksisterende globale innstillinger.

## Funksjon og data

Live → Sorter sammen lar læreren tilpasse grupper og kort, vise kode/QR, starte og lukke innsamling, vise/skjule resultatene, åpne én ny runde og sammenligne fordelingene. Elevene deltar uten konto. Navn etterspørres ikke, og publiserte fordelinger inneholder ikke deltakeridentifikatorer. Serveren lagrer lærerens eier-ID og øktbundne, tilfeldige deltakerkapabiliteter som hash. Bare eieren kan styre økten. Separate elev-/rominnleveringer opprettes ikke.

Det er 2–4 grupper, 2–12 kort og en absolutt grense på 300 deltakere. Belastning er prøvd med 32 samtidige deltakere; 300 er ikke en bekreftet kapasitet. Ved avslutning fjernes individuelle svar fra dokumentet, mens fordelinger beholdes frem til utløp. API-et avviser alle øktkall etter 24 timer.

## Automatisk sletting

Bare den nye samlingen `sortSessions` i `projects/pois-75b5f/databases/(default)` er konfigurert. Databasen ble lest som FIRESTORE_NATIVE i europe-north2. `sortSessions.expiresAt` har TTL-state **ACTIVE**, avlest før domenebytte. Indeksering på participants og savedResults er deaktivert og lest tilbake; det påvirker ingen annen samling.

TTL er asynkron fysisk sletting, mens API-utløpet håndheves umiddelbart ved fristen. Et syntetisk dokument uten personopplysninger, `sortSessions/ttl-probe-sort-20261210`, ble opprettet med utløp 48 timer tilbake for driftsprøve. Det er ikke en appgyldig øktkode. Etter aktivert policy bekreftet REST-oppslaget HTTP 404 kl. 18:32:41 UTC / 19:32:41 norsk tid: det syntetiske dokumentet var fysisk slettet av TTL uten en manuell slettekommando. Både policyaktivering og faktisk sletting er dermed prøvd. [Firebase TTL](https://firebase.google.com/docs/firestore/ttl).

Ingen Firebase-regler er publisert. Appens regelkilder er Firestore `20c45115b2e7d51ded32d72798d5afde5bf5c77e` for 321school.com og `e01955a6fb8666e46ba73b929a43f457b85dcbb1` for fellesutgaven; Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` i begge. Et nytt read-only-oppslag av aktive regelsett ga 403 med den tilgjengelige Cloud-kontoen. Utrullede regelsett er derfor ikke uavhengig bekreftet på nytt i denne utgivelsen. Direkte klienttilgang til den nye samlingen ble avvist i emulator med begge kildeversjoner.

## Faktiske kontroller før domenebytte

Begge Vercel-produksjonsbygg ble bygget med `--skip-domain`, full Next.js 16.4.6-kompilering og TypeScript. Begge er READY. Automatisk domenetildeling og prosjektets verneinnstillinger er ikke endret.

Alle ni integrasjonsprøver bestod på nytt på hver utgivelseskilde i demo-sort-live-emulatorene (18 beståtte tilfeller samlet). Blant annet: aktiv lærer, eksakt eier, andre roller/skoler, skjulte råsvar, sesjonsbundet cookie, opprinnelseskontroll, idempotens, 32 samtidige deltakere, to runder og låsing/avslutning samtidig med innsending. Prøvene brukte ingen produksjonsidentiteter eller elevdata. Den tidligere faktiske nettleserprøven med to deltakere, mobil 320 px og gjenoppretting av usendte plasseringer er dokumentert i den lokale rapporten fra `4f0d48de`.

28 kontroller av de ferdige beskyttede byggene bestod, deretter 42 offentlige kontroller på 321school.com, www.321escola.com.br og 321skole-translate.vercel.app. Sider, alle tre språk, faktiske delte JavaScript-filer, CSS, Live-inngang, ordskyvisning og forventede 401/403/404-avslag ble kontrollert. Det kjøres ingen innlogget produksjonsinnlevering eller KI-/lydleverandørkall i kontrollen. Det eneste skrevne produksjonsdokumentet i prøvearbeidet er den navngitte TTL-prøven uten personopplysninger.

## Tilbakeføring

De to foregående byggene i tabellen er de avstemte returpunktene. Flytt bare berørte appdomener tilbake, og bevar eksisterende omdirigeringer. Behold TTL-policyen og indeksunntakene på den nye samlingen slik at eventuelle opprettede sorteringsøkter ryddes. Ingen migrering eller endring i eldre Live-data kreves. Ved umiddelbar stans må også de nye API-rutene på direkte byggadresser vurderes; å fjerne knappen alene stopper ikke allerede åpne økter. Alle slike økter avvises uansett etter 24 timer.

## Publisert og bekreftet

De fire aktive appaliasene er flyttet og lest tilbake: 321school.com til skolebygget, og www.321escola.com.br, www.321skole.no og 321skole-translate.vercel.app til fellesbygget. De tre eksisterende Vercel-omdirigeringene er uendret og er lest tilbake. Begge appvarianter er READY. Ingen automatisk domenetildeling eller globale miljøinnstillinger er endret.

Den faktiske publiserte lærerinngangen ble åpnet i nettleseren. Den nye modulen var synlig på Live, lenken åpnet redigereren med tre eksempler, grupper, kort og knappen Opprett liveøkt. Ingen feil ble registrert i nettleserkonsollen. En økt ble ikke opprettet på brukerens produksjonskonto. Deltakelse og de to rundene er prøvd med syntetiske identiteter i det separate miljøet. Siste driftsoppslag viste null error-/fatal-grupper for begge nye bygg i et ti minutters kontrollvindu.

Kontrollfiler ligger lokalt i hovedmappens tmp/sort-publish: scope.json, staged-checks.json, public-checks.json, aliases-after.json, ttl-active.json, index-readback.json og ttl-probe.json. De inneholder ikke elevsvar, autentiseringshemmeligheter eller produksjonskontoer og ble ikke tatt med i appopplastingen.
