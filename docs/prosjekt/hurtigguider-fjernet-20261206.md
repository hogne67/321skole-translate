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
