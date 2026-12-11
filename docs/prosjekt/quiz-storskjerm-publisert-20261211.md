# Livequiz – publisering av skjermvisningen 11. desember 2026

Produkteier godkjente publisering av det lokale forslaget og vil prøve den faktiske quizen med PC og mobil. Ansvarlig spor og integrator: Design og internasjonalisering, denne chatten.

## Kilde og avgrensning

GitHub-master ble kontrollert til `11f390cb5e8a4b46fee964620d2b86438931226f`. To nye, isolerte arbeidskopier ble opprettet fra master og videreført til hvert aktivt kildegrunnlag. Ingen endringer i hovedarbeidsmappen ble tatt med.

| Variant | Aktiv kilde før endringen | Appkilde med quizvisning | Nytt bygg | Returbygg |
| --- | --- | --- | --- | --- |
| 321school.com | `d0099b338b83d60ce30a4f219cb6d645077fddb2` | `78bf3cdfb0ea334e84bc2ce15957c461f0f4aa44` | `dpl_2pNesejFSnHRg6waWntzKZ7M3tZe` | `dpl_Fte1rWZJph6KnQTAmAMF8DeY7w6D` |
| Øvrige aktive appaliaser | `28196c84893251fd12761f1e4028434028021d49` | `c31b37c84eb5b5711acdacf538759c61e841df9a` | `dpl_3qmtTosCvdX3t4JowHP3hRAiHJXo` | `dpl_CsXEh9F4TDs4uHkdttE7k6nH31Uq` |

Begge utgivelser endrer nøyaktig de åtte filene fra den godkjente appcommiten `96ba868b2f9c6106c9923138f924bf522f25556c`: skjermsiden, QuizScreen-komponenten, CSS, visningsmodell, tre tester og språkfilene for bokmål, engelsk og portugisisk. Alle åtte filer er kontrollert identiske med godkjent kilde. Forskjellen fra hvert aktivt grunnlag inneholder ingen andre appfiler. De ulike tidligere publiserte leveransene, inkludert Sorter sammen, er beholdt.

## Funksjon og prøver

Quizvisningen har større svarfelt i to kolonner, én kolonne på smal skjerm, fast lærerlinje i alle faser, QR-vindu, fullskjerm, fasit/forklaring og resultatpall. Svarfordelingen vises på skjermen først ved fasitvisning. Dette endrer ikke dataene som API-et returnerer. Eksisterende lydlogikk er beholdt. Direkte åpning bruker nå prosjektets konfigurerte Firebase-klient.

Typekontroll, målrettet ESLint, tre enhetstester per utgivelsesvariant og `git diff --check` bestod. Tidligere isolert nettleserprøve mot Auth-/Firestore-emulatoren omfattet tolv syntetiske deltakere, ekte lokale API-svar, manuell og automatisk fremdrift, neste spørsmål, avslutning, tre språk, QR-lukking, fullskjerm og skjermbredder 320–1920 px inkludert 640×360. Ingen produksjonselever eller produksjonsquizøkter brukes i denne kontrollen. Lydavspilling er ikke manuelt bekreftet.

Begge utgivelser bygges med Vercels produksjonsmiljø og `--skip-domain`. Produksjonsdomener flyttes først etter READY og kontroller av den leverte siden, JavaScript/CSS og forventede API-avslag. Lokale tester, emulatoroppsett, node_modules og miljøfiler er utelatt fra opplastingen gjennom eksisterende `.vercelignore`.

## Roller, data, regler og reversering

Endringen gjelder lærerens quizskjerm. Elevenes svarklient, quiz-API, poengmotor, identitet, medlemskap og innleveringsformat er uendret. Ingen nye samlinger eller datamigreringer. Ingen miljøinnstillinger eller Firebase-regler publiseres.

Appkildenes regelversjoner: Firestore `20c45115b2e7d51ded32d72798d5afde5bf5c77e` for 321school.com og `e01955a6fb8666e46ba73b929a43f457b85dcbb1` for fellesvarianten; Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` i begge. Dette er kildeversjoner; produksjonsreglene er ikke uavhengig lest eller endret i denne leveransen.

Ved tilbakeføring avstemmes domenene på nytt og de berørte appaliasene settes tilbake til hvert sitt returbygg. Eksisterende omdirigeringer bevares. Ingen elevdata eller quizsvar må endres ved tilbakeføring. Master og annet lokalt arbeid er urørt.

Endelige bygg og etterkontroll er registrert nedenfor.

Fersk avlesning under klargjøringen oppdaget at fellesaliasene ble flyttet til den allerede prøvde og publiserte portugisiske leserkilden 28196c84. Før domenebyttet ble denne kilden integrert i quizkandidaten. Diff mot ny aktiv kilde er fortsatt nøyaktig de åtte quizfilene; alle øvrige filer er identiske. Det første fellesbygget dpl_GP1NMWFXtY5hTWPyxnjrCbEEHnvD er dermed erstattet som utgivelseskandidat og har ikke fått produksjonsdomener. Typekontroll og quiztester bestod på nytt. Ingen upublisert grammatikkutvidelse tas med.

Også 321school.com ble flyttet av det samtidige sporet, til d0099b33 / dpl_Fte1rWZJph6KnQTAmAMF8DeY7w6D. Skolekandidaten ble derfor oppdatert til 78bf3cdf. Diff mot ny skolekilde inneholder fortsatt bare de åtte godkjente quizfilene. Første skolebygg dpl_3ub9GQJgsQWgDQPM9Mqzn42fFajz ble ikke tildelt hoveddomenet. Ingen uavklart lokal pilotendring er tatt med.

## Publisert og kontrollert

Begge endelige Next.js-produksjonsbygg er READY med full kompilering og TypeScript: skolebygget brukte omtrent 2 min 32 sek og fellesbygget omtrent 2 min 12 sek. 11 kontroller av hvert endelig beskyttet bygg bestod. De første kandidatene bestod dessuten 22 kontroller, men ble erstattet for å bevare samtidige publiserte leveranser.

321school.com er tildelt skolebygget. www.321escola.com.br, www.321skole.no og 321skole-translate.vercel.app er tildelt fellesbygget. Tildelingene er lest tilbake. Tre Vercel-omdirigeringer er bevart, og www.321skole.no videresender fortsatt fra appen til 321school.com/nb. 33 offentlige kontroller bestod på tre appadresser; leverte sider, JavaScript/CSS, tre språk, Live, Sorter sammen, ordsky og forventede 401/404-avslag inngår. Ingen produksjonsquiz ble opprettet eller startet som del av prøven.

Den publiserte quizinngangen ble åpnet i nettleser. Uinnlogget bruker fikk forventet innloggingsmelding, og ingen oppstartsfeil ble registrert i konsollen. På hoveddomenet ble den publiserte inngangen også åpnet. Den komplette lærer- og elevflyten er prøvd isolert med syntetiske data som beskrevet over; produkteier prøver faktisk økt med PC og mobil.

Første driftsoppslag etter aktivering viste ingen error-/fatal-grupper i et avgrenset kontrollvindu. Prosjektet har ingen konfigurerte loggdrains; leveransen bruker Vercels tilgjengelige loggoppslag, ikke kontinuerlig overvåking. Ingen nye monitoreringsoppsett er lagt inn.

Lokale kontrollbevis ligger under hovedmappens tmp/quiz-release-20261211: scope-final.json, initial-stage-checks.json, stage-checks.json, common-public-checks.json, public-checks.json og aliases-final.json. De er ikke lastet opp som appfiler. Kilde og rapport er lagret på egne codex-grener for skole- og fellesutgivelsen.
