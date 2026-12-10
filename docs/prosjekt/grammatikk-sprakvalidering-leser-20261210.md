# Språkvalidering og beskyttet leserkandidat

Ansvarlig spor: Kartlegging og prøver. Produkteier bestilte streng språkvalidering, ordinær åpning og retting på bokmål og brasiliansk portugisisk, inkludert et eldre bokmålsark, samt et separat beskyttet leserbygg. Hovedagenten samordnet kilden og ba om to ekstra kantprøver. Denne leveransen flytter ingen domener, master, globale miljøinnstillinger eller Firebase-regler.

## Kildegrunnlag og kandidater

GitHub-master ble lest tilbake som `11f390cb5e8a4b46fee964620d2b86438931226f`. Egen leserarbeidskopi ble opprettet fra denne masteren og fast-forward-avstemt til den bekreftede aktive felleskilden `5f7c603b10fa4fe95c7a38792300b23cd94a6fbe`. Kildekoblingen til Vercel er dokumentert i `docs/prosjekt/sorter-sammen-publisert-20261210.md` fra `a31c4923` og bekreftet av hovedagenten. Byggene mangler egen Git-metadata, så metadata alene ble ikke brukt til å utlede kilde.

| Variant | Apprevisjon | Miljø / bygg |
| --- | --- | --- |
| Rettet lokal opprettelsespilot | `c9dad0b9bddf41809583a2df952f81535f3087e3` | Lokal app på 3172, ingen publisering |
| Separat leserkandidat på aktiv felleskilde | **`28196c84893251fd12761f1e4028434028021d49`** | **`dpl_CsXEh9F4TDs4uHkdttE7k6nH31Uq`**, READY, uten alias |
| Aktiv fellesutgave, uendret | `5f7c603b10fa4fe95c7a38792300b23cd94a6fbe` | `dpl_8i6DjyZwgBZDzshYanpBQfuygoNs` |
| Aktiv 321school.com, uendret | `669c3d843338b9d099cc1a561dcea1e523577da9` | `dpl_BZEKkW4ER34UB6mGsHZeRYw29C1r` |

Leserkandidaten: https://321skole-translate-h4ogvy1a2-jan-hogne-christiansens-projects.vercel.app/nb/tools/grammar-tests . Arbeidskopi `C:/Users/hogne/.codex/worktrees/grammar-ptbr-reader-20261210/321skole-translate`, gren `codex/grammar-ptbr-reader-20261210`. Bare språkpatchen er integrert oppå felleskilden. Sorter sammen, annen Live-kode, eksisterende tilgangsruter og regelkilder er byteuendret fra grunnlaget. Kode for Regnerekkefølge og de særskilte elevkodevalgene fra 321school.com er ikke flyttet til fellesutgaven.

## Språkvalidering

`parseGrammarTest` krever nå eksakt samsvar med tekstverdien `nb` eller `pt-BR`. `String(raw.language)` er fjernet. Lister, nestede lister, objekter, bokset tekst, null, manglende verdi, tall, boolske verdier, omkringliggende mellomrom og feil språkverdier avvises. Portugisisk er fortsatt avgrenset til adjektiv i piloten. Oppgaveformatets versjon og ordinære innleveringsfelt er uendret.

Den lokale opprettelsespiloten bestod 14 målrettede enhets-/visningstester og fem rutetester. I tillegg prøvde den vanlige HTTP-lagringsruten 20 ugyldige språkfelt fordelt på begge språk og fikk 400 i samtlige tilfeller. Avslagene opprettet ingen ark. Gyldige bokmåls- og portugisiske ark åpnet og ble rettet gjennom vanlig brukerflyt.

## Avgrensning av leserutgaven

- Ny inngang tilbyr de samme bokmålsvalgene som den aktive fellesutgaven. Portugisisk vises ikke som nytt valg. Fellesutgavens eksisterende pause for ny adjektivopprettelse beholdes; de øvrige bokmålsvalgene og KI-valget består.
- Nye portugisiske lagringer avvises server-side med 503. Portugisiske genereringsforespørsler avvises før modellkall. Eksisterende portugisiske ark kan åpnes, redigeres, lagres, deles og rettes.
- En gyldig ID og revisjon på et bokmålsark kan ikke brukes til å opprette et portugisisk ark gjennom oppdatering. Eier-/revisjonstransaksjonen krever at både det tidligere språkfeltet og det lagrede `grammarTest` allerede er `pt-BR`. Prøven bekreftet 503 uten endring av bokmålsarket og positiv PT→PT-redigering.
- «Hent oppgaveark» og selve hentehandlingen krever et tillatt bokmålsvalg. Et gjenværende portugisisk valg etter nullstilling er ikke nok. Kontobytte/nullstilling rydder også valget og temaet. En målrettet visningsprøve bekreftet at et slikt gammelt PT-valg gir deaktivert henteknapp, mens vanlig bokmålsvalg er tillatt.

## Ordinær åpning og retting, per språk

Samme fire tilfeller ble prøvd i **begge** appvariantene: den rettede lokale piloten på 3172 og leserkandidaten på 3176. Egne demo-prosjekter og syntetisk lærer, elev og kontrollærer ble brukt. Portugisiske leserark ble lagt inn som eksisterende øvingsark av den lokale prøven; produksjonsdata ble ikke brukt eller opprettet.

| Ark | Åpning og språk | Vanlig elevinnlevering og lærerretting |
| --- | --- | --- |
| Nytt bokmålsark, 12 oppgaver | `nb`, korrekt redigeringsflate og elevinstruksjon | 10 riktige, 1 feil, 1 ubesvart, samme resultat i begge innleveringslag |
| Eldre lagret bokmålsark, 10 oppgaver, uten feltet `audioEnabled` | `nb`, eldre format åpnet uten relabellering | 8 riktige, 1 feil, 1 ubesvart, samme resultat i begge lag |
| Portugisisk A1 Start, 12 oppgaver | `pt-BR`, portugisisk instruksjon og forklaring | 10 riktige, 1 feil, 1 ubesvart, samme resultat i begge lag |
| Portugisisk A1, 15 oppgaver | `pt-BR`, portugisisk instruksjon og forklaring | 13 riktige, 1 feil, 1 ubesvart, samme resultat i begge lag |

Hvert tilfelle ble åpnet gjennom vanlig `?edit=`-lenke, delt med Del til Space, besvart med én feil og én ubesvart og levert med Send til lærer. Forklaringene var skjult før innlevering og synlige etter retting. Lærerens ordinære resultatvisning viste samme språk og oppgaver. Lagret retting i rommets innlevering og `spaceSubmissions` ble sammenlignet med oppgavens egen fasit. Kontrollærer fikk 404 på privat lesing.

Begge fullførte nettleserprøver hadde null sidefeil og null genereringskall. Leserprøvens første runde fikk `net::ERR_ABORTED` ved et sideskifte etter det beståtte nye bokmålsarket. De tre gjenstående tilfellene ble fullført med navigasjonsventing til DOMContentLoaded. De tidligere resultatene er bevart separat; ingen appretting var nødvendig for sideskiftet.

## Enhets-, rute- og byggekontroller

Leserrevisjonen bestod **61/61 enhets-/visningstester og 6/6 rutetester**, inkludert de to siste kantprøvene. Målrettet ESLint og `git diff --check` bestod. Vercel-byggets fullstendige produksjonskompilering og TypeScript bestod. Rutetestene brukte bare `demo-grammar-ptbr-reader-routes-20261210` på Firestore 8376 og simulerte leverandørsvar. Ingen virkelige KI- eller lydkall inngår.

Den beskyttede sluttkontrollen registrerte 19 kontroller: åtte allerede nedlastede sideartefakter med kandidatens bygg-ID, de faktiske lærerinngangene for Sorter sammen og Studio, forventet 307 fra den gamle Sorter sammen-adressen, den leverte parser-/rettermodulen, fire sammenligninger av innloggingsfelt og tre uinnloggede API-avslag. Tidlige testantakelser om 200 på `/live/sort-together` og en inngang på `/studio` var feil; riktig inngang er henholdsvis `/teacher/board/sort` og `/teacher/writing`. Kildeflytene og den aktive omdirigeringen ble bekreftet uten appendring. Allerede hentede sideartefakter ble gjenbrukt.

Den faktisk serverte grammatikkmodulen ble hentet med eksisterende Vercel-tilgang og kjørt isolert lokalt, uten produksjonskontoer eller dataskriving. **27 gyldige kombinasjoner** av språk, nivå og 10/12/15 oppgaver ble åpnet og rettet; dette inkluderer eldre C1/C2 på bokmål og begge portugisiske pilotnivåer. **28 ugyldige språkverdier** ble avvist. Grammatikkpakkens SHA-256 er `7d2441f97cb048a88da7149b77ec7984ad5f39820d2d14347fc447062ef814d2`.

De fire innloggingsvariantene hadde nøyaktig samme felt som det aktive fellesbygget `dpl_8i6DjyZwgBZDzshYanpBQfuygoNs`: romkode alene ved vanlig romlenke og de eksisterende to feltene i kodevariantene. Kandidaten får dermed ikke 321school.com sin nyere personlige kodeinngang. Uinnlogget grammatikkgenerering, lagring og Sorter sammen-opprettelse ga 401. Første driftsoppslag i siste ti minutters søkevindu viste ingen error-/fatal-grupper.

## Innstillinger, regelkilder og uendrede domener

Bygget ble laget med `vercel deploy --prod --skip-domain`, uten miljøoverstyringer, fra `28196c84`. Prosjekt/team ble kontrollert som `prj_HtOBLrjRpLLLiAU4OBhplQokaAt2` / `team_XnPrVhARNU5Iz7hyNo7arXcU`, Node 24.x. Fellesbyggets dokumenterte globale innstillinger er beholdt. Sammenligning før/etter viste uendrede relevante innstillinger, med `READING_REALTIME_BOKMAL=true`, `LISTENING_REALTIME_BOKMAL=true` og `LISTENING_REALTIME_LANGUAGES=en,pt-BR`.

Alle sju aktive domenetildelinger ble lest før og etter; ingen ble endret. Kandidaten har ingen alias. 321school.com står på BZEKk/669c3d84, og www.321escola.com.br, www.321skole.no og 321skole-translate.vercel.app står på 8i6/5f7c603b. De tre eksisterende omdirigeringstildelingene er uendret. Hovedagenten har uavhengig bekreftet READY og Vercel SSO ved uinnlogget tilgang til den beskyttede kandidaten.

Leserappens regelkilder er uendret fra fellesbygget: Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1`, Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`. De ble brukt uendret i det lokale lesermiljøet. Pilotappen på 3172 beholder sine tidligere kilder `20c45115b2e7d51ded32d72798d5afde5bf5c77e` / `21498da8`. Ingen Firebase-regler er publisert eller uavhengig lest tilbake fra produksjon som del av dette oppdraget.

## Returpunkt og neste beslutning

**Det nye beskyttede leserbygget `dpl_CsXEh9F4TDs4uHkdttE7k6nH31Uq` / `28196c84` er den leserkompatible reserven for en eventuell senere åpning av portugisisk opprettelse.** Det beholder lesing, eksisterende PT-redigering, deling og retting, men stenger nyopprettelse. Hovedagenten avklarte at ett beskyttet bygg er tilstrekkelig nå; en ekstra reserve er ikke bygget.

Dagens aktive `5f7c603b` / `dpl_8i6DjyZwgBZDzshYanpBQfuygoNs` kan bare brukes som returpunkt **før** portugisiske ark finnes i produksjonsdata. Det er ikke en kompatibel reserve etter at slike ark er opprettet. Produksjonsåpning krever egen beslutning og samordning av alle delte lesere. Den lokale opprettelsespiloten `c9dad0b9` må dessuten avstemmes med den nyere aktive 321school.com-kilden før eventuell publisering; den er ikke bygget som en ny produksjonsutgivelse her.

Lokal eierprøve står fortsatt på 3172, og isolert leserprøve står på 3176. Leserens kontoer/data er i `demo-grammar-ptbr-reader-20261210`, med Auth 9376, Firestore 8376 og Storage 9476. Detaljbevis ligger bare i arbeidskopiens `tmp/local`: `strict-language-flow.json`, `reader-language-flow-first.json`, `reader-language-flow-remaining.json`, `unit-final.log`, `routes.log`, `protected-reader-results.json` og relevante skjermbilder. Lokale legitimasjoner er ikke lagt i prosjektfilene eller Git. Ingen push, masterendring, aktiv domeneflytting eller produksjonsinnlevering inngår. Hovedagenten verifiserer kandidaten før neste oppsummering og beslutning.
