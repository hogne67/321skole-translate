# Elevkodeknappen publisert 10. desember 2026

Spor og integrator: Design og internasjonalisering. Produkteier godkjente publisering av knappeflyttingen og presiserte at Live og Studio skulle tas med dersom de ikke allerede var publisert. Begge var publisert og er bevart i denne utgivelsen. Ingen andre nye lokale endringer inngår.

Arbeidskopiene startet fra verifisert GitHub-master `11f390cb5e8a4b46fee964620d2b86438931226f`. Gjeldende publiserte kilder ble deretter tatt inn med fast-forward: felles `311a2c88` (app `ab1ee572`) og hoveddomenet `73497971` (app `12eaac9d`). Bare den godkjente lokale leveransen `5e7fb984` ble lagt på.

## Endring

Knappen ligger rett under e-postvalget, har samme størrelse og typografi som de andre valgene, og beholder den lyse grønnfargen. Nøkkelikon og tekst er sentrert. Tre språkfiler er med. Hoveddomenets allerede publiserte, funksjonsstyrte knappetekst er bevart i den nye plasseringen; en liten konflikt i den gamle boksen ble løst uten å endre innloggingslogikk, elevkodeadresse eller funksjonsstyring.

Differansen mot hver publisert kilde omfatter bare `LoginClient.tsx`, tre oversettelsesfiler og den historiske lokale leveransenoten. Live, Studio, andre roller, API-er, medlemskap og tilgang er uendret. Ingen produksjonsinnstillinger eller Firebase-regler er endret.

## Publiserte appversjoner

| Variant | Appkilde | READY-produksjonsbygg |
| --- | --- | --- |
| Felles | `79308c42be960297962c1d8ed61bc8f6d9253c74` | `dpl_4dhAMQDbxGtbL5uBQmfBFDFELYdG` |
| 321school.com | `362fbb23c07631c2443502a6b5d9f14945ff65f6` | `dpl_E6jhyTCAVBK7yxj4D8bgCMwvYcXc` |

Begge ble bygget med produksjonsinnstillinger og `--skip-domain` i det eksisterende prosjektet `prj_HtOBLrjRpLLLiAU4OBhplQokaAt2`, team `team_XnPrVhARNU5Iz7hyNo7arXcU`. Fire aktive tildelinger ble flyttet etter kontroll; de tre Vercel-omdirigeringene ble beholdt. Alle sju tildelingene ble lest tilbake. Ingen push til master eller endring av automatisk domenetildeling.

## Faktisk kontroll

- ESLint på begge kandidatvariantene og `git diff --check`: bestått.
- Lokal nettleser med demo-konfigurasjon og hoveddomenets nyere elevkodevariant: Google, e-post og elevkode målte alle 522 × 54 px på skrivebord og 223 × 54 px på 320 px mobil med portugisisk tekst. Ingen målt horisontal dokumentoverflyt. Midlertidig visningsbredde ble nullstilt.
- Elevkodeknappen åpnet eksisterende `/pt/join?method=code`, med den personlige elevkoden og lenken til eldre romkodeinngang. E-postskjema åpnet med Enter og returknappen fungerte. Ingen kode eller innlogging ble sendt inn, og ingen produksjonskonto ble brukt.
- Begge Vercel-produksjonsbygg bestod. Kandidatkontrollen bestod ti sjekker: seks innloggingssider med kontroll av DOM-rekkefølge, 54 px høyde, grønnfarge og uendret kodeadresse, samt Live og Studio på begge varianter.
- Etter byttet bestod 19 offentlige kontroller: ni innloggingssider, seks bevarte Live-/Studio-sider og fire 308-omdirigeringer.
- Første error/fatal-oppslag etter publisering ga ingen grupper for de to nye byggene i 15-minuttersvinduet. Ingen løpende overvåking er opprettet.

Detaljerte kontrollbevis ligger lokalt i fellesarbeidskopiens `.vercel/login-move-check/results.json` og `.vercel/login-move-public-check.json`. Demooppsett, nøkler og logger er ekskludert fra byggene og commitene.

## Regelkilder og tilbakeføring

Ingen regler er distribuert. Uendrede regelkildefingeravtrykk i byggene: felles Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1`, hoveddomenets Firestore `20c45115b2e7d51ded32d72798d5afde5bf5c77e`, begge Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`. Dette er appens regelkilder; tjenestens aktive regelsett ble ikke avlest på nytt i denne UI-utgivelsen.

Ved behov flyttes 321school.com tilbake til `dpl_AVehMTboc7EpnTAHepV55HzVL8EM` og de tre øvrige aktive tildelingene tilbake til `dpl_4o1ZLSbDhXf1utN4d9MXMXAHRNAz`, etter kontroll av at ingen nyere utgivelse er kommet. Disse bevarer Live og Studio. Ingen datatilbakeføring er nødvendig.
