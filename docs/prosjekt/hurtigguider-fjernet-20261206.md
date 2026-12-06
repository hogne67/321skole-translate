# Fjerne utdaterte hurtigguider

**6. desember 2026 · Design og internasjonalisering · Lokalt, ikke publisert.**

Produkteier ba om å fjerne hurtigguider og gjennomgå alle roller, Spaces og verktøy. Egen arbeidskopi `tmp/remove-quick-guides-20261206`, gren `codex/remove-quick-guides-20261206`, fra GitHub-master `9f343043445c930f036a037af757fdf7917a57d5`, bekreftet med fetch og ls-remote. Annet lokalt arbeid og tidligere utgivelsesgrener er bevart.

## Omfang

- Guideknapp, bildevisning, modal, nedlasting og tilhørende state/effekter fjernet fra lærerdashbordet, Live og generatoren for lesetekst/oppgaver.
- Eldre instruksjonsvideoer fjernet fra leksjonsredigering, Skriv til bilde og quizgeneratoren.
- Videoplassholdere fjernet fra Studio, tekstbyggeren og podcastverkstedet. Podcastoverskriften bruker hele bredden etter at guidekolonnen ble fjernet.
- To instruksjonsvideoinnganger i den midlertidig avslåtte Planner-koden fjernet, slik at den ikke gjeninnfører guidene senere. Planner er fortsatt avslått.
- De to ubrukte komponentene for instruksjonsvideoer og alle 19 PNG-filer i `public/guides` fjernet, inkludert Spaces-guider og gamle utkast.
- Ubrukte guidetekster fjernet fra ti meldingsfiler per språk, på norsk, engelsk og portugisisk. Dette inkluderer tidligere guideinnganger i Spaces, verktøyoversikten og geometri.

Kildegjennomgangen av hele app-, komponent- og meldingstreet fant ingen tilsvarende hurtigguider på elev-, foreldre-, barne-, partner-, skoleadministrasjons- eller adminsider. Spaces-sidene hadde ikke lenger aktive guidekomponenter i grunnlaget; deres ubrukte bilder og meldingstekster er ryddet bort. Tilgang, medlemskap og romfunksjoner er uendret. Vanlig hjelpetekst, kontakt-/hjelpeknapp og faglige videoer i kurs og undervisningsinnhold er beholdt.

## Kontroll

- Ingen aktive referanser til guideknappene, de fjernede komponentene eller guidebildene gjenstår i app, komponenter, biblioteker og meldinger. Hjelpedokumentasjon og eksterne leverandørers dokumentasjonslenker er ikke hurtigguider.
- Alle 30 endrede JSON-filer ble parsjekket. Bare guideegenskaper er fjernet.
- ESLint på de 11 endrede TSX-filene bestod etter fjerning av to overflødige guidetyper. Podcastlayouten ble kontrollert på nytt etter at den tomme kolonnen ble fjernet.
- TypeScript-kontroll av alle 11 endrede komponenter og deres importerte avhengigheter bestod med prosjektets innstillinger. Den første fulle prosjektkontrollen fanget de to nå fjernede guidetypene og manglende `@breezystack/lamejs` i de delte lokale avhengighetene. Full prosjektkontroll/produksjonsbygg er derfor ikke bekreftet; det er ikke gjort endringer i avhengighetsoppsettet.
- Lokal app på port 3134 prøvd som gjest: lærerdashbord, Live og Studio åpnet uten guideinnganger; lesetekstgeneratorens toppseksjon beholdt arbeidsflyten. «Skriv eller lim inn tekst» åpnet nivå, språk, teksttype og tekstfelter. Ingen guidebilder eller låst sideskroll. Ingen oppgave ble generert eller lagret.
- Quizgeneratoren viste ordinær overskrift uten videoknapp eller YouTube-lenke. Podcastverkstedets toppseksjon ble kontrollert visuelt uten plassholder eller tom høyrekolonne.
- Ved 320px var dokumentbredden 305px på både lærerdashbord og podcastverksted, uten vannrett rulling. Midlertidig nettleserstørrelse er tilbakestilt. Øvrige innloggede roller og lagrede besvarelser er ikke prøvd med ekte persondata i denne oppryddingen.
- `git diff --check` bestod. React-gjennomgangen bekreftet at bare guideavhengige hooks, imports og presentasjonskode er fjernet. API-er, rolle-/tilgangskomponenter og databehandling er uendret.

## Levering og tilbakeføring

Ren lokal endring, ikke pushet eller produksjonssatt. Guidebilder og kode kan gjenopprettes ved å reversere denne avgrensede commiten. Ingen migrering kreves. Firestore-kilde `e01955a6fb8666e46ba73b929a43f457b85dcbb1` og Storage-kilde `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` er uendret; ingen regler distribueres.

## Godkjent publisering og etterkontroll

Produkteier ba deretter om publisering av bare guidefjerningen. Egen ren utgivelsesgren `codex/remove-guides-release-20261206` i `tmp/remove-guides-release-20261206` ble opprettet fra verifisert GitHub-master og aktiv kilde `c5269fb5643eec9d7a58d3f2d87865eba8f82474`, produksjonsbygg `dpl_HwhAKFsUvjUBKt8jLcqHFrBhk2oM` på alle sju domener. Bare lokal endring `a51256dc` ble tatt inn, som `eb45ba1bae28ccf46b309aae904d42bec84f0d1d`.

Produksjonskandidaten `dpl_37fNd9cccYB1MEBTcTXgNYtci77Z` (`321skole-translate-q1v6pginl-jan-hogne-christiansens-projects.vercel.app`) ble bygget med domenetildeling avslått. Kompilering og full TypeScript-kontroll med de låste avhengighetene og Next 16.4.6 bestod. Det lokale avhengighetsavviket omtalt over hindret dermed ikke produksjonsbygg. Seks sidekontroller svarte 200 uten gamle guidereferanser, og det gamle dashbordbildet svarte 404. Kandidaten fikk ikke domenetrafikk.

Mens kandidaten ble bygget, kom `2feb948615c4e0cdcf01bc1db589f9723e11023c` på master og i produksjonsbygg `dpl_6ubLXiXpXsL3iDxhaGfNwRmNL5c7`. Denne allerede publiserte skoleadministrasjonsendringen ble bevart med merge i **apprevisjon `d7f32989753fa9a9c6548eb61732e7cf11d967b2`**. Det var ingen overlapp. Diffen fra den nye master-kilden omfatter fortsatt bare de 63 guidefilene og dette opprinnelige notatet. API-er, biblioteker, skoleadministrasjon, roller, elevdata, regler og øvrige funksjoner er identiske med det nye grunnlaget.

Apprevisjonen ble pushet til GitHub-master etter en ny kontroll av fjernrevisjonen. Git-utløst **produksjonsbygg `dpl_HwpXpT4SBHPHNEEW5tmoM69LW51R`**, `321skole-translate-94ti92nlj-jan-hogne-christiansens-projects.vercel.app`, ble READY etter vellykket full typekontroll og generering av alle 168 statiske sider. Funksjonsregionen er `fra1`. Faktisk tildeling er lest tilbake for `321school.com`, `www.321school.com`, `321skole.no`, `www.321skole.no`, `321escola.com.br`, `www.321escola.com.br` og `321skole-translate.vercel.app`; alle bruker dette bygget. Eksisterende redirect og statuskode er uendret.

Etterkontroll i publisert app, med eksisterende lærerøkt: dashbordets toppseksjon er kontrollert visuelt uten guidekort. Dashbord, Live og tekstgenerator hadde null guidebilder og ingen gammel guidetekst. Quizgeneratoren hadde ingen instruksjonsvideoknapp eller ekstern YouTube-lenke. Normal navigasjon til Live fungerte. Ingen oppgave ble generert, lagret, delt eller endret under kontrollen. Portugisisk lærerinngang på Brasil-domenet og podcastverkstedet på 321school.com svarte 200 uten gamle guidereferanser. Det gamle guidebildet på 321school.com svarte 404.

ESLint på alle 11 berørte TSX-filer, parsjekk av alle 30 JSON-filer, kontroll av manglende guidereferanser og `git diff --check` bestod også i den rene utgivelsesarbeidskopien. Ingen annet lokalt arbeid ble tatt med. Etterkontrollen lagres i egen dokumentasjonscommit på utgivelsesgrenen, uten ny produksjonssetting.

Oppdatert tilbakeføringsmål er **`dpl_6ubLXiXpXsL3iDxhaGfNwRmNL5c7`**, som bevarer skoleadministrasjonsendringen før guidefjerningen. Appendringen kan reverseres på fersk master ved å reversere guidepatchen fra `eb45ba1b`; skoleadministrasjonens commit skal beholdes. Ingen datamigrering eller regeltilbakeføring kreves.
