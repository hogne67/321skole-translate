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

Endelige apprevisjoner, bygg og testresultater registreres etter kontroll.
