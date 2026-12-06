# Kartlegging og prøver – lokal forhåndsvisning av Grammatikkøving

Dette notatet gjelder første lokale versjon. [Andre lokale versjon: Grammatikk og rettskriving](grammatikk-rettskriving-lokal-v2.md) erstatter direkteåpningen og ti som standard med valg av innhold og tolv oppgaver.

Ansvarlig spor: Kartlegging og prøver. Avgrenset eierleveranse 30. november 2026, koordinert av hovedsporet. Grunnlag: verifisert GitHub-master `e4ee950bcc4152530e50a16f9efb414409175851`. Egen arbeidskopi og gren `codex/grammar-practice-preview-20261130`. Endringen er bare en lokal forhåndsvisning; ingen push eller produksjonssetting inngår.

## Leveranse og aksept

- Eget kort «Grammatikkøving», merket Bokmål og Beta, på `/tools`.
- Direkteinngangen `/tools/grammar-tests?preset=og-aa` åpner ti redigerbare setninger uten KI-kall. Fem svar er «å», fem «og», uten fast veksling. Hvert svar har en kort forklaring. Hver åpning får en egen kopi.
- Kartleggingsinngangen og eldre `?edit=`-lenker bruker fortsatt samme editor. Et lagret sett har forrang dersom lenken også inneholder et ferdigsettvalg.
- Ferdigsettet har synlig åpen-status. En ny kopi åpnes i ny fane, slik at utkastet bevares. «Avbryt» er tilgjengelig ved åpning og lagring også med KI-valgene lukket.
- Tematilpasset KI-generering finnes bak eget valg og beholder nivåer, oppgavetyper og serverkontroll.
- Vanlig lagring, Mitt innhold, separat elevark/fasit, deling til Spaces og ordinær innlevering/automatisk retting gjenbrukes. Utskriftsregler for grammatikk bevarer arkets overskrift selv om Space-velgerens CSS skjuler appoverskrifter.

## Faktisk kontroll

Isolert lokal app med Auth-, Firestore- og Storage-emulatorer, demo-prosjekt og syntetisk lærer, elev og kontrollærer. Ingen produksjonsdata eller leverandørnøkler er brukt. Roller prøvd: innlogget lærer, rommedlem/elev, annen lærer og uinnlogget bruker.

- 21/21 målrettede tester bestått: `node --import tsx --test lib/grammarTests/grammar.test.tsx lib/grammarTests/practice.test.ts lib/readingTests/print.test.tsx`.
- Typekontroll `tsc --noEmit` og ESLint på berørte TS/TSX-filer bestått.
- Vanlig nettleserflyt bestått: innlogging → kort → ferdigsett → redigering → lagring → gjenåpning, eldre lagret sett, kartleggingsinngang, separat KI-valg og bevaring av utkast i ny fane. Null kall til KI-generering og ingen nettleserfeil i denne flyten.
- Mitt innhold viser lagrede ferdigsett. Avbryt under åpning er prøvd med forsinket nettverksforespørsel; ingen falsk API-respons ble brukt. Avbryt under lagring er synlig med KI-valgene lukket.
- Elevark og separat fasit generert som A4-PDF fra appen, visuelt kontrollert; begge har alle ti oppgavene. Elevarket viser ingen svar/forklaringer, fasiten viser begge deler. Det uendrede ferdigsettet gir ett ark for hver.
- Reell deling til syntetisk Space og ordinær elevinnlevering bestått. Ni riktige og ett bevisst feil svar gir 9/10 i elev- og lærerflate og i både rommets innlevering og innleveringsindeksen. Settet lagres privat, og oppgaven har eget snapshot med ti oppgaver.
- Fem forventede avvisninger bestått: uinnlogget lesing 401, annen lærers private lesing 404, annen lærers deling til rom 403, deling til fremmed rom 403 og elevinnlevering i feil rom 403.

Detaljerte lokale rapporter, PDF-er, syntetiske identiteter og innlogging ligger kun i testmiljøets lokale mappe; tilgangsopplysninger inngår ikke i prosjektfilene.

## Versjoner, avgrensning og reversering

Appgrunnlaget er `e4ee950`; den konkrete kandidatcommitten følger leveransen. Firebase-reglene er uendret og byte-identiske med dette grunnlaget: Firestore Git-blob `e01955a6fb8666e46ba73b929a43f457b85dcbb1`, Storage Git-blob `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`. Ingen regler er publisert. Felles innholds-/innleveringsformat, elevidentitet, medlemskap og filtilgang er uendret. Ingen migrering eller samlet elevprofil.

Åpent før eventuell produksjon: eierprøve og hovedsporets integrering/gjennomgang. KI- og lydleverandørkall er ikke kjørt i dette lokale miljøet; eksisterende integrasjon er bevart. Første lokale Next-kompilering av innlogging tok 61 sekunder; nettleserprøven ble kjørt med oppvarmede sider og romsligere navigasjonsfrister. Den eldre integrasjonstestfilen er bundet til et annet emulatorprosjekt og port; den ble ikke flyttet til dette miljøet. Normalflyt og avvisninger er i stedet prøvd mot reelle lokale API-er og emulatorer.

Reversering: stopp bare prosessene for denne forhåndsvisningen og forkast kandidatgrenen, eller reverser kandidatcommitten etter eventuell senere integrering. Lagrede ferdigsett bruker eksisterende format og krever ingen datamigrering eller endring av regler.
