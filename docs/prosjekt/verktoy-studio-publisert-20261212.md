# Verktøy og Studio – publisering 12. desember 2026

Ansvarlig spor og integrering: Design og internasjonalisering, denne chatten. Produkteier godkjente publisering av siste lokale forslag, med bare avtalte endringer. Verifisert GitHub-master er 11f390cb5e8a4b46fee964620d2b86438931226f. Kilde er lokal 67b4eafe, 76f4f0a2 og siste tekstjustering 1b16dd47.

## Kilder og tilbakeføring

| Variant | Aktivt grunnlag | Ny app | Klargjort bygg | Returbygg |
| --- | --- | --- | --- | --- |
| Skole | d2aff207 | d271a68a98b0980476b74016521e1cc92ebd388c | dpl_4qcWNCRN3rkU2aHczRLKGsouGEAN | dpl_4QuumPHG6bTR9d9fAdPEbyX32YjF |
| Felles | 6206ff08 | 367fe8bf73732441c3332ea4aac7e8cffef039f5 | dpl_ApUdCJSbs8zUi66ZgReyoJ1YN9YQ | dpl_8ziDRFZiH5csqRisek9YGwqHyoEB |

Bare ti appfiler endres mot hver publiserte kilde: verktøysiden, Studio-komponent/CSS, Verktøy-komponent/CSS, to nye felles illustrasjonsfiler og toolsIndex på nb/en/pt. De sju kode-/stilfilene samsvarer eksakt med godkjent kilde. Bare avtalte title-/launchpad-felt endres i språkfilene; variantspesifikk grammatikktekst og alle andre tekster beholdes. Alle andre kildefiler er identiske med aktiv kilde. Master og hovedmappens øvrige lokale arbeid er urørt.

## Atferd og avgrensning

Verktøysiden heter Alle verktøy. Leksjonsmodulen sier Publiser, skriv ut eller del med klassen. Nye modultekster, varierte bredder og større Skriveverksted følger det lokale forslaget. Studio og Verktøy deler Skriveverksted-illustrasjon og tekst; Skriv til bilde deler gruppefoto, bildesymbol og Studio-tekst. Lag kurs får eksisterende lærerfoto og kurssymbol. Ingen bildefiler er endret eller nyprodusert. Språk og støtte og alle 16 verktøydestinasjoner beholdes.

Ingen funksjonslogikk, API, identitet, medlemskap, oppgave-/innleveringsformat, Firebase-regler eller global miljøkonfigurasjon endres. Eksisterende lærer-/gjestevakter, Studio-tilgang og innloggingslenker er bevart. Skolens tre offentlige elevkodevalg settes ved bygging og kjøring, samt eksisterende private kjøretidsvalg. Dette gjentar aktiv konfigurasjon uten globale endringer. Regelkilder: Firestore 20c45115b2e7d51ded32d72798d5afde5bf5c77e (skole) / e01955a6fb8666e46ba73b929a43f457b85dcbb1 (felles), Storage 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c. Utrullede regelsett er ikke avlest på nytt.

## Kontroll før bygg

Typekontroll, målrettet ESLint og diffkontroll bestod i begge utgivelsesmapper. Nøyaktig ti godkjente appfiler er kontrollert. Lokal vanlig lærerflyt, skrivegenerator, anonym avgrensning, nb/en/pt og mobil/nettbrett/skrivebord er tidligere prøvd med syntetiske data i separat emulator. Dekorative bilder har tom alt, og fokusmarkering og redusert bevegelse beholdes. Se lokal rapport verktoy-tekst-moduler-lokalt-20261212.md i codex/tools-copy-layout-20261212.

Ved tilbakeføring leses domenene på nytt og nyere leveranser avstemmes før returbyggene i tabellen brukes. Omdirigeringsaliasene skal beholdes. Ingen datamigrering eller elevdata må reverseres.


## Publisert og kontrollert

Begge fulle Vercel-produksjonsbygg bestod, inkludert full TypeScript-kontroll, med Next.js 16.4.6 og status READY. Skolebygg tok omtrent to minutter, fellesbygg omtrent ett minutt. 19 kontroller per ferdig bygg bestod (38 totalt). Etter domenebytte bestod 57 offentlige kontroller: nb/en/pt-sider, faktiske sidepakker og oversatte tekster, CSS med felles illustrasjoner, ni eksisterende destinasjoner og to gjenbrukte WebP-bilder på hver av tre appadresser.

321school.com peker på dpl_4qcWNCRN3rkU2aHczRLKGsouGEAN. www.321escola.com.br, www.321skole.no og 321skole-translate.vercel.app peker på dpl_ApUdCJSbs8zUi66ZgReyoJ1YN9YQ. Alle sju produksjons-/omdirigeringsalias ble lest tilbake og bekreftet. De tre eksisterende omdirigeringsaliasene beholdt dpl_EpwEh92ZfSNkerbuz6Ksza4PmdSo. Fire eksisterende HTTP 308-omdirigeringer bestod; www.321skole.no beholder eksisterende videresending til 321school.com/nb.

Vanlig innlogget lærerflate ble kontrollert i produksjonsnettleseren etter ny innlasting: Alle verktøy, siste leksjonstekst, større Skriveverksted, bildevalg og Studio med samme Skriveverksted-tekst/illustrasjon ble bekreftet. Skjermbildene viste lastede moduler og gruppefoto. Ingen innhold ble opprettet eller elevdata endret i produksjon. Mobil/nettbrett er prøvd i det lokale forslaget, ikke gjentatt på produksjonsdomenet.

Aggregert error/fatal-søk for begge nye bygg de siste 15 minuttene ga ingen registrerte grupper ved sluttkontroll. Dette er et øyeblikksbilde og ingen garanti for senere trafikk. Ingen åpne spørsmål blokkerer leveransen. Appcommits er pushet på egne codex/tools-studio-school-release-20261212 og codex/tools-studio-common-release-20261212. Denne rapporten lagres i egne dokumentasjonscommits etter appbyggene.
