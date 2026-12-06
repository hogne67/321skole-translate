# Tallinje med oppstilte brøksvar

Ansvarlig spor og integrator: Mattegeneratorer. Grunnlag: verifisert GitHub-master `8abb2fd0`, med den publiserte sammensatte kilden `b1316e7e` tatt inn uendret. Implementering: **`f71c36132a2b13a9e603a3909b5daeb2028016ff`**, gren `codex/number-line-fraction-input-20261206`. Egen arbeidskopi; øvrige arbeidskopier og lokale leveranser er bevart. Ingen push eller publisering er utført i denne runden.

## Leveranse

- Ved talltype Brøk er standardfeltet teller over nevner, med valg for desimaltall. Heltalls- og desimalark beholder sine enkle tallfelt.
- Oppgavetekst, papirfelt, fasit og riktig-svar-tilbakemelding viser oppstilt brøk, også med negativ teller. Plasseringsoppgaver viser også korreksjonsbrøken oppstilt ved riktig punkt i figuren.
- Punktvalg fyller feltene og bevarer elevens valgte svarformat. Gamle svarstrenger og nye svarobjekter leses av samme retting og visning hos elev og lærer.
- Tallinjens eget svar kan nå være en gammel streng eller `{value, format}`. Den eksakte strengen bevares ved formatbytte; valgt format og uferdig brøk følger kladd. Felles innleveringskonvolutt er uendret. Hovedagenten er varslet om avgrensningen og integratoransvaret.
- En gjentakende desimalvisning merkes som avrundet. Rettingen krever fortsatt samme eksakte verdi; bruk brøk for et eksakt svar på eksempelvis tredeler. Formatbytte alene endrer aldri det lagrede svaret eller poengsummen.
- `MathTextSupport` har en valgfri rik visning av originalteksten. Eksisterende tekstrendering er bevart; oversettelse og opplesing bruker den opprinnelige tekststrengen.

Språk: bokmål, engelsk og portugisisk. Roller/data: syntetisk elev og eierlærer i separat lokal demo-emulator, samt annen syntetisk lærer for avvisningskontroll. Ingen reelle elevdata, identitets-/medlemskapsendring, regelendring eller produksjonstilgang ble brukt.

## Kontroller

**40 målrettede tester bestod** for Tallinje, Sannsynlighet og Tallrekker. Det inkluderer gamle svar, nye formatvalg, uferdige og negative brøker, tomt formatvalg, presisjon, ugyldig nevner, uendrede oppgavedata, tre språk, elev-/lærersamsvar, oppstilt retting, fasit og papir uten svar. Svarobjekter tillates ikke som akseverdier i lagrede ark. **ESLint og full TypeScript-kontroll bestod** også etter siste endring.

Nettleserprøven brukte en midlertidig isolert komponentprøve, ikke en faktisk Space-knappflyt. Uferdig `-6/`, valgt desimalformat og valgt punkt ble kladdlagret, siden lastet på nytt og kladden gjenåpnet. Etter fullføring viste `-6/8` desimalen `-0,75` og deretter den opprinnelige brøken uten endring av verdi. Punktvalg fylte `-3/4`. Rettingen ga forventet **2 riktige, 1 feil / 67 %**, skrivebeskyttede felter, oppstilt riktig svar, fokus/rulling til ca. 96 px og ingen vannrett overflyt. Papirvisningen viste separat oppstilt fasit. Den midlertidige nettleserruten er fjernet; prøvekilden og resultatet er bevart i `tmp/number-line-qa/harness.tsx` og `browser-result.json`.

En separat API-prøve mot appen og demo-emulatoren bekreftet samme seksoppgaveark ved privat lagring og Space-tildeling, bevart uferdig brøk og format i kladd, levering med **5 riktige, 1 feil / 83 %**, eierlærerens lesing av identiske svar og 403 for annen lærer. Lagring uten innlogging svarte 401. Bevis: `tmp/number-line-qa/space-result.json`. Eksport etter prøven: `tmp/number-line-qa/private/verified-export-20261206`; tidligere oppsett og eksporter er bevart. Den egne lokale app-prosessen er stoppet.

Faktisk PDF-utskrift er ikke manuelt kontrollert i denne runden. Papirmarkup, separate fasitsider, sideinndeling og fravær av elevsvar i papir er automatisk kontrollert. Ingen produksjonsbygg eller liveprøve er utført.

## Tilbakeføring og videre publisering

Appkilde er oppgitt over. Regelkilder er uendret: Firestore `b2e74899`, Storage `87a78afb`; sist dokumenterte produksjonsregelutgivelser er henholdsvis `e01955a` og `21498da`. Ingen regler er utrullet.

Ved eventuell tilbakeføring etter at nye svar er tatt i bruk, behold lesestøtten for `{value, format}` og vis `value` i et enkelt felt. En full retur til eldre kode uten lesestøtte vil skjule nye svarobjekter. Ingen migrering eller sletting av elevsvar skal utføres. Ved senere publisering avstemmes fersk master og aktiv produksjonskilde, slik at øvrige godkjente leveranser og lydinnstillinger beholdes.

## Utgivelseskandidat etter publiseringsgodkjenning

Produkteier har uttrykkelig godkjent push/publisering på 321school.com og vil prøve PDF videre live. Verifisert GitHub-master `6264e817` og den aktive grammatikkdelingen `6860ff89` er tatt inn i kandidaten. Grammatikkdeling og lydkode er identiske med den publiserte kilden. Begge bokmålslydbryterne ble lest tilbake som true og språklisten som `en,pt-BR` før utrullingen.

Hovedagentens manuelt kontrollerte utskriftsrettelse `5a11e7c3` er tatt inn som `78e4c45b`. Den bruker tomrommet over tallinjen i plasseringsoppgaver. De faktiske kontroll-PDF-ene i `output/pdf/tallinje-a4-20261206` ble kontrollert med PDF-verktøy: sju oppgaver på én A4-side uten fasit, to sider med separat fasit. Førstesiden ble gjengitt og visuelt kontrollert. Hovedagenten bekreftet også 15 plasseringsoppgaver fordelt 7 + 8 på to elevark og fasit på side 3. En alternativ lokal CSS-komprimering er forkastet. Den midlertidige egenutskriftssiden er fjernet og inngår ikke i leveransen.

**71 regresjonstester bestod uten feil** på den samlede kandidaten: Tallinje, tilbakemeldinger på tre språk med/uten støtte for elev/lærer, flersiders papir, felles tekststøtte/oversikt, Sannsynlighet og Tallrekker. Tidligere tester som forutsatte ett felt per brøk er tilpasset to felt og oppstilt visning. Etikettene har nå også eksplisitte feltkoblinger. Oversiktstesten inkluderer alle 22 generatorer. ESLint og diff-kontroll bestod. Produksjonsbygg med full TypeScript-kontroll og etterkontroll registreres ved publisering.

## Publisert på 321school.com

Appkilde **`25442925f929aeff789ae69fc46d560c4cb2e517`** er pushet til **`codex/number-line-fraction-release-20261206`** og publisert som READY-bygg **`dpl_8KNzay3YkRZRYr7D1Rzc6He3Bgs8`**. Ordinært Vercel-kildebygg bestod kompilering, full TypeScript-kontroll og produksjonsbygg. Fersk GitHub-master `6264e817`, utgivelsesgrenen og det aktive domenebygget ble kontrollert rett før byttet. Bare 321school.com ble flyttet; seks øvrige tildelinger/omdirigeringer er uendret. Begge bokmålslydbrytere er true, og `en,pt-BR` er bevart. Ingen Firebase-regler er utrullet; regelversjonene over gjelder fortsatt.

**76 offentlige kontroller bestod** etter publisering: Tallinje på tre språk, faktisk publiserte brøk-/desimalkomponenter og kontrollerte utskriftsstiler, generering av 15 oppgaver for alle fire oppgavemoduser og tre talltyper på tre språk, beholdte innganger til grammatikk og Sannsynlighet, ugyldige innstillinger (400) og anonyme lagrings-/leverings-/KI-kall (401). Første error-/fatal-oppslag hadde ingen treff. Bevis er bevart i arbeidskopiens `tmp/number-line-release-qa/live-check.json` og `publication.json`. Ingen reelle elevdata ble brukt. Produkteier tester videre live på `/nb/producer/math/number-line`.

Forrige domenebygg er `dpl_Gt6YvVd2QNVtYG3FSphJxJ1k6N2y` fra `6860ff89`. Det bevarer grammatikkdeling og øvrige funksjoner, men leser ikke nye Tallinje-svarobjekter. Ved tilbakeføring etter elevbruk må lesestøtten fra denne leveransen beholdes. Hovedagenten er varslet om fullført bytte og om at `25442925` må følge neste felles utrulling.
