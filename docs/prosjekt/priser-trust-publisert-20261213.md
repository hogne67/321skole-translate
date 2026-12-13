# Priser og Trust – publisert 13. desember 2026

Ansvarlig spor og integrering: Design og internasjonalisering, denne chatten. Produkteier godkjente samlet, isolert publisering etter lokal gjennomgang av a8dd40071b153d1fae5e6211c436ecc0eb831df4 (priser) og 9e23af8cffb99e075bcefc8434f24e950202c38b (Trust). Fersk GitHub-master ble verifisert til 11f390cb5e8a4b46fee964620d2b86438931226f.

## Appversjoner og bygg

- Skole: aktivt grunnlag 10d3e37898d090b07e90afd6dbed7365d08f6f81 / dokumentasjon 120c51b1. Ny app 4a29636c90ae07d6a43c23c44294adb88e4685a4, bygg dpl_54cAMiqnpthTTqjWdBZB1t9jwBCk, https://321skole-translate-o6q78ljw2-jan-hogne-christiansens-projects.vercel.app. Priser er integrert som 691eafd0, Trust som 4a29636c. Kildeblober Firestore 20c45115b2e7d51ded32d72798d5afde5bf5c77e, Storage 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c, uendret.
- Felles: aktivt grunnlag 1f1c2749862a7cc97a2bc2143ccdf76e7b206b55 / dokumentasjon e84c85f6. Ny app 5025e38bbb582de95e20f1a742c9e8e19d413f87, bygg dpl_A6kWehy6LHNFJeB7LH6WPy1rdXfi, https://321skole-translate-anlusbs7g-jan-hogne-christiansens-projects.vercel.app. Priser er integrert som 57a58a0c, Trust som 5025e38b. Kildeblober Firestore e01955a6fb8666e46ba73b929a43f457b85dcbb1, Storage 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c, uendret.

Returbygg er dpl_Gr6in9F6xtxNgrMgtirmpAniF64o for skole og dpl_9wVJJAXWkV32u8sbbMt9o8TLDJgh for felles. Før eventuell tilbakeføring avstemmes ferske tildelinger, slik at nyere leveranser ikke overskrives. Ingen migrering eller Firebase-regelutrulling kreves. Regler i produksjon er ikke uavhengig avlest.

## Godkjent omfang

Nøyaktig elleve appfiler er endret i hver kandidat mot tilhørende kildegrunnlag, og kildeblobene samsvarer med de godkjente lokale commitene. Rene utgivelsesgrener er opprettet fra verifisert master og videreført til hver aktive variant. Annet lokalt apparbeid og master er bevart.

Prisoversikten får rollemoduler, høydepunkter, mobiltilpasning og utvidbar full sammenligning. Skolelisensforklaringen skiller skolearbeid dekket av lisensen fra privat selvstudium. Eksisterende Stripe-oppslag, beløp og planverdier er bevart; gjestens konto-/abonnementslenke bruker eksisterende registrering. Ingen betaling, produkt-/prisendring i Stripe eller abonnement ble opprettet.

Trust Center får generell inngang, varierte moduler, løpende sikkerhetsarbeid, ansvarlig KI, skolens valg, lagring og rettigheter. Opprinnelig faglig dokumentasjon og dokumentstatus er beholdt. KI-basert språkstøtte og lærerbestilte tilbakemeldingsforslag skilles fra åpen elevchat og avgrenset verkstedhjelp. Eksisterende KI-styring er ikke endret. Direkte school-assessment-lenke lander på synlig overskrift med utvidbare detaljer.

Skolens eksisterende fire elevkodevalg videreføres per bygg: PRIVATE_PUPIL_CODE_ENABLED, NEXT_PUBLIC_PRIVATE_PUPIL_CODE_ENABLED, NEXT_PUBLIC_PRIVATE_PUPIL_REMEMBER_BROWSER og NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED. Fellesvarianten beholder sitt prosjektoppsett. Ingen globale miljøverdier, identiteter, medlemskap, oppgaveformat, kvoter eller API-er er endret.

## Faktisk kontroll

Begge kandidater bestod målrettet TypeScript, ESLint, 18 eksisterende pris-/dokumenttester og eksakt ellevefilskontroll. Begge fulle Vercel-produksjonsbygg med Next.js 16.4.6, installerte låste avhengigheter og full TypeScript bestod og ble READY uten domenebytte. Deretter bestod 48 beskyttede kontroller per bygg, samlet 96. Kontrollene leste pris-/Trust-sider på nb/en/pt og eksisterende elevkodeinngang. Første felleskontroll brukte feil antakelse om et main-element på kodeinngangen; faktisk inngang bruker div. Korrekt sammenligning med aktivt grunnlag bekreftet begge kodefeltene. Appen ble ikke endret for dette.

Alle fire lærerpriser ble sammenlignet med de tidligere offentlige sidene før domenebytte. Nye sider viste samme beløp: norsk 0 / 79 / 139 / 229 kr, engelsk £0 / £5.99 / £9.99 / £15.99 og portugisisk R$ 0 / R$ 29,90 / R$ 59,90 / R$ 99,90. Månedstekst og valutaformat er beholdt. Begge varianter hadde tilgjengelige verifiserte Stripe-priser; den lokale reservelabelen er dermed erstattet av reelle priser i produksjon.

Etter domenebytte bestod 45 offentlige pris-/Trust-kontroller per hovedvariant, samt 42 kontroller av dokumentdestinasjoner, CSS, standardalias og fire eksisterende HTTP 308-omdirigeringer. Samlet offentlig kontroll: 132 bestått, null feil. Alle sju alias er lest tilbake. Tre eksisterende omdirigeringsalias på dpl_EpwEh92ZfSNkerbuz6Ksza4PmdSo er bevart. www.321skole.no beholder sin eksisterende videresending til 321school.com/nb.

Produksjonsnettleseren på 321school.com bekreftet prisdesign, fire lærervalg, Free/Pro for selvstudium og forelder, utvidbar sammenligning, felles toppmeny til Trust og KI-utvidelsen. Selvstudium og forelder viste 79 kr/mnd for Pro. Mobil ved 390 px viste modulene uten horisontal overflyt. Lokale prøver dekket også 768/320 px, tastatur og tre språk. Siste konsolloppslag ga ingen feil.

Aggregert error/fatal-oppslag for hvert nye bygg de siste 15 minuttene ga ingen registrerte grupper. Dette er et øyeblikksbilde av etterkontrollen. Ingen ny sikkerhetsrevisjon eller innlogget betalingsflyt er utført; betalings- og tilgangskode er uendret. Ingen produksjonselev, elevkode, rom, oppgave, KI-kall eller kjøp ble brukt/opprettet i kontrollene.

## Publiserte adresser og kontrollgrunnlag

321school.com peker på skolebygget. www.321escola.com.br, www.321skole.no og 321skole-translate.vercel.app peker på fellesbygget. Offentlige sider: https://321school.com/nb/pricing og https://321school.com/nb/school/trust.

Ikke-sensitive kontrollresultater ligger lokalt i tmp/pricing-trust-release, inkludert stage-school-checks.json, stage-common-checks.json, public-school-checks.json, public-common-checks.json og public-links-assets-redirects.json. Lokale HTML-oppslag og bygge-/kontrollfiler er ikke lagt i kildecommitene. Dokumentasjonscommiter kommer etter apprevisjonene som ble bygget. Ingen åpne feil blokkerer leveransen; videre småjusteringer tas etter produkteiers tilbakemeldinger.
