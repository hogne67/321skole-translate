# Grammatikk og rettskriving – publisering 6. desember 2026

Produkteier godkjente publisering etter samlet lokal eierprøve. Kartlegging og prøver eier denne avgrensede publiseringen; hovedsporet samordner neste lydendring og senere felles GitHub-master. Oppgaven gjelder den godkjente grammatikkdiffen, ikke nye språk- eller lydmodeller.

## Grunnlag og publisert versjon

- Verifisert GitHub-master ved oppstart: `1f109f2b3334800ec659bb85cb1dac5c3f9f8478`.
- Aktiv kilde på 321school.com før byttet: Spaces `6e9e129a9f3bb743894f69b840271df7f873b255`, bygg `dpl_B14Zhkhv2ptQG1cf3ixhbQYYgHot`, med mattepakken `c85212b7` og bokmålslyden fra master.
- Godkjent grammatikkdiff fra eierprøven er lagt oppå denne aktive kilden i egen arbeidskopi `tmp/grammar-release-20261206`. Ren sporet kode ved bygging. Kilderevisjon **`cb0a4f3d676b7b400475d0cb1126640725a25841`**, pushet på `codex/grammar-release-20261206`.
- Ferdig produksjonsbygg **`dpl_Aab4quB6sLHLvkerjGZEKhxf64ME`**, URL `321skole-translate-7geevxxy3-jan-hogne-christiansens-projects.vercel.app`.
- Kun **321school.com** er flyttet til dette bygget. Domenets gamle bygg ble kontrollert umiddelbart før byttet, og ny tildeling ble lest tilbake etterpå. GitHub-master og øvrige domener er ikke flyttet av dette sporet.
- Grammatikk er fortsatt beta. Språk/område/emne/nivå, 12 som standard, 10/12/15, ferdigark etter aktivt valg, redigering, utskrift og ordinær Spaces-flyt inngår.

## Faktiske kontroller

- **64/64** lokale enhetstester på publiseringskilden: grammatikk, ferdigark, antall, automatisk retting, språk/tegnsetting/svarhint, forklaringsvisning, elevark/fasit samt aritmetikkens svar og utskrift. Ingen leverandørkall.
- Både kandidat og kompatibel reserve bygget som produksjon med `--skip-domain`. Begge fikk READY; begge fullførte Next-kompilering, TypeScript og statiske sider på Vercel.
- Lokal separat TypeScript-kjøring fant at gjenbrukte lokale node_modules mangler `@breezystack/lamejs`, selv om låsefilene er like. Det er ikke brukt som bestått lokal kontroll. De to rene Vercel-installasjonenes TypeScript-kontroller bestod.
- Etter domenebytte: `/nb/tools`, `/nb/tools/grammar-tests`, `/nb/tools/assessments`, `/nb/producer/reading-tests/new` og `/nb/tools/listening-tests` svarte **200** og inneholdt det nye bygg-ID-et. POST uten innlogging til `/api/grammar-tests/saved` og `/api/grammar-tests/generate` svarte **401**, uten KI-kall eller dataskriving.
- Kildediff bekrefter at aktiv matematikk, felles lydimplementering og Spaces-oppdateringen er bevart. Begge bokmålsbryterne var true i produksjon, avstemt av hovedsporet før bygging; denne utrullingen endrer ingen miljøvariabler.
- Den tidligere komplette ordinære lærer-/elevprøven med syntetiske kontoer, 12 og 15 oppgaver, lagring/gjenåpning, eldre 10-sett, fire PDF-er, deling, innlevering og automatisk retting er dokumentert i `grammatikk-samlet-eierprove-20261204.md`. Denne flyten er ikke kjørt med ekte kontoer eller nye innleveringer i produksjon. Produkteier utfører egen liveprøve.

Tidlige testhjelperfeil ble avgrenset til kjøringen: React-tester fikk først feilaktig react-server-betingelse; sluttkjøringen uten den bestod 64/64. Vercel CLI 50.4.5 avviste videresendte curl-flagg; API-etterkontrollen brukte ordinær HTTPS etter domenebyttet. To først antatte leseprøveruter var feil; sluttkontrollen brukte den faktiske `/nb/producer/reading-tests/new`. Ingen appendring var nødvendig for disse forholdene.

## Data, tilgang og returpunkt

Berørte roller: lærer og elev i eksisterende flyt. Eksisterende `grammar_test`, versjon 1, MCQ, romsnapshot, svar og serverretting beholdes; kun antall utvides samlet til 10/12/15. Ingen migrering, ekte elevdata, kontoendringer, tilgangsendring eller ny KI-generering inngår. Ingen Firebase-regler er publisert. Appkilden ovenfor bruker uendret Firestore-kildeblob **`e01955a6fb8666e46ba73b929a43f457b85dcbb1`** og Storage-kildeblob **`21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`**.

Kompatibel produksjonsreserve:

- Kilde **`8ef900daab1767d599893d557be8b906efe9481b`**, gren `codex/grammar-compatible-reserve-20261206` (pushet), arbeidskopi `tmp/grammar-reserve-20261206`.
- Bygg **`dpl_4yEpa8kNAuoJHuRTECZSX6G7rEPh`**, URL `321skole-translate-7wlh1vnce-jan-hogne-christiansens-projects.vercel.app`, READY, uten aktivt domene.
- Bevarer aktive Spaces-, matte- og bokmålslydendringer, med minimal antallskompatibilitet. Lokal prøve på selve reservekodens parser og retter ga 10/10, 12/12 og 15/15, alle 100 %.
- Ved behov flyttes bare 321school.com tilbake til denne reserven etter fersk avstemming av aktivt bygg. Ikke returner til master alene eller den tidligere aktive 6e9e129 etter at 12/15-sett er lagret. Neste felles lydutrulling må bevare denne kompatibiliteten og fastsette sitt eget returpunkt.

Detaljerte kjørere og logger ligger lokalt i `tmp/release-checks`, uten innlogginger. `.vercelignore` utelukker tmp, miljøfiler, nøkler, node_modules og lokale arbeidsområder fra opplasting. Eierprøven på port 3136 og andre lokale testmiljøer er bevart. Hovedsporet er varslet om faktisk aktiv revisjon, Git-kilde og returpunkt; senere integrering til felles master samordnes der.
