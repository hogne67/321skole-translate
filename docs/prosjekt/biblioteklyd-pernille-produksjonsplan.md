# Ferdig Pernille-lyd for 321schools norske bibliotek

Beslutningsgrunnlag 31. desember 2026. Master samordner bibliotek, Spaces og Lyd. Lokal arbeidskopi fra verifisert GitHub-master `b56a9638` med ferdigfilprøven `450f104c`. Firestore `e01955a6` og Storage `21498da8` er uendret.

## Volum og kostnad før oppstart

Skrivebeskyttet avlesning av den offentlige katalogen kl. 05.56 UTC ga 304 aktive offentlige oppføringer. Av disse samsvarte 186 med filteret for norske bibliotektekster. Utgiverkontoen bak «Identitet. Hvem er jeg?» har 35 slike bokmålsleksjoner. Alle 35 er signert av samme eier, uten registrert kopimerke eller treff på den enkle kontaktopplysningskontrollen. For denne gruppen var det 35 ulike manus etter normalisering av linjeskift og Unicode. Bekreft denne kontoen som redaksjonell utgiver for kategorien én gang. Andre eller ukjente utgivere er holdt utenfor volumet til 321school kan identifisere eventuelle andre egne redaksjonelle kontoer. Innholdet ble ikke lagret eller sendt til Azure ved opptelling.

[Katalogsummer og sammenligning med pilotmanusene](<C:/Users/hogne/.codex/visualizations/2026/11/26/01a218c8-722a-79f3-8dbc-8a4f3c8ede8f/pernille-bibliotek-plan-20261231/volum.json>)

| Prioritet | Originaltekster | Tegn før eventuell opprydding av lesemarkører | Azure-tale før avgifter |
|---|---:|---:|---:|
| A1-start | 11 | 4 125 | 0,61 kr |
| A1 | 4 | 1 540 | 0,23 kr |
| A2 | 13 | 14 594 | 2,15 kr |
| Øvrige, her B1 | 7 | 13 037 | 1,92 kr |
| **Totalt for denne utgiveren** | **35** | **33 296** | **4,90 kr** |

Microsofts offentlige Norway East-måler for standard nevrale stemmer er observert til 147,1493 NOK eller 15,00 USD per million tegn. Totalkostnaden er beregnet fra det uavrundede volumet, uten gratisfradrag eller kredittramme og før fradrag for gjenbrukte opptak. Azure-tallene gjelder listepris. Kontopris og avgifter bekreftes før aktivering. Målt MP3-størrelse for pilotene tilsier omtrent 25–30 MB ferdige filer for dette kullet, før eventuelle restkopier. Lagring, trafikk, kø og redaksjonelt arbeid følger faktisk bruk og er separate driftskostnader. Foreslått tak for første kullets **talesyntese** er 10 kr før avgifter. Et utvidet utgiveromfang får nytt volum og kostnadsanslag. [Prismåleren i Azure Retail Prices API](https://prices.azure.com/api/retail/prices?currencyCode=%27NOK%27&%24filter=armRegionName%20eq%20%27norwayeast%27%20and%20productName%20eq%20%27Azure%20Speech%27%20and%20meterName%20eq%20%27S1%20Neural%20Text%20To%20Speech%20Characters%27) · [Tegnfakturering](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/text-to-speech)

## Første produksjonskontroll

Pilotene er i beskyttet Preview. Produksjonsbygget har ennå ikke bibliotekavspillingen med Pernille. Før oppstart knyttes hver pilotfil til den faktiske publiserte originalversjonen. «Identitet. Hvem er jeg?» ble funnet i katalogen. Pilotmanuset og den publiserte teksten er like når blanktegn og linjeskift ses bort fra. Filens kilde og den publiserte lydversjonen må bindes uttrykkelig før pilotfila kan gjenbrukes. De to andre pilotene ble brukt som katalog- og øvingstekster, og ble ikke funnet som eksakte publiserte treff i de 35 oppføringene. Bekreft riktig publiserings-ID for dem eller velg to publiserte erstatninger fra samme kategori. Bestill ny lyd bare ved faktisk endret lydmanus eller verifisert manglende opptak.

Legg opptakenes proveniens, betalt S0-ressurs og rettighetsgrunnlaget for 321schools egen redaksjonelle kategori inn i produksjonsgodkjenningen. Microsofts MCA-produktvilkår gir kommersiell bruksrett til lyd fra betalt TTS med forhåndsbygde stemmer, med krav om rett til innsendt manus. Bekreft avspillingen i biblioteket og i ordinære Spaces med godkjente prøveidentiteter, og at tilgangen tilbakekalles korrekt. Merk stemmen som KI-generert. Produksjon for skolenes egne tekster, oppgaver, elever og tilbakemeldinger ligger utenfor denne leveransen. [Microsofts produktvilkår](https://www.microsoft.com/licensing/terms/productoffering/MicrosoftAzure/MCA) · [Pilotrapport](biblioteklyd-pernille-beskyttet.md)

## Puljer og kvalitetskontroll

1. Frys det godkjente kategorigrunnlaget, avstem pilotfilene, og opprett en jobb for hvert gjenværende unike, normaliserte taleoriginalmanus. Følg rekkefølgen A1-start, A1, A2 og deretter B1. Start med fem. Øk automatisk til maksimalt ti per pulje og to samtidige kall når første pulje har bestått. Registrer antall, forventede og avstemte tegn, beregnet og faktisk leverandørkostnad, status, filavtrykk og teknisk feilkategori uten manus i loggen.
2. Før hvert kall kontrolleres utgiverkategori, original, gjeldende publikasjon, taleversjon, stemme og fast region. Lydnøkkelen binder normalisert talemanus, stemme, region og format. Versjonsbundet gjenbruk på tvers av bibliotek og Spaces gjør at et uendret manus aldri må produseres på nytt. Før nettverksutsendelse reserveres kostnaden varig. Ved ukjent utfall beholdes reservasjonen til avstemming, slik at omstart ikke fører til et nytt lydkall for samme jobb.
3. Verifiser MP3-format, avkoding, varighet, stillhet, filstørrelse, filavtrykk og samsvar med forventet manusversjon før viderelenking. Stikkprøv tre fra den første puljen og to per påfølgende pulje, med fokus på uttale, hele originalen og start/slutt. Dette er kvalitetsprøver for puljen. Vanlige nye leksjoner i godkjent kategori trenger ingen separat lydgodkjenning. Tydelig avvik håndteres på den berørte posten.
4. Stopp nye kall når neste reservasjon overskrider vedtatt tak, ved feil region, stemme eller manus, eller når minst tre av de ti siste jobbene feiler på samme måte. Behold ferdige filer. Avstem ukjente utfall og feilmønster før køen åpnes igjen. Ved ufullstendig lydkvittering eller manglende lyd fortsetter den eksisterende brukerflyten og tilgangskontrollen.

## Automatisk lyd etter publisering

Den lokale kandidaten legger køposten og filreferansen atomisk inn fra ordinær publisering når den signerte utgiveren er godkjent for kategorien. A1-start bruker de samme reglene for ordeling som spillerne. Uendret republisering og identisk manus gjenbruker samme jobb. Endret taleoriginal får ny nøkkel. Køposten inneholder tegnantall og avtrykk, ikke tekst. Publisering, tildeling og gjeldende avspilling fungerer som før når prøvebryteren er av. Den lokale køen har ingen forbindelse til Azure eller produksjonsdata.

Tre emulatorprøver bestod. To publiseringer med samme talemanus, med og uten A1-stavelsesdeling, ga én jobb med A1-start-prioritet. Endret tekst fikk egen jobb. Innhold skjult i biblioteket, oversettelse, kontaktopplysninger og en vanlig lærerutgiver ble holdt utenfor. Vanlig publisering bestod også med bryteren av. [Lokalt testbevis](../../.vercel/pernille-queue-checks/publication-final.log)

Fire eksisterende avspillings- og tilgangsprøver bestod med den nye køen slått av. TypeScript, ESLint og Git-kontroll bestod. [Regresjonsprøver](../../.vercel/pernille-queue-checks/existing-playback.log)

Arbeider i drift, kostnadsreservasjon, operatørrutine for avvik og aktivering av publiseringsbryteren gjenstår før masseproduksjon. Bruk én arbeidshåndtering for både førstegangsproduksjon og nye publiseringer. Arbeideren må kontrollere at minst én gjeldende, tillatt publikasjon fortsatt refererer til jobben. Tilgang til ferdigfil skal fortsatt behandles i biblioteket og Spaces hver for seg.
