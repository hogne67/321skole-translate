# Verktøyside – publisering 11. desember 2026

Ansvarlig spor og integrering: Design og internasjonalisering, denne chatten. Produkteier godkjente publisering av hele oppfriskningen uten annet lokalt arbeid. Verifisert GitHub-master er 11f390cb5e8a4b46fee964620d2b86438931226f. Egne utgivelsesmapper viderefører hvert sitt aktive publiserte grunnlag.

| Variant | Tidligere app / returbygg | Ny appkilde | Klargjort bygg |
| --- | --- | --- | --- |
| Skole | d92d3a581665245ddcf47950afc5ba37fce53116 / dpl_7XbJsdNs9W513V4yLpoNCwvWRYVk | d2aff2076532fe52b07acf6c7f21009ef66499e6 | dpl_4QuumPHG6bTR9d9fAdPEbyX32YjF |
| Felles | 61f40544ebdb6aefeb4b05960e4c3f1c21be9a06 / dpl_DN2RdqL8d9nc5PH1LcSVZtDkGnhd | 6206ff087342472c259352e1e78c5f646ccdb650 | dpl_8ziDRFZiH5csqRisek9YGwqHyoEB |

## Avgrensning

Godkjent kilde er lokal app a5f4b758 med oppfølging 45ac0eca. Nøyaktig seks filer endres mot hvert aktivt grunnlag: app/[locale]/(app)/tools/page.tsx, components/tools/ToolsLaunchpad.tsx, components/tools/toolsLaunchpad.css og messages/{nb,en,pt}/tools/toolsIndex.json. Typekontroll, målrettet lint og diffkontroll bestod før bygging.

Verktøysiden har to store innganger for oppgavegenerator og matematikk, to mindre for quiz og podcast og et illustrert galleri for de seks øvrige generatorene. Språk og støtte beholder forrige lokale utforming. Alle 16 verktøylenker, innloggingslenkebygging, elev-/Feide-/gjestevakter og pauset planlegger er bevart. Ingen formater, API-er, abonnement, identiteter eller medlemskap endres. Eksisterende grammatikktekst som er ulik mellom variantene beholdes; bare launchpad-nøklene legges til.

De tre presentasjonsfilene samsvarer eksakt med godkjent lokal app. De nye oversettelsesnøklene samsvarer på nb/en/pt; øvrige oversettelser samsvarer med hvert grunnlag. Samtlige andre kildefiler er identiske med aktiv kilde. Publisert quiz, portugisisk leser/pilot og romvelger blir dermed bevart. Lokal visuell prøve dekket mobil, nettbrett og skrivebord samt alle tre språk, tastaturfokus og de to fremhevede inngangene, med syntetisk lærer i emulator.

Skolens eksisterende tre offentlige elevkodevalg videreføres ved bygging og kjøring, sammen med det private kjøretidsvalget. Globale miljøverdier er urørt. Appens Firestore-kilder er 20c45115b2e7d51ded32d72798d5afde5bf5c77e (skole) og e01955a6fb8666e46ba73b929a43f457b85dcbb1 (felles); Storage 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c begge steder. Ingen Firebase-regler publiseres eller avleses på nytt.

## Tilbakeføring

Les domenene på nytt før eventuell tilbakeføring, og avstem samtidige utgivelser. Bruk hvert sitt tidligere bygg i tabellen hvis de fortsatt er riktig grunnlag. Ingen migrering, elevdata eller regler må reverseres. Ikke flytt omdirigeringsaliaser til et appbygg. Hovedmappens øvrige lokale arbeid og master er urørt.

Endelige bygg, kontroller og domenetildelinger registreres ved fullføring.

## Publisert og verifisert

| Variant | Offentlig adresse | Status / miljø | Appcommit | Bygg / varighet |
| --- | --- | --- | --- | --- |
| Skole | https://321school.com/nb/tools | READY / Production | d2aff207 | dpl_4QuumPHG6bTR9d9fAdPEbyX32YjF / ca. 3 min |
| Felles | https://www.321escola.com.br/pt/tools | READY / Production | 6206ff08 | dpl_8ziDRFZiH5csqRisek9YGwqHyoEB / ca. 4 min |

Begge fullbygg med full TypeScript-kjøring bestod. 20 kontroller mot beskyttede bygg og 30 offentlige kontroller bestod: den faktiske verktøykoden, vanlige og forhåndslastede CSS-filer, nye beskrivelser på nb/en/pt, oppgavegenerator, matematikk, quiz, podcast, innlogging og elevkodeinngang. Den første kontrollen overså Next.js sin CSS-forhåndslasting; kontrollverktøyet ble utvidet til også å hente disse stilarkene. Ingen appendring var nødvendig. Skolens offentlige HTML har fortsatt ett personlig kodefelt og husk-valg.

Alle sju tildelinger ble lest tilbake. 321school.com peker på skolebygget; www.321escola.com.br, www.321skole.no og 321skole-translate.vercel.app peker på fellesbygget. Tre Vercel-omdirigeringer er urørt, og fire offentlige omdirigeringsprøver bestod. www.321skole.no sender fortsatt til 321school.com/nb gjennom appen. Fersk avlesning før byttet bekreftet uendrede grunnlag.

Den offentlige siden ble åpnet med eksisterende lærerøkt i nettleser. Alle fire hovedvalg, de seks nye gallerikortene og seks uendrede støtteverktøy var synlige. Oversiktshoppet og de ferdige stilene ble kontrollert visuelt, uten konsollfeil. Ingen produksjonsoppgave, økt, innlevering eller medlemskap ble opprettet eller endret. Første error-/fatal-oppslag for begge nye bygg viste ingen grupper i kontrollvinduet; dette er ikke kontinuerlig overvåking.

Kildene er pushet til codex/tools-school-release-20261211 og codex/tools-common-release-20261211. Master og annet lokalt apparbeid er urørt. Leveranserapporten lagres separat fra appcommitene. Kontrollbevis ligger i hovedmappens tmp/tools-release: scope.json, stage-both-checks.json, public-all-checks.json, aliases-final.json og redirects-final.json. Disse inneholder ingen elevdata eller innloggingshemmeligheter og er ikke del av appopplastingen.
