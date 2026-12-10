# Ordsky publisert 10. desember 2026

Ansvarlig spor og integrering: Design og internasjonalisering, denne chatten. Produkteier godkjente publisering av det lokale ordskyforslaget for utprøving med klassen.

## Avgrensning og grunnlag

Begge arbeidskopier startet fra verifisert GitHub-master 11f390cb5e8a4b46fee964620d2b86438931226f. Eksisterende publiserte varianter ble bevart før appcommit a9e9f9da ble lagt på. Fellesvarianten bygger videre på 73782748 (publisert app 79308c42). Hoveddomenet bygger på 73056e41 og den eksakte kilden fra dagens publiserte bygg dpl_3CaVUkFDf28sXX1Fp3NfLaumTvrV; fem allerede publiserte filer er bevart i kildecommit 127399d8.

Utgivelsen endrer bare åtte ordskyfiler: storskjermsiden, komponent og CSS, pakkefunksjon med tester og tre språkfiler. Sammenligning av 1982 kildefiler fra hoveddomenets produksjonsarkiv fant bare fire endrede eksisterende filer innenfor godkjent omfang; fire nye ordskyfiler kommer i tillegg. Forslagskoden er identisk mellom variantene. Annet lokalt arbeid er ikke tatt med. Master er ikke endret.

Berørte roller og data: lærer/vert får ny visning. Deltakere sender ord gjennom uendret flyt. Ingen API-, identitets-, medlemskaps-, datamodell- eller regelendring. Ingen produksjonsdata ble skrevet under verifikasjonen.

## Publiserte appversjoner

| Variant | Appcommit | READY-produksjonsbygg |
| --- | --- | --- |
| Felles | b8a01012ab784ef09b1a30487d0b2ee85c6fba8d | dpl_9azBMwUmpWvT3vAo7A35Rc6dJqre |
| 321school.com | ca7a93a569c4e2bcaa3f8e54a429b15334765d82 | dpl_DRTxZQnhkAZHgWHhXzoKxL5QzRCK |

Produksjonsbygg ble laget med --prod --skip-domain i prosjekt prj_HtOBLrjRpLLLiAU4OBhplQokaAt2, team team_XnPrVhARNU5Iz7hyNo7arXcU. Etter kandidatkontroll ble de fire aktive domenetildelingene flyttet. Alle sju tildelinger ble lest tilbake. Eksisterende Vercel-omdirigeringer og automatisk domenetildeling er ikke endret.

## Faktisk kontroll

- Seks algoritmetester, TypeScript for berørte filer og avhengigheter, ESLint og git diff --check bestod i lokal leveranse.
- Nettleser: 40/41 ord uten overlapp eller avkutting, lys/mørk visning, QR av/på, ordliste og tastaturflytting. Mobil 390 og 320 px kontrollert. Ingen overflyt på storskjerm etter kantrettingen.
- Lokal ordinær deltakerside sendte ett eksisterende og ett nytt ord; tellere og sky oppdaterte seg.
- Lokal syntetisk lærerinnlogging, autentisert start, timer og aktiv innsending bestod. Innsending etter tidsutløp ga 409. Nettleseren viste Avsluttet, Tiden er ute og rolig sky etter utløp. Engelske og portugisiske kontroller ble lastet og kontrollert i nettleseren.
- Lokale avvisninger: tomt ord 400, lobby/avsluttet sesjon 409, ukjent sesjon 404 og start uten innlogging 401.
- Uendret PDF-endepunkt ga 200 application/pdf med gyldig payload. PDF-layouten er ikke endret eller visuelt gjennomgått her.
- Begge Vercel-bygg bestod. Ti kandidatkontroller bekreftet alle tre språk, ny DOM/CSS/komponentkode samt bevart Live og Studio.
- Etter byttet bestod 15 offentlige kontroller av de tre språkene, levert ordskykode og bevart Live/Studio på de tre direkte offentlige adressene. Fire 308-omdirigeringer bestod i tillegg.
- Første error/fatal-oppslag for hvert nytt bygg ga ingen grupper i 15-minuttersvinduet. Dette er en etterkontroll, ingen løpende overvåking.

Bare syntetiske data i demo-wordcloud-design ble brukt til innsending og tidskontroll. Klassen prøver den faktiske flerenhetsøkten etter publisering.

Kontrollbevis ligger lokalt i fellesarbeidskopiens .vercel/wordcloud-scope.json og .vercel/wordcloud-check/{staged,public}.json. Syntetisk start-/timerbevis ligger i forslagsarbeidskopiens tmp/release-qa.json. Logger, demooppsett og lokale nøkler er ekskludert fra bygg og commits.

## Regelversjoner, begrensninger og tilbakeføring

Ingen Firebase-regler er deployet. Uendrede Firestore-kilder: felles e01955a6fb8666e46ba73b929a43f457b85dcbb1, hoveddomenet 20c45115b2e7d51ded32d72798d5afde5bf5c77e. Begge Storage-kilder: 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c. Dette er appens regelkilder; aktive produksjonsregler er ikke avlest på nytt i denne UI-utgivelsen.

Skyen viser inntil 42 ord, og kan vise færre på trange flater; telleren og Alle ord forklarer og supplerer. API-ets eksisterende grense på siste 300 svar er uendret. Visningsvalg og manuelle plasseringer gjelder den åpne siden. Pause, moderering og skjuling av svar inngår ikke.

Ved tilbakeføring settes 321school.com tilbake til dpl_3CaVUkFDf28sXX1Fp3NfLaumTvrV og de tre øvrige aktive tildelingene til dpl_4dhAMQDbxGtbL5uBQmfBFDFELYdG, etter kontroll av eventuelle nyere utgivelser. Ingen datatilbakeføring er nødvendig.