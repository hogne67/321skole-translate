# Vinkler og vinkelregning

Ansvarlig spor og integrator: Mattegeneratorer. Grunnlag: verifisert GitHub-master `9f343043445c930f036a037af757fdf7917a57d5`, egen arbeidskopi og gren `codex/angles-generator-20261206`. Andre arbeidskopier, lokale endringer og leveranser er bevart. Hovedagenten er varslet før utvidelsen av typeregistre og felles elev-/lærervisninger. Ingen push eller publisering er bestilt i denne runden. Ved eventuell senere publisering må nyere aktiv kilde, blant annet grammatikk-KI `c5269fb5`, avstemmes på nytt.

## Funksjon og akseptkriterier

- Fire oppgavetyper: les av vinkelmåler, tegn en vinkel, klassifiser vinkler og finn manglende vinkel. Standard er avlesning; blandet må velges uttrykkelig.
- Tre nivåer: enkle vinkler i 15-graders steg; flere vinkler i 5-graders steg; hele grader og større vinkler. Høyere nivåer varierer retning og grunnlinje. Klassifisering omfatter spiss, rett og stump vinkel, deretter flat vinkel og på siste nivå også refleksvinkel og hel vinkel. Avlesning bruker en halvsirkelformet vinkelmåler; store refleksvinkler brukes i tegning og klassifisering.
- Manglende vinkler bruker rett linje og trekant på første nivå, samt vinkler rundt et punkt og firkant på høyere nivåer. Figurer med oppgitte mål er merket som ikke tegnet i målestokk.
- Tegning kan gjøres med peker/berøring, skyveknapp, piltaster og knapper for én grad. Vinkelbeinet lagres som en gradsverdi. Retting av tegning godtar inntil 2° avvik, opplyst for eleven. Avlesning, klassifisering og vinkelregning krever riktig verdi/type. Forklaring vurderes av læreren.
- Tydelig grønn/rød/ubesvart markering, skriftlig riktig svar og stiplet korrigeringsbein ved feil tegning. Elev og lærer bruker samme komponent og retting. Resultatsammendraget har stor skrift; levering gir fokus/rulling til sammendraget, med hensyn til redusert bevegelse.
- To kolonner på papir. Avlesning, tegning og blandet: 6 oppgaver på første ark og 8 på følgende. Manglende vinkel: 8 og 10. Klassifisering: 12 og 14. Antallsvelgeren har hele ark og eget antall. Fasit kommer separat; tegnefasiten har figurer. Elevsvar kommer ikke med i papirvisningen.
- Eksisterende knapper/hjelpere brukes for lagring, gjenåpning med innstillinger, utskrift og Space-deling. Generatoren er registrert i oversikten og Mitt innhold. Nye typer er `angles_worksheet` / `math_angles`, med eget `{value, working}`-svar. Felles konvolutt, identitet, medlemskap og tilgang er uendret.
- Bokmål, engelsk og portugisisk; eksisterende oversettelses- og opplesingsstøtte brukes for oppgavene og digitale huskeregler. Ekstra skala følger støttevalget på vinkelmåleren.

## Utførte prøver

68/68 tester bestod i den første samlede kjøringen for Vinkler, Klokka, Tallrekkers brøkfelt og felles lesestøtte/generatoroversikt. Etter justering av SVG-presisjon og sidekapasitet bestod 17/17 målrettede tester. Kjøringene overlapper. Målrettet ESLint for alle berørte kildefiler og full TypeScript-kontroll bestod, også etter siste kildeendring. Kjernetesten genererer og kontrollerer alle kombinasjoner av oppgavetype, nivå og språk, både riktige og ugyldige svar, vinkelsummer, grenseverdier, tegnetoleranse, ugyldige lagrede ark, gamle/ufullførte svarverdier, papir uten elevsvar, fasit, sideinndeling, tilgjengelige felt og samsvar mellom elev og lærer.

Den lokale nettleserprøven brukte en midlertidig komponent-/generatorrute. Den bekreftet pekertegning på 45°, tastatur/knapper, lagring og gjenåpning av tegnekladd etter sidelasting, og riktig resultat med 3 riktige og 1 feil / 75 %. Fokus flyttet til sammendraget, feil klassifisering viste riktig vinkeltype, og feltene ble skrivebeskyttet. Generatorens antallsvalg ga to klassifiseringsark med 26 oppgaver og aktiverte lagring/deling/utskrift etter generering. Små forskjeller i trigonometriske desimaltall mellom server og nettleser ble fjernet ved avrunding av SVG-koordinater; etter ny sidelasting var det ingen nye konsollfeil.

En separat API-prøve med eksisterende syntetisk lærer, elev og annen lærer bekreftet identisk åtteoppgaveark ved privat lagring, gjenåpning og Space-tildeling. Eleven fikk lese rommets øyeblikksbilde og korrekt Vinkler-renderer, mens privat original ble avvist. Tegnekladd og forklaring ble bevart. Innleveringen ga 6 riktige, 1 feil og 1 ubesvart / 75 %, og eierlæreren kunne lese identiske svar og retting. Uinnlogget lagring ga 401, ugyldig ark ga 400 og annen lærer fikk 403 ved lesing av innleveringen. Eksisterende testoppgaver ble ikke overskrevet.

Papirplass ble målt i nettleseren med de faktiske utskriftsstilene anvendt på skjerm, portugisisk tekst og to fulle elevark pluss fasit for alle fire typer og blandet. Elevsidene brukte 247–259 mm av tilgjengelige 273 mm ved A4/12 mm marg, uten overflyt i oppgaver. Tegnefasiten til 14 oppgaver brukte 229 mm. Et spesifisitetsproblem på klassifiseringsark nummer to og høyden på tegnefasiten ble rettet og målt på nytt. Dette er en kontroll av nettleserlayout; faktisk PDF-eksport i utskriftsdialogen er ikke manuelt prøvd.

Prøvene bruker isolert lokal app på port 3144 og demo-emulatorer på 18387/19387/19487, med uendrede kopier av appens regelkilder. Eksisterende kontoer/data er bare syntetiske. Eksporten ble tatt direkte fra verifisert egen hub på 14587 til `tmp/angles-qa/private/verified-own-export-20261206`. CLI-eksporten valgte en annen samtidig testhub og er ikke bevis for Vinkler-prøven. Tidligere eksporter og oppsett er bevart. Lokal dokumentasjon og bevis: `tmp/angles-qa/browser-result.json`, `space-result.json` og kontrolloggene. De midlertidige nettleserrutene er fjernet; prøvekildene er bevart lokalt. Den egne appen og de egne emulatorene er stoppet; andre prosesser er bevart.

## Avgrensning og tilbakeføring

Ingen produksjon, Firebase-regler eller tilganger er endret. Appens regelkilder er Firestore `b2e74899` og Storage `87a78afb`; sist dokumenterte produksjonsregelutgivelser er `e01955a` og `21498da`. Komplett manuell Space-knappflyt, faktisk PDF-eksport, liveprøve og ekte KI-tilbakemelding er ikke bekreftet av denne runden. Den syntetiske Space-prøven bruker appens ordinære API-er og den samme kanoniske elevadapteren som visningen.

Før publisering kan den avgrensede endringen reverseres i egen gren. Etter eventuell elevbruk beholdes leser, renderer og retting for `angles_worksheet`, slik at delte ark og lagrede svar fortsatt kan åpnes. Det kreves ingen migrering av eksisterende data.
## Publisering 6. desember 2026

Produkteier godkjente push og publisering på 321school.com. Mattesporet integrerte leveransen `744fe0a7` med verifisert master `c5269fb5`, nyere master `d7f32989` og den aktive grammatikkrevisjonen `f5817e39`. Publisert appkilde er `508405a9020079fe66ca2196099a476763d7326a`, pushet til `codex/angles-release-20261206`. Vercel-bygget `dpl_4DBTdEvozfz8icnxdtZZVFAkjWUH` er READY. Rett før byttet ble det bekreftet at aktiv kilde `f5817e39` er en forgjenger av publisert kilde.

Kun 321school.com ble tildelt det nye bygget. Tilbakelesing av alle sju offentlige tildelinger bekreftet at de seks øvrige byggenes tildelinger og alle omdirigeringer er uendret. Forrige bygg på 321school.com var `dpl_6Pp9EWJpGXuArwGqFj4sh2UDN3H3`. Tidligere klargjorte Vinkler-bygg `dpl_4UkQ5awuCSRUU71Sk4XJtDt7hU1E` og `dpl_GGPzU5zY7LdKpdUWwRs5TtUkyvkQ` ble ikke tildelt domenet.

17/17 målrettede tester bestod på `2e8e7063`; alle 28 filer fra Vinkler-leveransen er identiske i `508405a9`. Produksjonsbygget og TypeScript-kontrollen bestod. En valgfri bred matematikkjøring ble stoppet etter 366 beståtte og ingen feil; den kjøringen er ufullført og regnes ikke som en bestått full regresjonstest.

Etter publisering bestod 73 offentlige kontroller av generatorruter på tre språk, kompilert elevkomponent, utskriftsstiler, 30 genereringsvarianter, vinkelsummer, eksisterende generatorer/grammatikk og avvisning av ugyldige eller uinnloggede forespørsler. Første driftsoppslag på det publiserte bygget ga ingen error- eller fatal-treff. Detaljert, ikke-sporet bevis ligger i `tmp/release-qa/publication.json`, `live-check.json` og bygg-/testlogger i utgivelsesarbeidskopien.

Hovedsporets separate lokale PDF- og Space-prøve er registrert i felles plan: 14 identiske blandede oppgaver ga to A4-elevark uten fasit og en separat fasitside ved fasitvalg. Ordinær «Del til Space» med syntetisk lærer/elev bekreftet identisk lagret ark og romkopi, sperret stengt rom, elevåpning og tastaturjustering av vinkel. Den prøvde Vinkler-koden er bevart i publisert kilde. Produkteier prøver PDF og elevopplevelsen live.

Ingen Firebase-regler, miljøinnstillinger, identitet eller medlemskap er endret. Regelversjonene er uendret fra avgrensningen ovenfor. Ved behov kan bare 321school.com tilbakeføres til forrige bygg etter kontroll av fersk aktiv kilde; etter elevbruk må leser, renderer og retting for angles_worksheet bevares ved kodebasert tilbakeføring.
