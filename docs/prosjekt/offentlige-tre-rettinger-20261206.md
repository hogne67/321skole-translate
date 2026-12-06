# Tre offentlige rettinger – utgivelse 6. desember 2026

Produkteier har godkjent publisering av mobilrettingen på priser, norsk forsideoverskrift og teksten om lærerens vurdering. Ansvarlig spor og integrator: design og internasjonalisering i denne tråden.

## Kilde og avgrensning

Verifisert GitHub-master er `8abb2fd053d21a414c4e0ad8a3d4f6e120b72e08`. De seks øvrige domenene bruker denne kilden i produksjonsbygg `dpl_4vPZBrp3sqhMp2N6MDnwJ7a12qqj`. 321school.com bruker allerede publisert kilde `b1316e7e3f69e1dc667af583aa35988e1d8bc734` i `dpl_29fyyeMZQKXFx1sf5iQp2wukF7jG`, bekreftet i grammatikksporets utgivelsesrapport og Vercel-tildelingen. Dets grammatikkoppsett og sannsynlighet må bevares uten å utvide disse til øvrige domener.

To egne kandidater bygger fra verifisert master. Kandidaten for 321school.com tar først inn den aktive publiserte kilden med fast-forward. På hver kilde legges bare endringene fra `96edfa71`, `4c9ff028` og `1403fe9b`, med tilhørende dokumentasjon. Dokumentkonflikten i den eldre utgivelsesrapporten er løst med den allerede registrerte historikken; ingen appkonflikter oppstod.

Appdiffen omfatter kun `PricingClient.tsx` og de seks pris-/presentasjonsmeldingene på norsk, engelsk og portugisisk. Den norske overskriften og sidetittelen bruker «Et nytt univers med læring.». Lærerens lyd-/språkmodul beskriver vurdering, innlesing og framovermelding. Mobilkort og sammenligning bruker samme eksisterende priser, kvoter og lenkemål.

Ingen annet upublisert arbeid tas med. Innloggede funksjoner, betalingsoppsett, elevdata og tilgang endres ikke. Firestore-kilde `e01955a6fb8666e46ba73b929a43f457b85dcbb1` og Storage-kilde `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` er uendret; ingen regler distribueres.

## Utgivelsesløp og tilbakeføring

Begge rene kandidater bygges med produksjonsinnstillingene og domenetildeling avslått. Før bytte kontrolleres bygg, avgrenset diff, oversatte tekster og mobilkort. Separate domenetildelinger bevarer dagens versjonsdeling og videresendinger. GitHub-master flyttes ikke i denne utgivelsen, fordi en automatisk utrulling ellers kunne overskrevet den nyere kilden på 321school.com. Kandidatene lagres på egne GitHub-grener.

Tilbakeføring skjer per domene til samme bygg som før utgivelsen: 321school.com til `dpl_29fyyeMZQKXFx1sf5iQp2wukF7jG`; øvrige seks til `dpl_4vPZBrp3sqhMp2N6MDnwJ7a12qqj`. Eksisterende 308-videresendinger beholdes. Ingen migrering kreves.

## Publisert og kontrollert

| Domenemål | Apprevisjon | READY-produksjonsbygg |
| --- | --- | --- |
| 321school.com | `6264e817d8be97997f0f5727063b9082c58e5ed2` | `dpl_HeFjARQs2wzZFJtxUHRW4QcLRE2w` / `321skole-translate-izb1mpblx-jan-hogne-christiansens-projects.vercel.app` |
| Øvrige seks domener | `c484a13c52078827ea6ed69f28a079e22521a5b1` | `dpl_4D66AMa5Qd7m177eXw7bf9nXUPeV` / `321skole-translate-6uxtjr9f5-jan-hogne-christiansens-projects.vercel.app` |

Begge bygg brukte låste produksjonsavhengigheter med Next 16.4.6. Kompilering, full TypeScript-kontroll og sidegenerering bestod; funksjonsregionen er `fra1`. ESLint på prisvisningen og 19 eksisterende tester for priser, offentlig navigasjon og foreldre-/studentinnhold bestod. Alle seks JSON-meldingsfiler og avgrenset diff bestod kontroll.

Sju sidekontroller mot kandidatbyggene svarte 200 og inneholdt de forventede endringene uten localhost-lenker. Før domenebytte ble alle sju tildelinger kontrollert mot oppstartstilstanden. Deretter ble domenene flyttet enkeltvis, med eksisterende redirect og statuskode. Etterkontroll bekreftet riktig bygg og uendrede videresendinger for alle sju.

På publisert 321school.com ble lærerplanene prøvd ved 320px: dokumentbredde 305px, fire synlige kort og alle 14 funksjoner i utvidet Plus. Listen ble åpnet med klikk og lukket med Enter. Den eksisterende innloggede økten fikk fortsatt `/nb/account/billing` som mål for alle fire valgknapper; ingen kjøpshandling ble utført. Standard bred visning viste sammenligningstabellen. Lærersidens utvidelse viste hele den nye teksten, og forsiden viste den nye overskriften og sidetittelen. Nettleserens midlertidige mobilstørrelse er tilbakestilt.

Portugisiske priser og lærertekst på Brasil-domenet, samt norsk forside på prosjektets vercel.app-domene, svarte 200 med riktig nytt innhold etter byttet. Eksisterende kode for grammatikk, sannsynlighet, øvrige innloggede funksjoner, API-er og regler i 321school.com-kandidaten er kontrollert identisk med den tidligere aktive kilden. Ingen øvrige lokale endringer er publisert.

Appkandidatene er pushet til `codex/public-three-fixes-321school-20261206` og `codex/public-three-fixes-release-20261206`. Etterkontrollen lagres som egne dokumentasjonscommits; appversjonene i tabellen er de faktisk publiserte. GitHub-master er ikke flyttet av dette sporet. Tilbakeføringsmålene over gjelder fortsatt.
