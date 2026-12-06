# Grammatikk og rettskriving – lokal versjon 2

Nyere lokal kandidat: [nivåtilpassede ferdigark A1 Start–B2 og ryddigere venstrekolonne](grammatikk-nivaark-20261206.md). Eldre C1-/C2-sett forblir lesbare og redigerbare.

Ansvarlig spor: Kartlegging og prøver. Produkteiers oppdrag 30. november 2026: velg språk, område, emne og nivå før innhold åpnes, med 12 oppgaver som standard og samme utskrift/Spaces-flyt. Arbeidskopi/gren: `codex/grammar-practice-v2-20261130`. Grunnlaget er ferskt verifisert GitHub-master `e4ee950bcc4152530e50a16f9efb414409175851` med forrige lokale levering `0b2d8d8` som `0d41696`. Sluttcommit følger leveransen. Ingen push eller produksjonssetting.

## Avgrensning og aksept

- Felles navn på verktøykort, editor, grammatikkarket og innholdstypen i Mitt innhold: Grammatikk og rettskriving.
- Mattegeneratorenes arbeidsdeling: valg til venstre, oppgaveark til høyre, samlet på smale skjermer.
- Eget øvingsspråk, uavhengig av plattformspråket. Bare bokmål tilbys nå. Områdene er rettskriving og grammatikk; emnene er og/å, den/det, verb, substantiv og eksisterende blandet ordvalg. Tegnsetting eller andre uferdige språkpakker presenteres ikke som tilgjengelige.
- 12 som standard, med 10/12/15 som valg. Oppgaver vises først etter Hent oppgaveark eller Lag med KI. Eldre ferdigsettlenker åpner valgene; eldre lagrede `?edit=`-lenker åpner selve settet.
- Ferdige, redigerbare A2-ark for alle emnene. Andre nivåer bruker KI. A2-innhold ommerkes ikke til et annet nivå. En ny fane bevarer det åpne utkastet.
- Samme `grammar_test`, versjon 1, MCQ-felter, privat lagring, romsnapshot og ordinær innlevering. Kun grammatikkens antallskontroll utvides. KI-skjema, målformer, rekonstruksjon og uavhengig kontroll krever valgt antall. Eldre KI-klient uten antall får fortsatt 10.

## Faktisk prøve

Separat lokal app på `http://127.0.0.1:3120/nb/tools/grammar-tests`, med eget demo-prosjekt og Auth/Firestore/Storage-emulatorer på egne porter. Vanlig lærer og elev samt kontrollærer er syntetiske. Identiteter, rom og resultatdata forblir lokale. Produkteier godkjente bruk av eksisterende KI-tilkobling og én prøve med syntetiske oppgaver, og godkjente avklaringsmeldingen til hovedagenten. Hovedagenten bekreftet omfanget og integreringsansvaret.

- 24/24 målrettede tester bestått: eksisterende grammatikk- og utskriftstester samt ny dekning for alle emner, antall og nivåers genereringskontrakt. TypeScript og målrettet ESLint bestått.
- Vanlig lærerflyt bestått: kort → tom arbeidsflate → valg → Hent oppgaveark → 12 redigerbare setninger → lagring → gjenåpning → deling. Eldre sett med 10 åpnes korrekt. Utkastet bevares ved ny fane. Kartleggingsinngangen åpner samme valgfase.
- Engelsk og portugisisk plattform viser fortsatt bokmål som tilgjengelig øvingsspråk og åpner ingen oppgaver automatisk. Alle øvrige emner er hentet i nettleseren, inkludert 10 og 15 oppgaver. Mobil på 390 px har ingen horisontal overflyt før/etter henting.
- KI-klientens språk, emne, nivå, tema og 12 som antall er kontrollert; avbryt før server og avbryt under åpning fungerer.
- Den ene reelle, avtalte KI-prøven bestod teknisk og gjennom den automatiske innholdskontrollen: HTTP 200, bokmål, B1, verb, 12 oppgaver, én klientforespørsel, ca. 68,8 sekunder. Dette beviser flyten og antallet; lærerens språklige gjennomgang er fortsatt nødvendig. Den manuelle gjennomgangen fant blant annet uheldig plassering av «allerede», feil stor bokstav og en gjentatt svarform i konteksten. Videre språklig kvalitetskontroll følges opp separat; ingen ny leverandørprøve er kjørt utover den avtalte.
- Elevark og separat fasit for 12 og/å-oppgaver er rendret og visuelt kontrollert: ett A4-ark hver, alle oppgaver med. Et verbark med 15 oppgaver gir to sider, med siste oppgave intakt.
- Reell lokal deling og elevinnlevering: 11 riktige, 1 feil, 0 ubesvart. Samme 11/12 og 92 % vises hos elev/lærer og ligger i både rommets innlevering og innleveringsindeksen.
- Tilgangsavvisninger bestått: uinnlogget privat lesing 401, annen lærers lesing 404, deling til/fra fremmed rom 403 og innlevering til feil rom 403. KI uten innlogging 401; språk og antall utenfor tilbudet 400. Før aktivering ble manglende KI-tilkobling avvist med 503 uten leverandørkall.

Detaljerte rapporter og syntetiske konto-/resultatdata ligger bare lokalt i testmiljøet. Ingen innlogginger eller nøkler er lagt i prosjektfilene. KI-nøkkelen er ikke kopiert til kandidatens kilde eller kontofil.

## Versjoner og tilbakeføring

Firestore Git-blob `e01955a6fb8666e46ba73b929a43f457b85dcbb1` og Storage Git-blob `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` er identiske med grunnlaget og emulatorkopiene. Ingen regler, elevidentitet, medlemskap eller tilgangsmodell er endret/publisert. Lærer/elev bruker eksisterende private innholdsdokumenter, romoppgaver og innleveringer; ingen aggregert elevprofil eller migrering.

Kompatibilitetscommit `65154ac053ff8d7e763503f5c1b1ceb9e50a33fb` er skilt ut før resten av funksjonen. Leser og retter fra akkurat denne revisjonen er prøvd mot alle 15 kombinasjoner av emne og antall. Den kan fortsatt lese nye lagrede 12/15-sett. Tilbakeføring til `e4ee950` alene er ikke et gyldig produksjonspunkt for disse settene, siden den krever 10.

Før eventuell produksjon må hovedsporet velge et tilsvarende kompatibelt tilbakeføringspunkt og bevare Feide-kontrollen fra oppdatert master i + Ny oppgave. Eierprøve og integrerings-/produksjonsbeslutning gjenstår. Lokalt kan bare denne forhåndsvisningens prosesser stoppes; forrige versjon på 3118 er bevart. Ingen datamigrering eller endring av regler er nødvendig.
