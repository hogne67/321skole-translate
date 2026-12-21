# Språk i grammatikkeditoren – publisert på 321school.com

Produkteier bestilte gjennom hovedagenten kontroll av produksjonsbygget, avgrenset publisering og etterkontroll på bokmål og brasiliansk portugisisk. Ansvarlig for integrering, bytte og etterkontroll: Kartlegging og prøver. Hovedagenten avklarte vinduet og den nyere produksjonskilden. Bare 321school.com er flyttet.

## Kilde, bygg og returpunkt

| Rolle | Kilde | Bygg |
| --- | --- | --- |
| Aktiv app på 321school.com | `f98c7ba38f2f706cd48a19bad092b34de7516183` | `dpl_AozF44FcVXoczJMd64DvEwGxRtz4` |
| Kompatibelt returpunkt, tidligere aktive app | `e1c54ed43cd4741ad71e22e4fab38df7be032127`, inkluderer `47fff824` | `dpl_AmR5stgzuGPdePeKe7pB5nvFPaZY` |
| Uendrede fellesappaliaser | Tidligere kilde beholdt | `dpl_GemJjVHa8VGGLTcHMctxQvDGnLf4` |

Ny utgivelseskopi ble opprettet fra direkte verifisert GitHub-master `11f390cb5e8a4b46fee964620d2b86438931226f`, deretter fast-forwardet til den bekreftede aktive kilden `e1c54ed4`. Hovedagenten fant koblingen til AmR5 i `tmp/turbygger-rebusmobil/docs/prosjekt/321explore.md`. Alle 250 oppgitte kildefilhash fra Vercels delvise filliste stemte med arbeidskopien. Dette er kontroll av de oppgitte filene, ikke en påstand om at API-et leverte hele treet.

Bare den godkjente språkpatchen `4e1d1810` ble cherry-picket som `f98c7ba3`. Diffen mot aktiv kilde er nøyaktig fem filer: lærereditor, valgkontroller, grammatikkens hjelpetekst i utskriftsdialogen, språksett og språkprøve. Ingen konflikt eller ny funksjonsendring. Quiz, turarbeid, Sorter sammen, lyd, oppgaveformat, retter og serverruter er bevart. Utgivelsesgrenen er `codex/grammar-editor-language-release-20261211`, i `tmp/grammar-editor-language-release-20261211` under prosjektets hovedmappe.

Appkilden er bevart på denne GitHub-grenen. GitHub-master ble lest tilbake uendret på `11f390cb`. Andre lokale arbeidstrær og endringer i hovedarbeidskopien er bevart.

## Innstillinger og førkontroll

Første beskyttede bygg, `dpl_FDKGWmTnjXrfg2J1YASXtbog439u`, brukte tidligere dokumenterte skoleoverstyringer med personlig/felles elevkode og husket nettleser satt på. Den faktiske AmR5-appen leverte nå den eldre tofeltsinngangen. Sammenligningen stoppet kandidaten før domenebytte. Hovedagenten avklarte uttrykkelig at denne bestillingen bare skulle bevare dagens faktiske elevkodevalg.

Endelig AozF-bygg ble derfor laget fra samme appkilde med `--prod --skip-domain` uten disse bygge-/runtimeoverstyringene. Fire faktisk leverte kodeinnganger ble sammenlignet mot AmR5, inkludert feltenes ID, type og oppdiktede romkodeverdi. Alle stemte. Uinnlogget GET på `/api/teacher/private-pupil-code` ga 404 / `not_found` i begge bygg, som bekrefter at den personlige kodefunksjonen fortsatt er avstengt. Ingen separat elevkodeåpning inngår.

Globale miljøvariablers metadata var identiske før og etter. Lydvalgene ble lest som `READING_REALTIME_BOKMAL=true`, `LISTENING_REALTIME_BOKMAL=true`, `LISTENING_REALTIME_LANGUAGES=en,pt-BR`. PT-opprettelsesbryteren er fortsatt `true`, bekreftet i faktisk kompilert kode. Ingen faktiske KI- eller lydkall ble kjørt.

Endelig bygg kompilerte på 58 sekunder og fullførte skybyggets TypeScript-kontroll på 6,6 sekunder. CLI-oppfølgingen mistet på et tidspunkt autorisasjon til byggstrømmen; uavhengig Vercel-avlesning og bygghendelser bekreftet at selve bygget var `READY`, med fullført kompilering og TypeScript. Ingen innloggings-/vernbryter ble endret for å følge dette opp.

Beskyttet HTTP-kontroll brukte eksisterende CLI-tilgang og Vercels autentiserte fetch-verktøy. Sistnevnte håndterer internt en midlertidig delingsøkt; vernet ble ikke slått av. Ingen cookie, token eller autentisert delings-URL ble skrevet til prosjektfiler eller publisert i rapporten.

## Vanlig lokal lærerflyt

Sammensatt kilde ble prøvd på egen port 3182 mot demo-prosjekt `demo-grammar-editor-release-20261211`, med Firestore/Auth/Storage på 8382/9382/9482. Bare syntetiske kontoer, ark og øvingsrom ble brukt. Eksisterende lokale øvingsmiljøer ble bevart.

| Plattform | Oppgaveark | Faktisk resultat |
| --- | --- | --- |
| Bokmål | Bokmål | Bestått |
| Bokmål | pt-BR | Bestått |
| Portugisisk | Bokmål | Bestått |
| Portugisisk | pt-BR | Bestått |

Hvert tilfelle dekket vanlig lærerinnlogging, Hent oppgaveark med 12 oppgaver, lærerens etiketter og knapper, elevforhåndsvisning med forklaringer først etter retting, utskriftsforhåndsvisning av elevark og separat fasit, automatisk lagring ved Del til Space, faktisk deling i lokalt øvingsrom og gjenåpning på motsatt plattformspråk. Setninger, svaralternativer, fasitsvar og faglige forklaringer ble sammenlignet før og etter og var identiske. Lagre- og deleforespørsler ga 200.

Et eldre bokmålsark med ti oppgaver og uten `audioEnabled` åpnet på portugisisk plattform. Mobil 390 px, skrivebord 1440 px og en simulert norsk 409-servermelding vist på portugisisk bestod. En første lokal kjøring mistet deleforespørselens nettleserhendelse mens navigasjon til det automatisk lagrede arket pågikk. Hele prøven ble fullført etter at testskriptet ventet på stabil lagret URL. Det ble ikke gjort en produktendring for dette.

59 automatiske grammatikk-/språk-/quiztester og målrettet ESLint bestod på sammensatt kilde. De omfatter også 10/12/15 oppgaver, eldre C1/C2-sett, automatisk retting og elevark/fasit. Engelsk UI ble kontrollert i rendringstestene. Dette arbeidet laget ikke en ny fysisk utskrift eller PDF-eksport; papirflyten ble prøvd gjennom elevark- og fasitforhåndsvisningen.

## Domenebytte og etterkontroll

Fersk avlesning rett før byttet bekreftet AmR5 som aktivt bygg med null omdirigering på 321school.com, og AozF som `READY`. Bare aliaset 321school.com ble satt til AozF og deretter lest tilbake. De seks øvrige domenetildelingene og omdirigeringsmålene var uendret. Fellesappene står fortsatt på GemJj; de tre videresendingsaliasene står på `dpl_EpwEh92ZfSNkerbuz6Ksza4PmdSo` med tidligere mål.

Den offentlige etterkontrollen bestod 19 HTTP-/modulkontroller. Bokmåls-, portugisisk- og engelsksiden leverte forventet bygg, sammen med Tools, Lytteprøver, Sorter sammen, Regnerekkefølge, quizvisning, 321explore og turinngang. Alle fire kodeinnganger stemte med den beskyttede og tidligere aktive varianten. Personlig kode-API forble 404, og eksisterende Sorter sammen-omdirigering forble 307.

Den faktiske leverte lærerkomponenten ble også kjørt lokalt med syntetisk tilstand: alle fire plattform-/arkpar, både tom og åpen editor, totalt åtte rendringer. Menyer, feltetiketter og bruksknapper fulgte siden; de tolv setningene, svaralternativene og fagforklaringene fulgte arket. Dette er kontroll av publisert klientkode, ikke en innlogget produksjonsøkt. Ruter/auth og print-/elev-/delingskomponenter var erstattet i akkurat denne rendringsprøven; de vanlige interaksjonene og ekte utskriftskomponentene ble kontrollert separat i det lokale lærergrensesnittet ovenfor.

Publisert parser/retter bestod 27 syntetiske språk-/nivå-/antallstilfeller og 24 avslag for ugyldige språkfelt. Faktisk levert hovedmodul og delt språktekstmodul stemte med beskyttet prøve. Ved filsammenligningen ble den ene ekstra sluttlinjen som testfilens lagring hadde lagt til, fjernet; responsenes øvrige bytes var identiske.

Ingen produksjonsidentiteter, innleveringer eller elevarbeid ble opprettet eller endret. Etterkontrollen brukte bare GET og syntetisk lokal kjøring av leverte moduler. Det avgrensede runtimeoppslaget for AozF i siste ti minutters vindu viste ingen `error`-/`fatal`-grupper.

## Regelkilder, bevis og tilbakeføring

Appens regelkilder er uendret: Firestore-blob `20c45115b2e7d51ded32d72798d5afde5bf5c77e`, Storage-blob `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`. Dette er kildeversjoner; ingen nye regler ble publisert eller aktive regelsett uavhengig lest tilbake her. Ingen migrering, tilgangsmodell eller felles oppgave-/innleveringsformat er endret.

Ikke-sensitive detaljbevis ligger lokalt i utgivelseskopiens `tmp/release`, særlig `unit.log`, `active-source-comparison.json`, `verified/pages.json`, `verified/join-fields.json`, `verified/final-checks.json`, `live/results.json`, `live/render-results.json`, `live/final-results.json` og `final-aliases.json`. Den lokale lærerprøven ligger i `tmp/local/editor-language-results.json` og `editor-final-check.json`. Testinnlogging ligger bare i den private lokale filen `tmp/local/private/access.json`.

Ved nødvendig tilbakeføring: les aktivt alias på nytt og sett bare 321school.com tilbake til `dpl_AmR5stgzuGPdePeKe7pB5nvFPaZY`, dersom dette fortsatt er riktig grunnlag. Det bygget kan fortsatt lese og rette bokmåls-/pt-BR-ark med 10/12/15 oppgaver. Ingen data må konverteres. Hovedagenten koordinerer en eventuell senere masterintegrering eller elevkodeendring separat.
