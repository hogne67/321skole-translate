# Marin for 321schools bibliotek

Master koordinerer prøven for lyd, bibliotek og Spaces. Den lokale apprevisjonen er `48c375bec632db2c292b05f73bfe1fd3a8f50dfa` på `a1cca9ec`, basert på verifisert GitHub-master `b56a9638`. Regelkildene er Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1` og Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`.

## Avklaring av offentlige API-vilkår

OpenAIs Services Agreement punkt 4 gir kunden eierskap til resultatet overfor OpenAI så langt loven tillater. Kunden må ha rettighetene til materialet som sendes inn, og har ansvar for bruken av resultatet. Det gir grunnlag i standardvilkårene for å lagre og gjenbruke lyd fra API-et i 321schools bibliotek og Spaces. Marin er en dokumentert Realtime-stemme. Særvilkåret om ChatGPT Voice Output gjelder lyd fra ChatGPT Voice. Ved opplesing for elever må 321school tydelig opplyse at stemmen er KI-generert. [OpenAI Services Agreement](https://openai.com/policies/services-agreement/) · [OpenAI Service Terms](https://openai.com/policies/service-terms/) · [Realtime](https://developers.openai.com/api/docs/guides/realtime-conversations) · [Talesyntese og merking](https://developers.openai.com/api/docs/guides/text-to-speech)

Produkteier har godkjent kategorien egne, redaksjonelt publiserte leksjoner uten personopplysninger og med nødvendige rettigheter. Kontospesifikke avtalevilkår, regional Realtime-tilgang og oppbevaringsprofil er fortsatt uavklart. Før en reell regional prøve må prosjekt, regionalt endepunkt, behandling, oppbevaring og autorisert nøkkel bekreftes. Produksjonsbruk krever i tillegg merking i spilleren og særskilt godkjenning. [Data residency](https://developers.openai.com/api/docs/guides/data-residency#v1realtime) · [Behandling og oppbevaring](https://developers.openai.com/api/docs/guides/your-data)

## Målt lokalt

- Den ordinære publiseringsruten la «På bordet» og «I hagen» i kø sammen med den publiserte versjonen. Før arbeideren fikk kjøre, svarte avspillingsruten at filen manglet. Uendret republisering og konkurrerende arbeidere ga til sammen to genereringer i simulatoren og to private WAV-filer.
- Ordinær Spaces-tildeling lenket til samme lagrede fil for hver tekst. Begge parene hadde identisk SHA-256 og spilte til `ended` i Chrome. Prøven brukte 1258 px for «På bordet» og 390 px for «I hagen», med en lokal nettleserside for bibliotekets filhenter og den faktiske lydkroken i Spaces. Den spilte testtoner. Hele lærer- og elevgrensesnittet og fysisk mobil inngikk ikke.
- Uinnlogget bruker, romelev i biblioteket, elev uten romtilgang og fjernet medlem fikk avslag. Direkte filoppslag, opprettelse av nedlastingslenke, lesing av jobb og redigering av redaksjonell status fikk avslag etter de uendrede reglene.
- En vanlig lærer kunne publisere en kopi uten å få lydjobb. Endret tekst fikk en ny lydjobb og kunne ikke hente lyd fra forrige tekstversjon. Lokalt genereringsavvik satte jobben til feilet uten ny bestilling. Kø og bibliotekavspilling var av uten prøveflagget.

Fem lokale prøver for biblioteklyd, sju ruteprøver for den tidligere Spaces-avspillingen og 41 regresjonstester bestod. Spaces-regresjonen kjørte med bibliotekprøven slått av. TypeScript, ESLint og Git-kontroll bestod.

[Avspillingsmålinger](../../.vercel/library-audio-checks/browser.json) · [Samlet lokal prøve](../../.vercel/library-audio-checks/browser-final.log) · [Tidligere lydflyt i Spaces](../../.vercel/library-audio-checks/spaces-regression.log)

Prøven kjører bare i det navngitte lokale Firebase-emulatorprosjektet. Arbeideren får en lokal WAV-testfunksjon og har ingen lydleverandørkobling. To manus er lagt inn av øvingsoppsettet. Listen over dem avgrenser prøven. Kategorigodkjenning gjennom ordinær redaksjonell publisering er modellen for videre arbeid. Testen dekker bokmålsoriginaler. Etterfylling, oversettelser, spørsmål, driftskø og livsløp for flere publiserte versjoner inngår i senere leveranser.

Tilbakeføring lokalt skjer ved å utelate `48c375be` og bruke `a1cca9ec`. Prøven brakte ingen kode eller data til produksjon.

## Oppfølging med en B1-leksjon

Produkteier valgte [Identitet. Hvem er jeg?](https://321school.com/nb/student/lesson/VGaXBSzxdwdOgo3EEs7i) som eksempel fra den vanlige leksjonsvisningen. Øvingskopien omfatter bare originalteksten på bokmål, 1826 tegn slik den ble lest fra tekstfeltet. Den lokale grensen ble økt fra 1600 til 2000 tegn for å inkludere hele manuset. Prøven bruker syntetiske kontoer. Oppgavesvar, førlesingssvar og KI-tilbakemelding er utelatt.

Fem kontroller bestod. Vanlig publisering ga én jobb for hele B1-manuset. Den private WAV-testfila hadde samme filavtrykk ved begge avspillinger og spilte ferdig i Chrome på 390 px, både via biblioteket og via en separat Spaces-tildeling. «På bordet» var kontroll på 1258 px. Avslag og dublettvern bestod igjen. Firebase-regelkildene er uendret. Ingen lyd ble generert hos leverandøren. [Avspillingsbevis](../../.vercel/identity-audio-checks/browser.json) · [Ruteprøver](../../.vercel/identity-audio-checks/browser-run.log)
