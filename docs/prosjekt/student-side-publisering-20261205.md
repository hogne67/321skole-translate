# Godkjent Student-side – avgrenset publisering

**5. desember 2026 · Design og internasjonalisering**

Produkteier godkjente publisering av Student-siden med det gjennomgåtte designforslaget, uten annet lokalt arbeid. Ny arbeidskopi `tmp/student-public-release-20261205`, gren `codex/student-public-release-20261205`, er opprettet fra verifisert GitHub-master `1b46756a23fb4f99af4208105068ab973bb71469`. Godkjent skisse er bevart separat i `fe949047`.

## Omfang og aksept

- Bare den offentlige Student-ruten, en sideavgrenset serverkomponent og CSS, tre Student-ordbøker og fire bilde-/eksempelfiler integreres.
- Toppen har nytt illustrasjonsfoto, «Utvikle deg. På ditt nivå.», godkjent introduksjon, «Finn din plan» og «Se mulighetene».
- Luftige moduler med nivåer, lesing/lyd, respons, voksne, resultater, klasserom og matematikk. Tekst utvides med native details/summary. Skjermbilde-popup og den tidligere konstruerte læringsdemoen brukes ikke.
- Felles toppmeny og footer gjenbrukes uendret. Eksisterende kode- og kontoinngang gjenbrukes i klasseromsutvidelsen. Ankeret `#start` beholdes på den synlige klasseromsmodulen.
- Norsk, engelsk og portugisisk følger eksisterende oversettelsessystem. Bilder har oversatte alternativtekster og ingen innbrent markedsføringstekst. Next Image gir bildestørrelser etter skjermbredde.
- Ingen app-, elev-, medlemskaps-, innleverings-, betalings- eller tilgangsendringer. Ingen migrering. Firestore-kilde `e01955a6fb8666e46ba73b929a43f457b85dcbb1` og Storage-kilde `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` endres ikke.

## Kontroll og utrulling

14 eksisterende kontroller av oversettelser, offentlig navigasjon, Parents og Student-innganger bestod. ESLint på de to endrede TSX-filene bestod. React-gjennomgangen bekreftet serverkomponenter uten ny klienttilstand, native tastaturbetjente utvidelser, beskrivende overskrifter og bildealternativer. Ingen nye produksjonskall eller elevdata brukes.

Den lokale Next-serveren traff nettverksfeil ved eksisterende fontnedlasting. Første typekontroll traff en ufullstendig generert dev-rutefil fra samtidig kompilering. Utviklingsserveren ble stoppet, rutetyper regenerert og lokal testtilstand korrigert. Produksjonsbygget og etterkontrollen registreres nedenfor når de er ferdige.

Kontrollert mål: Vercel-prosjekt `prj_HtOBLrjRpLLLiAU4OBhplQokaAt2`, team `team_XnPrVhARNU5Iz7hyNo7arXcU` / Fjord Service. Før utrulling peker de sju domenene på produksjonsbygg `dpl_4DUvjzvM1hjsn5bSZheCGCeEfPhU`, URL `321skole-translate-9yhtrxst3-jan-hogne-christiansens-projects.vercel.app`, fra samme GitHub-master.

Produksjonskandidaten bygges med produksjonsinnstillinger og uten domenebytte. Kun den testede kandidaten skal overta domenene. Tilbakeføring er å tildele domenene til det tidligere bygget igjen og reversere Student-commiten ved behov. Regler og data krever ingen tilbakeføring.

Bildene stammer fra det godkjente lokale forslaget. De to genererte illustrasjonsfotoenes kildeprompter er bevart i skisseleveransene 03 og 05. Klasseromsbildet og geometriarket ble levert av produkteier.

## Produksjonsprøve og parallell Parents-publisering

Lokal typekontroll bestod etter korrigering av genererte rutetyper. Produksjonskandidaten `dpl_8QpC4aHjfdxvRg7xZPMS5hXufTB6` ble READY med Next 16.4.6. Norsk, engelsk og portugisisk svarte 200 med riktig innhold og åtte native utvidelser. Alle tekster og fire bildefiler ble sammenlignet med godkjent skisse og var identiske. Nettleseren bekreftet faktisk utseende med felles toppmeny, tastaturåpning av voksenmodulen, resultat-, matte- og klasseromsutvidelse, eksisterende kode-/kontolenker, språkbytte og portugisisk mobilmeny. Ved 320 px var dokumentbredden 305 px, og alle tre innholdsbildene var lastet. Ingen klientfeil ble registrert.

GitHub-master ble fast-forward fra `1b46756a` til den avgrensede Student-commiten `509d578f39cb95d8b3395fa5bd480c27aa421243`. GitHub bygde `dpl_Aj89zxvqDtKiCHC1khZ7QoeZxLQZ` fra nøyaktig denne revisjonen og tildelte domenene automatisk.

I mellomtiden hadde Parents-sporet, etter egen godkjenning og avstemming med hovedagenten, satt `a947c3ba3826f4945432f4fee5b87b36fe9a8928` på bare 321school.com via `dpl_3otwEZuBESiSHW1LWMHj4DJKRMY1`. Denne kildeversjonen var ikke i GitHub-master. Felles plan og Parents-publiseringsrapporten bekreftet at de andre domenene fortsatt brukte `1b46756a`. Student-byggingen måtte derfor bevare denne forskjellen mellom domenene.

Automatisk godkjenningskontroll avviste direkte lesing av Vercel-klientens auth-fil. Filen ble ikke lest. Den avviste også å avbryte GitHub-bygget og å sette 321school.com tilbake til den tidligere Parents-deploymenten mens kombinasjonen ble klargjort. Ingen alternativ autentisering eller annen metode ble brukt for å omgå disse avvisningene. Følgen var at GitHub-bygget midlertidig erstattet Parents-varianten. Løsningen er en ny kandidat som inneholder både den nye Student-siden og de allerede publiserte Parents-filene.

Ny isolert gren `codex/student-preserve-live-parents-20261205` er opprettet fra nøyaktig `a947c3ba`, importert fra den rene lokale Parents-utgivelsesgrenen. Bare Student-commiten er lagt oppå, som `ca648197d0d313d132c691c12592a60508938ec7`. Diffen mot den allerede publiserte Parents-revisjonen omfatter bare Student-leveransens 11 filer. Parents-filene, inkludert API-/datastruktur og tester, er uendret mot `a947c3ba`. Dette er bevaring av tidligere publisert funksjonalitet, ikke integrering av upublisert Parents-arbeid. Ingen av de åtte Parents-filene er lagt i GitHub-master i denne oppgaven.

Den kombinerte kandidaten er `dpl_AePfhVDpTC6X1CTyNd1quZsW7FD2`, URL `321skole-translate-1awt2ed2f-jan-hogne-christiansens-projects.vercel.app`. Bare 321school.com skal bruke denne kandidaten. De øvrige Student-domenene skal beholde `dpl_Aj89zxvqDtKiCHC1khZ7QoeZxLQZ`, med eksisterende omdirigeringer. Slik beholdes funksjonaliteten som allerede var godkjent per domene.

## Endelig publisert og kontrollert

Den kombinerte kandidaten ble READY. Alle tre Student-språk svarte 200 med åtte utvidelser. Engelsk og portugisisk main-HTML ble sammenlignet med den tidligere nettlesertestede kandidaten, normalisert bare for deployment-ID, og var identisk. Kildekontrollen bekreftet at samtlige Student-filer var uendret mellom `509d578f` og `ca648197`.

Bare 321school.com ble deretter tildelt `dpl_AePfhVDpTC6X1CTyNd1quZsW7FD2`. Etterkontrollen bekreftet alle sju tildelinger: hoveddomenet bruker den kombinerte varianten; de seks øvrige bruker `dpl_Aj89zxvqDtKiCHC1khZ7QoeZxLQZ`. Omdirigeringene er uendret. Norsk, engelsk og portugisisk på hoveddomenet svarte 200 med nytt Student-bilde og åtte utvidelser. Live-nettleseren viste ny topp og godkjent introduksjon, alle tre innholdsbilder lastet og ingen klientfeil. Vercel ga ingen error-/fatal-treff for noen av de to aktive byggene i etterkontrollvinduet.

GitHub-master er `509d578f39cb95d8b3395fa5bd480c27aa421243`, med bare Student-leveransen over tidligere master. Den separate produksjonsgrenen for 321school.com er bevart på GitHub med kilde `ca648197d0d313d132c691c12592a60508938ec7`. De tidligere lokale designforslagene, andre arbeidstrær og upublisert arbeid er ikke integrert.

Tilbakeføring: 321school.com tilbake til `dpl_3otwEZuBESiSHW1LWMHj4DJKRMY1`, de øvrige tildelingene tilbake til `dpl_4DUvjzvM1hjsn5bSZheCGCeEfPhU`, og behold omdirigeringene. Eventuell felles fremtidig utrulling fra master må avstemme den allerede publiserte Parents-revisjonen `a947c3ba`; ellers forsvinner «Takk» fra hoveddomenet. Ingen data eller Firebase-regler trenger tilbakeføring.
