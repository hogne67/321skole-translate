# Regnerekkefølge og parenteser

Ansvarlig spor og integrator: Mattegeneratorer. Produkteier bestilte fire oppgavetyper, tre nivåer, «Regn ut uttrykket» som standard og samme flyt for papir, lagring og Spaces. Egen arbeidskopi og gren: `tmp/order-operations-generator-20261207` / `codex/order-operations-generator-20261207`. Utgangspunkt er GitHub-master `d7f32989753fa9a9c6548eb61732e7cf11d967b2`, verifisert ved oppstart, med publisert matteoppsett og dokumentasjon `8a41824559da851724f3c1a9ac4b1b79023529b4` tatt inn. Det bevarer Funksjoner-appkilde `a97aa3f8` og Vinkler/grammatikk. Andre arbeidskopier og lokalt arbeid er bevart. Ingen push eller publisering er bestilt i denne runden.

## Funksjon og akseptkriterier

- Regn ut uttrykket er standard, nivå 1 og støtte på, med ett ark på 16 oppgaver. Støtten markerer første regneoperasjon og forklarer prioritet og venstre-til-høyre-regning.
- Sett inn parenteser bruker nøyaktig ett nytt parentespar, valgt med knapper for tallplassene før og etter. Tall og opprinnelige regnetegn beholdes. Alle gyldige plasseringer som gir målverdien, godtas.
- Finn regnetegnene bruker egne knapper i hvert tegnfelt. Nivå 1 har +, − og ×; nivå 2 også ÷; nivå 3 også potens. Alle gyldige kombinasjoner godtas.
- Finn og rett feilen viser en nummerert utregning med ett første feilaktig steg. Eleven velger stegnummer og oppgir riktig sluttsvar til originaluttrykket. Delene teller likt. Etter retting markeres det gitte feilsteget med tekst og rødt, i tillegg til markering av elevens svar.
- Nivå 1 har positive heltall og korte uttrykk. Nivå 2 har parenteser, alle fire regnearter og flere steg. Nivå 3 har negative tall, desimaltall og potenser. Blandede oppgaver velges aktivt.
- En avgrenset aritmetikkparser bruker vanlige prioriteringsregler, venstreassosiativ multiplikasjon/divisjon og addisjon/subtraksjon og høyreassosiative potenser. Ingen evaluering av JavaScript eller kjørbar elevtekst. Negative baser vises med parenteser. Deling på null, ugyldige uttrykk og ikke-endelige/for store verdier avvises.
- Genererte målverdier er endelige desimaltall med høyst to desimaler. Dermed blir ikke en avrundet eller irrasjonal målverdi skrevet som en eksakt likhet. Komma, punktum og begge vanlige minustegn godtas i tallsvar.
- Riktig, delvis riktig, feil og ubesvart vises med tekst og farge hos elev og lærer. Delvis utfylte tegn-/parentesvalg gir uttelling når de fortsatt kan fullføres til en gyldig løsning. Ugyldige komplette kombinasjoner gir ikke uttelling basert på et tilfeldig referansesvar. Forklaring vurderes av læreren.
- Stort resultatsammendrag får fokus og rulles frem etter levering, med støtte for redusert bevegelse. Svarene låses etter innlevering gjennom eksisterende flyt.
- To kolonner, identitetsfelt på første ark, fortsettelsesark og separat valgfri fasit med regnesteg/eksempelløsning. «Regn ut» har 16/20 oppgaver på første/neste ark; parenteser og tegn 10/12; feil og blandet 6/8. Hele ark og eget antall inntil 60 støttes. Papirarket viser ikke digitale elevsvar eller rettingsmarkeringer.
- Bokmål, engelsk og portugisisk. Eksisterende støtte for MathText, opplesing og oversettelse er brukt.
- Ny selvstendig type `order_operations_worksheet` / `math_order_operations` med svar `{values, working}`. Felles konvolutt, identitet, medlemskap, Firebase-regler og filtilgang er uendret. Nytypen er registrert i generatoroversikt, Mitt innhold, lagring/gjenåpning, forhåndsvisning/utskrift, Space-snapshot, elevkladd, retting og lærervisning. Mattesporet eier integreringen av den nye typens registre og visninger.

## Kontroller og funn

Siste samlede kjøring bestod 41/41 tester for Regnerekkefølge, Funksjoner, Vinkler og felles mattestøtte. Separat serverprøve av uinnlogget lagring bestod 1/1. Tidligere kjøringer overlapper og legges ikke til dette antallet. Testene dekker 45 kombinasjoner av modus, nivå og språk, løsbarhet, alternative gyldige svar, negative tall/desimalkomma, uavhengige kontrollverdier for prioritet og assosiativitet, feilaktige uttrykk og lagrede ark, delvis uttelling, sidetelling/nummerering, papir uten elevdata, elev-/lærersamsvar og riktig Space-adapter. Et eget regresjonspunkt krever Firestore-kompatible samlinger uten direkte arrays i arrays. ESLint for alle berørte kildefiler bestod. Full TypeScript-kontroll bestod etter lagringsrettelsen, med ferskt genererte rutetyper.

Første lokale Space-prøve avdekket at Firestore avviste regnesteg lagret som direkte nested arrays med 500. Dette ble rettet i nytypens egen struktur til objekter med `{tokens}`. Felles dataformat ble ikke endret. Etter rettingen bestod både hele den målrettede testsamlingen og den ordinære API-prøven.

Den bekreftede API-prøven brukte syntetisk lærer, elev og en annen lærer i egne demo-emulatorer. Samme åtteoppgaveark og innstillinger ble generert, lagret privat, lest tilbake og delt som Space-kopi. Eleven fikk romkopien med riktig renderer, mens privat original ga 403. Parenteskladd og forklaring ble bevart. Innleveringen ga 5 riktige, 1 delvis riktig, 1 feil og 1 ubesvart / 69 %. Eierlæreren fikk identiske svar og retting, mens annen lærer fikk 403. Uinnlogget lagring ga 401 og ugyldig ark 400. Eksisterende testoppgaver ble ikke overskrevet.

Nettleseren hadde tidsavbrudd under første kompilering, men ble tilgjengelig etter innlasting. En lokal komponentprøve bekreftet knapper for parenteser og tegn, en alternativ korrekt parentesløsning, og bevart kladd etter lagring/ny sidelasting/gjenåpning. Den viste 2 riktige, 1 delvis, 1 feil og 1 ubesvart / 50 %, riktige låste felt og markering av det gitte feilsteget. Fokus var på «Automatisk retting» og sammendraget var rullet frem til omtrent 96 px fra toppen. En syntetisk lærer åpnet deretter den faktiske generatoren, bekreftet standardvalgene, genererte seks blandede oppgaver på nivå 3, trykket «Lagre til mitt innhold» og «Del til Space» / «Del her» og fikk begge bekreftelsene. Dette er en vanlig knappflyt; elevkladden/innleveringen i rommet er prøvd gjennom API, ikke en full manuell elevøkt i romvisningen.

Papirplass ble målt med faktiske utskriftsstiler anvendt på skjerm, 186 mm innholdsbredde, portugisisk tekst, høyeste nivå, to elevark og separat fasit. «Regn ut» ga 16/20 oppgaver og sidehøyder 254,5/267 mm. Parenteser og tegn ga 10/12 og 248,5/253 mm. Feil og blandet ga 6/8 og 248,5/251,1 mm. Tilgjengelig A4-høyde med 12 mm marg er 273 mm. Ingen oppgaver hadde overflyt, og alle svar var med i fasiten. Dette er layoutmåling på skjerm, ikke faktisk PDF-eksport.

Utviklingsmiljøet hadde ett React-varsel om oppdatering før montering og Fast Refresh-feil mens koden ble endret. Etter at miljøet var ferdig lastet, kom ingen nye nettleserfeil under generator-, delings- og papirprøvene. Dette er ikke en bekreftelse av en produksjonsbygget nettleserøkt.

## Bevis, avgrensning og tilbakeføring

Kun syntetiske data, lokal app 3146 og demo-emulatorer Firestore 18389, Auth 19389 og Storage 19489 er brukt, med hub 14589 og demo-prosjekt `demo-math-feedback-20261205`. Eksport fra egen hub, verifisert mot egne porter, ga OK og er bevart i `tmp/order-qa/private/verified-export-20261207`. Egen app og egne emulatorprosesser er stoppet. Midlertidige nettleser-/papirruter er flyttet ut av appen og bevart i QA-mappen. Andre testmiljøer, prosesser og leveranser er bevart.

Ikke-sporet bevis: `tmp/order-qa/space-result.json`, `browser-result.json`, `paper-layout.json`, `space-flow-final.log` og lokale server-/emulatorlogger, samt `tmp/regression-final.log`, `save-final.log`, `typecheck-final.log` og `lint-final.log`. Kontotilgang, eksporter, QA-ruter og logger skal ikke med i en produksjonsutgivelse.

Appens regelkilder er Firestore `b2e74899` og Storage `87a78afb`; sist dokumenterte produksjonsregelutgivelser er `e01955a` / `21498da`. Ingen produksjon, Firebase-regler, tilganger eller miljøinnstillinger er endret. Faktisk PDF-eksport, produksjonsbygg og full manuell elev-/lærerøkt i Space er ikke bekreftet av denne runden.

Før publisering kan egen commit reverseres. Etter elevbruk må leser, renderer og retting for order_operations_worksheet bevares ved tilbakeføring, slik at delte ark og elevsvar kan åpnes. En eventuell senere publisering avstemmes mot fersk master og aktiv domenekilde.
