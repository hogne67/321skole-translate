# Portugisisk adjektivpilot – publisert 11. desember 2026

Produkteier bestilte uttrykkelig samordning med hovedagenten, publisering av leserstøtte først og deretter portugisisk adjektivpilot på 321school.com. Ansvarlig spor og integrator er Kartlegging og prøver. Hovedagenten avklarte byttevindu, kilder og den samtidige quizutgivelsen. Ingen master-, Firebase-regel- eller globale miljøendringer inngår.

## Aktiv kilde og returpunkt

| Rolle | Appkilde | Vercel-bygg |
| --- | --- | --- |
| **Aktiv pilot på 321school.com** | **`1b706c1e1931a95e99849848722ea7a3c18b9617`** | **`dpl_3uWRZsDQrDGhVx2KKgdEdUaTrR5i`** |
| **Korrigert, kompatibel skolereseve** | **`78bf3cdfb0ea334e84bc2ce15957c461f0f4aa44`** | **`dpl_3GP3sTzoay2cT1pT31ynY1hCEHUE`** |
| Aktive felleslesere med quizforbedring | `c31b37c84eb5b5711acdacf538759c61e841df9a` | `dpl_3qmtTosCvdX3t4JowHP3hRAiHJXo` |

Piloten skiller seg fra skolekilden i returbygget med nøyaktig én linje: `PORTUGUESE_PRACTICE_CREATION_ENABLED=false` er endret til `true`. Øvrig appkode, inkludert den nyeste quizvisningen, er identisk. Returbygget bevarer PT-lesing, redigering av eksisterende ark, deling og retting, og stenger ny portugisisk opprettelse. Det kan brukes etter at portugisiske ark er lagret. Byggene BZEKk og den første quizutgaven 2pNese skal ikke brukes som denne utgivelsens returpunkt.

## Produktomfang

På 321school.com kan læreren velge **Portugisisk (Brasil) → Grammatikk → Adjektiv – kjønn og tall → A1 Start eller A1 → Hent oppgaveark**. Standard er 12 oppgaver, med 10 og 15 som øvrige valg. Det er 15 egne setninger per nivå, korte portugisiske forklaringer, automatisk retting, utskrift med separat fasit og vanlig automatisk lagring ved deling til Spaces. Tematilpasset KI-generering for portugisisk er fortsatt avgrenset bort. Eksisterende valgfrie støttefunksjoner bruker det lagrede øvingsspråket.

Bokmålsoppgaver, bokmålsadjektiv, eldre C1-/C2-ark, Sorter sammen, Regnerekkefølge og den samtidige quizforbedringen er bevart. Språkvalideringen krever de eksakte tekstverdiene `nb` og `pt-BR`; lister og andre ugyldige verdier avvises. Oppgaveformatets versjon og innleveringsfelt er uendret. Ingen migrering eller elevprofil opprettes av denne utvidelsen.

## Kildeavstemming og publiseringsrekkefølge

Egen arbeidskopi `C:/Users/hogne/.codex/worktrees/grammar-ptbr-school-release-20261211/321skole-translate` ble opprettet fra ferskt verifisert GitHub-master `11f390cb5e8a4b46fee964620d2b86438931226f` og avstemt til den da aktive skolekilden `669c3d84`. Bare den avgrensede PT-patchen og den strenge språkvalideringen ble integrert. Rotarbeidskopiens andre leveranser er bevart.

1. Den ferdig prøvde fellesleseren `28196c84` / CsXEh ble publisert på de tre fellesappaliasene og lest tilbake før pilotåpning. Faktisk levert kode ble prøvd med syntetiske ark.
2. En hoveddomenekompatibel reserve `d0099b33` / Fte1r ble bygget, prøvd og satt på 321school.com. PT-opprettelse var stengt, og offentlig lesing/retting og innlogging bestod.
3. En samtidig, godkjent quizutgivelse overtok fellesaliasene. Førkontrollen stoppet pilotbyttet før mutasjon. Hovedagenten bekreftet at den nye felleskilden `c31b37c8` er barn av leserkilden `28196c84` og ikke endrer grammatikkleser eller ruter. Den nye skole-Quiz-kilden `78bf3cdf` inkluderer skolereseven `d0099b33` med bare åtte quizfiler lagt til. Pilotens ene åpnebryter ble kombinert med denne kilden. Ingen quizforbedring ble reversert.
4. Sammenligning mot quizbygget 2pNese oppdaget at det faktiske kodeinnloggingsskjemaet var endret til eldre romkode/elevkode uten husk-valget. Hovedagenten bekreftet avviket uavhengig. Kilden var riktig, men de effektive byggeverdiene fra skoleutgaven var ikke videreført. Ingen globale miljøverdier ble endret for å løse dette.
5. En ny, kildeidentisk reserve på `78bf3cdf` ble bygget som 3GP3s med alle fire dokumenterte skolevalg. Etter beskyttet kontroll ble den satt live og riktig personlig elevkodeinngang, husk-valg og eldre tofeltsflyt ble bekreftet offentlig på 390 og 1440 piksler.
6. Etter fersk avlesning av skole- og fellesaliaser ble samlekandidaten `1b706c1e` / 3uWR satt på 321school.com. Den offentlige kodebryteren ble verifisert som åpen, og full etterkontroll bestod. Fellesappene ble stående på den nyere, kompatible quiz-/leserkilden `c31b37c8` / 3qmt.

Den korrigerte reserven har egen arbeidskopi `C:/Users/hogne/.codex/worktrees/grammar-ptbr-quiz-reserve-20261211/321skole-translate`, fra samme verifiserte master og fast-forward til `78bf3cdf`. Appkoden er ikke endret i dette reservebygget. Tidligere lokale kandidater og prøvebevis er bevart.

## Innstillinger, domener og regler

Begge endelige skolebygg ble laget med `--prod --skip-domain`. Disse tre verdiene er uttrykkelig satt ved både bygging og kjøring: `NEXT_PUBLIC_PRIVATE_PUPIL_CODE_ENABLED=true`, `NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED=true` og `NEXT_PUBLIC_PRIVATE_PUPIL_REMEMBER_BROWSER=true`. Serverens `PRIVATE_PUPIL_CODE_ENABLED=true` er satt ved kjøring. Dette er per-bygg-innstillinger, ikke prosjektglobale endringer.

De globale produksjonsinnstillingenes metadata ble sammenlignet før og etter og var uendret. Lydvalgene er fortsatt `READING_REALTIME_BOKMAL=true`, `LISTENING_REALTIME_BOKMAL=true` og `LISTENING_REALTIME_LANGUAGES=en,pt-BR`.

Sluttavlesning bekreftet 321school.com på 3uWR. www.321escola.com.br, www.321skole.no og 321skole-translate.vercel.app står på 3qmt. De tre eksisterende Vercel-omdirigeringene og målene deres er uendret. www.321skole.no videresender fortsatt appforespørsler til 321school.com/nb; det ble ikke fremstilt som en direkte JavaScript-levering fra den adressen. Den kanoniske skoleappen har nå PT-leseren før PT-opprettelse åpnes.

Appkildenes regelversjoner er uendret: Firestore `20c45115b2e7d51ded32d72798d5afde5bf5c77e` på skoleutgaven og `e01955a6fb8666e46ba73b929a43f457b85dcbb1` på fellesutgaven, Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` i begge. Dette er kildeblobene. Ingen regler er publisert eller uavhengig lest tilbake fra produksjon i denne leveransen. GitHub-master er ikke flyttet.

## Faktisk prøvebevis

- Begge første skolevarianter bestod 61 enhets-/visningstester og seks isolerte rutetester hver. Samlekandidaten bestod 64 enhets-/visningstester, inkludert de tre nye quiztestene. Alle grammatikkruter og oppgavefiler i samlekandidaten er identiske med den allerede prøvde åpne varianten. Målrettet ESLint, `git diff --check`, full cloud-kompilering og TypeScript bestod.
- Den lokale testdatabasen fra forrige dag var stoppet. Den ventende, egne rutetestprosessen ble stoppet, og et nytt demo-miljø på 3178/8378/9378/9478 ble startet. Den endelige rutekjøringen brukte bare `demo-grammar-ptbr-school-release-routes-20261211` og simulerte leverandørsvar; seks tester bestod. Ingen virkelige KI-/lydkall ble kjørt.
- Ordinær integrert lærer-/elevflyt brukte egne syntetiske kontoer i `demo-grammar-ptbr-school-20261211`: nytt NB-ark med 12 oppgaver ga 10 riktige, eldre NB-ark med 10 oppgaver uten `audioEnabled` ga 8 riktige, PT A1 Start / 12 ga 10 riktige og PT A1 / 15 ga 13 riktige. Hver prøve hadde én feil og én ubesvart. Vanlig `?edit=`-åpning, Del til Space, Send til lærer, elevens språk og forklaringer, lærerens resultat og begge lagrede innleveringslag stemte. 20 ugyldige språkfelt ble avvist gjennom HTTP-lagring. En avbrutt testnavigasjon etter NB-tilfellet ble fullført i nye lærerfaner med de tidligere resultatene bevart; ingen appretting var nødvendig.
- Utskrift og separat fasit inngår i regresjonspakken. Selve utskriftskoden og arkinnholdet er uendret fra den tidligere lokale piloten med fire faktiske PDF-er og seks visuelt kontrollerte sider; PDF-ene ble ikke produsert på nytt som et annet layoutarbeid i denne utgivelsen.
- Den korrigerte reserven bestod 21 beskyttede kontrollpunkter. Samlekandidatens side-/modulkontroller bestod, mens sammenligningen med den mangelfulle 2pNese med rette stoppet ved innloggingsfeltene. De gjenstående kontrollene ble deretter fullført mot den korrigerte reserven: fire like feltsett, faktisk kompilert PT-bryter `false` i reserven og `true` i piloten samt tre 401-avslag. Allerede beståtte side-/modulprøver ble bevart.
- Den publiserte korrigerte reserven og deretter piloten bestod 20 offentlige kontrollpunkter hver. Den faktiske leverte parser-/retterkoden åpnet og rettet 27 syntetiske språk-/nivå-/antallskombinasjoner, inkludert eldre C1/C2 på bokmål, og avviste 24 ugyldige språkverdier. Den beskyttede varianten av prøven avviste i tillegg bokset tekst/egendefinert objekt, totalt 28. Ingen produksjonsinnlevering ble opprettet for disse kontrollene.
- Skrivebeskyttet nettleserprøve av personlig elevkode, husk-valg, eldre romkode/elevkode og retur til Mine spaces bestod på 390 og 1440 piksler etter både gjenoppretting og endelig åpning. Bare oppdiktet romkode og GET/HEAD ble brukt, med API-kall blokkert.
- Fellesappene leverer samme grammatikkpakke som prøvd leser, SHA-256 `7d2441f97cb048a88da7149b77ec7984ad5f39820d2d14347fc447062ef814d2`. Faktisk levert kode på de to direkte appadressene bestod 27 les-/rettetilfeller og 24 språkavslag per adresse. Skoleutgavens grammatikkpakke har SHA-256 `e3e08fd0d6ed142c77e4385e5b9d3ccdd8bf567692914c1fc9d5c8c0bf6da8c3`. Åpnebryteren ligger i et separat felles JavaScript-stykke og ble kontrollert der, ikke utledet av grammatikkpakkens hash.
- Første driftsoppslag for den endelige piloten i siste ti minutters søkevindu viste ingen error-/fatal-grupper. Dette er et avgrenset oppslag, ikke kontinuerlig overvåking.

Detaljbevis og ikke-sensitive kontrollfiler ligger lokalt under skolearbeidskopiens `tmp/release`, blant annet `combined-unit.log`, `pilot-routes.log`, `pilot-language-flow.json`, `pilot-language-flow-remaining.json`, `correctedreserve-protected-results.json`, `combined-remaining-results.json`, `correctedreserve-live-results.json`, `combined-live-results.json`, `final-login-live.log` og `final-common-live.log`. Kontoer og øvingsdata ligger bare i det lokale demo-miljøet. Ingen faktiske elevdata, produksjonskontoendringer eller virkelige leverandørkall inngår. Appkilde og rapport er bevart på egne `codex/`-grener.

Hovedagenten har fått eksakt aktiv kilde, rettet returpunkt, gjenopprettede innloggingsvalg og melding om avsluttet byttevindu. Produkteier kan nå prøve piloten live på 321school.com. Eventuell senere masterintegrering samordnes separat.
