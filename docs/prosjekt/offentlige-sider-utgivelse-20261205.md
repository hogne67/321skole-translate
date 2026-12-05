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

Produksjonsrevisjon, bygg og etterkontroll registreres når utrullingen er ferdig.
