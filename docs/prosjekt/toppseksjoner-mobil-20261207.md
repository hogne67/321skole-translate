# Toppseksjoner etter fjerning av hurtigguider

Dato: 7. desember 2026. Ansvarlig spor: Design og internasjonalisering.
Oppdrag: Kontrollere luft og plassering etter guidefjerningen, særlig på mobil.
Grunnlag: Verifisert GitHub-master `d7f32989753fa9a9c6548eb61732e7cf11d967b2`.
Arbeidsgren: `codex/header-mobile-spacing-20261207`. Bare lokal leveranse; ingen publisering.

## Resultat

- Podcastverksted: Overskriften ble klippet ved 320 px. Flytende mobilstørrelse og smalere innvendige marger gir plass til hele «Podcastverksted». Tilbake-lenken har minst 44 px trykkhøyde.
- Leksjonsgenerator: Redusert samlet sideinnrykk på små skjermer. Tydeligere avstand mellom overskrift, ingress og arbeidssteg. Fjernet den overflødige kolonneløsningen etter guiden.
- Fullføre/redigere leksjon: Responsive sidemarger og innvendige marger. Bedre linjeavstand og linjebryting i overskriften. Tilbake-lenken har minst 44 px trykkhøyde. Enkel toppseksjon uten den tidligere guidekolonnen.
- Skriveaktivitet: Litt mindre overskrift og innvendige marger på mobil, med de tidligere størrelsene beholdt fra `sm`.

Kildegjennomgang og lokal visuell gjennomgang omfattet ni aktive toppseksjoner: lærerens velkomstfelt, Live, Studio, leksjonsgeneratoren, leksjonsredigering, Skriv til bilde, Quiz, Podcastverksted og skriveaktivitet. De øvrige fem krevde ingen endring. Felles velkomstkomponent beholdes også for andre roller. Spaces hadde ingen aktiv guide i toppseksjonen etter forrige levering. Pausede Planner-sider er ikke aktivert eller endret.

## Kontroll

- ESLint for de fire berørte TSX-filene: bestått, ingen meldinger.
- Avgrenset TypeScript-kontroll av de fire filene og importene deres: bestått.
- `git diff --check`: bestått.
- Lokal nettleserkontroll: 320 og 390 px mobilbredde samt 1280 px for de justerte toppene. Norsk og portugisisk, inkludert lengre oversatte overskrifter og et syntetisk langt navn i den faktiske DashboardWelcome-komponenten.
- Ved 320 og 390 px var dokumentbredden henholdsvis 305 og 375 px med vertikal rullefeltplass. Ingen av de ni overskriftene hadde `scrollWidth` større enn `clientWidth` i sluttkontrollen. De justerte toppene ble også vurdert visuelt på stor skjerm.
- Innloggingsbeskyttede toppseksjoner ble kontrollert gjennom en midlertidig lokal presentasjonsside, automatisk hentet fra sidens JSX og stilkonstanter med ekte oversettelser. Ingen kontodata eller leksjonsdata ble brukt. Denne siden ble fjernet etter kontrollen og inngår ikke i leveransen. Dette var en layoutkontroll; lagring, generering og hele den innloggede brukerflyten ble ikke prøvd på nytt.
- En tidlig skrivebeskyttet produksjonsobservasjon bekreftet klippingen i Podcastverksted og god plassering av lærerens velkomstfelt. Videre produksjonslesing ble avvist av automatisk godkjenningskontroll. Resten av kontrollen ble gjort lokalt.

## Roller, data og tilbakeføring

Berørte roller: Lærer og øvrige brukere som allerede har tilgang til disse generatorene. Ingen endring i tilgang, identitet, medlemskap, dataformat, språkstrenger eller lagring. Kun presentasjon.

Appgrunnlag: `d7f32989753fa9a9c6548eb61732e7cf11d967b2` pluss denne lokale leveransecommitten.
Firebase-regler er uendret fra grunnlaget: Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1`, Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`. Ingen regler er publisert.

Tilbakeføring: Reverter leveransecommitten, eller hent de fire berørte TSX-filene fra grunnlaget i en separat arbeidskopi. Ingen datatilbakeføring er nødvendig. Visuell godkjenning fra produkteier gjenstår før eventuell publisering.
