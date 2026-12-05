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
