# Fem offentlige sider – avgrenset utgivelse

Produkteier godkjente publisering 5. desember 2026. Ansvarlig spor er design og internasjonalisering i denne tråden. Integreringen bygger på verifisert GitHub-master `73d7c9d3e6d6a3282f5bd6ef0e5072b3f8d76ea5`, som også var aktiv produksjonsrevisjon ved oppstart. Egen ren arbeidskopi: `tmp/public-pages-release-20261205`, gren `codex/public-pages-release-20261205`.

## Godkjent omfang

- Landingsside fra lokalt forslag `61a0807d`.
- Ny offentlig lærerside fra `4a9614e4`, rute `/[locale]/for/teachers`.
- Skoleside fra `d9f6f283`.
- Foreldreside fra `ebc24472`.
- Enkel skolehenvendelse fra `09f887f2`, med ekte mottak i eksisterende `/api/school-orders`.

Forslagene er flyttet til React-komponenter med felles dialog, eksisterende toppmeny/footer, next-intl-tekster på norsk, engelsk og portugisisk og Next Image. CSS er avgrenset til presentasjonssidene. Fotografiene er konvertert til lettere WebP uten endret utsnitt; det autentiske arbeidsarket beholdes som PNG. Ingen lokale prototypeetiketter eller eksempelkvittering for sending følger med. Bilder kommer fra de fem godkjente forslagene; ingen nye bilder er laget i integreringen.

Navigasjonen leder til den nye lærerruten, og gamle `#for-teachers` peker fortsatt til lærerinngangen på forsiden. Publisert Student-side er ikke endret. Skolehenvendelse på engelsk og portugisisk beholder kontaktinngang og beskjed om norsk oppstart. Ingen skole-, elev- eller familietilganger er endret.

## Enkel henvendelse

Bare skole/virksomhet, kontaktperson og e-post kreves. Melding er valgfri. Ingen prisberegner, antallsvalg, betaling eller binding. Serveren validerer typer, tomme felt, e-post og lengder, og HTML-escaper meldingen. E-posten bruker det eksisterende mottaket og eksisterende leverandør. Lærerantall blir ikke oppdiktet når feltet er borte. Gamle skjemaer kan fortsatt sende ekstradata uten å endre den nye henvendelsen.

Suksess vises først når mottaket bekrefter sending. Feil og nettverksavbrudd gir feilmelding med beholdte felt. Ingen henvendelse lagres i ny database eller nettleserlager. Ingen ny mottaker eller markedsføringsbruk er lagt til.

## Kontroll før utrulling

- TypeScript uten feil.
- ESLint på de nye presentasjonskomponentene og henvendelsesfilene uten feil eller varsler etter retting av ref-retur og en CSS-variabel.
- Sju tester bestod: tre obligatoriske felt, ugyldige/manglende data, lengdegrense, eldre ekstradata, HTML-escaping, ett meldingskall ved suksess og riktige avslag ved manglende konfigurasjon/leverandørfeil/nettverksfeil. Testene bruker syntetiske data og mock av sending.
- Integrert app prøvd på lokal port 3132 med e-postsending deaktivert. Landings-, lærer-, skole-, foreldre- og forespørselssidene kontrollert visuelt. Navigasjonsflyt mellom sidene bestod. Dialogen for verktøy og foreldrenes tema-/nivåeksempel fungerte.
- Gyldig syntetisk henvendelse gikk fra nettleser via API til forventet 503 når sending var deaktivert. Feilmeldingen ble vist, feltene var bevart og kvittering uteble. Ingen ekte e-post ble sendt i prøven.
- Portugisisk foreldreinngang ved 320 × 780 hadde dokumentbredde 305px og ingen ødelagte bilder. Mobilmeny og bytte til engelsk fungerte. Engelsk skolehenvendelse viste landbeskjed uten skjema.
- Lokal testing bruker prosjektets eksisterende avhengigheter (Next 16.1.1). Vercel skal bygge med låste produksjonsavhengigheter fra Git, og dette bygget kontrolleres før domenebytte.

## Avgrensning og tilbakeføring

Hovedarbeidskopiens 411 lokale statusoppføringer og øvrige arbeidstrær er bevart. Bare de avtalte offentlige rutene, presentasjonskomponenter/bilder/oversettelser, felles lærerlenke og henvendelsesmottaket inngår. Ingen innloggede funksjoner, Stripe, Planner, Firebase-regler eller dataformater følger med.

Appgrunnlag: `73d7c9d3e6d6a3282f5bd6ef0e5072b3f8d76ea5`. Uendrede regelkilder: Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1`, Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`.

Verifisert tilbakeføringsbygg er `dpl_9yVzuwsC2gGotLmTcZFo79Hpfycd` (`321skole-translate-d82ha6opw-jan-hogne-christiansens-projects.vercel.app`) på samme appgrunnlag, med alle sju domenene. En tilbakeføring kan sende produksjonstrafikken til dette bygget og reversere den avgrensede appcommiten. Ingen datamigrering kreves.

## Publisert og kontrollert

Apprevisjon `91828f146afe3c4f20872a73b198f85236802a56` er sendt til GitHub-master. Git-utløst produksjonsbygg `dpl_3K3SudM5ZZ1khNsEsKxoXhZkv8p7` er READY, uten aliasfeil, i region `fra1`. Alle sju eksisterende domener peker på dette bygget: `321school.com`, `www.321school.com`, `321skole.no`, `www.321skole.no`, `321escola.com.br`, `www.321escola.com.br` og `321skole-translate.vercel.app`. Eksisterende videresendinger er beholdt.

Før master ble oppdatert, bestod et eget produksjonskandidatbygg med de låste avhengighetene (Next 16.4.6), og åtte side-/språkkontroller svarte 200. De 14 eksisterende testene for offentlig navigasjon og foreldre-/studentinnhold bestod, i tillegg til de sju nye testene.

Etter utrulling er alle fem norske sider besøkt i nettleser på `321school.com`. Dialog åpnet og lukket med fokus tilbake på utløseren. Menylenkene til lærer, foreldre og skole fungerte, og skolesidens lenke åpnet det enkle skjemaet. Tom innsending ble stoppet av obligatorisk skolefelt uten sending. Engelsk lærerside, portugisisk foreldreside og portugisisk skolehenvendelse på Brasil-domenet svarte 200 med riktige titler og uten localhost-lenker. Ingen ekte testhenvendelse er sendt fra produksjon; leverandørens levering er derfor ikke prøvd med en ekte e-post.

Firebase-regler og regelversjonene over er uendret. Ingen migrering eller endring i Stripe er utført. Denne etterkontrollen lagres som egen dokumentasjonscommit på utgivelsesgrenen; produksjonens apprevisjon er fortsatt `91828f14`.

## Lokal tekstretting 6. desember

Designsporet fortsetter fra `d9a742d0` i samme isolerte arbeidskopi. Etter produkteiers ønske er den norske forsideoverskriften og sidetittelen endret til «Et nytt univers med læring.». JSON og avgrenset diff er kontrollert. Gjelder alle offentlige besøkende på norsk; ingen data eller regler er endret. Ikke publisert. Kan tilbakeføres ved å reversere tekstcommiten.

Lærersidens «Lyd, oversettelse og respons» er deretter språkvasket fra `4c9ff028` etter produkteiers forslag. Teksten fremhever automatisk retting, lærerens vurdering, elevens innlesing og framovermeldinger som hjelper eleven å forbedre svarene. Norsk, engelsk og portugisisk er samordnet. JSON og avgrenset diff er kontrollert; eksisterende komponent bruker samme tekstnøkkel. Ingen funksjoner, priser, data eller regler er endret. Rettelsen er lokal og kan reverseres med egen tekstcommit.
