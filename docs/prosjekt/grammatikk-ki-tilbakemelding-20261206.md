# Oppgavebasert KI-tilbakemelding for grammatikk – 6. desember 2026

Produkteier har bedt om at automatisk retting og forklaring per oppgave er hovedtilbakemeldingen, mens den valgfrie KI-kommentaren omtaler konkrete svar uten generell språkvurdering. Ansvarlig spor: Kartlegging og prøver.

## Kilde og implementering

Egen ren arbeidskopi `tmp/grammar-feedback-20261206`, gren `codex/grammar-feedback-20261206`, fra verifisert GitHub-master **`9f343043445c930f036a037af757fdf7917a57d5`**. Appcommit **`bb4a44e5c646049936c0b814cd42772811ca5d95`**.

Grammatikk ble tidligere sendt til den generelle instruksen som uttrykkelig ba om en språkseksjon. KI-ruten velger nå en egen instruks og et avgrenset faktagrunnlag bare for `grammar_test`:

- Faktiske svar vurderes med samme `gradeGrammar` og oppgavesnapshot som den ordinære rettingen. Resultatantall, valgte alternativer, fasit og eksisterende oppgaveforklaring sendes som grunnlag. Et eventuelt utdatert lagret summeringsfelt blir ikke brukt som ny fasit.
- Det fremgår at eleven har valgt ord/former, ikke skrevet setningene. Feil og ubesvart skilles. Oppgavenes CEFR-nivå og elevprofil sendes ikke som vurderingsgrunnlag. Ingen identitetsfelt legges til KI-inndata.
- Instruksen prioriterer automatisk retting/forklaring, begrenser omtalen til høyst to konkrete oppgaver ved feil og ett relevant øvingsråd, og bruker to korte seksjoner: Svarene dine og Øv videre (tilsvarende på engelsk/portugisisk).
- Generelle påstander om språk, skriftlig kvalitet, flyt, rettskrivingsevne, mestring og CEFR-nivå forbys uttrykkelig. Det samme gjelder en egen språkseksjon, påstander om at eleven skrev setningene og omtale av åpne oppgaver som ikke finnes.
- Ved alle riktige skal kommentaren bare omtale valgene i dette arket og foreslå å bruke de øvde ordene/formene i egne setninger. Ved ubesvarte oppgaver skal den foreslå å prøve disse, uten å tolke manglende svar som dokumenterte grammatikkfeil.

Ugyldig grammatikkgrunnlag gir 422 uten modellkall fremfor å falle tilbake til generell språkvurdering. Felles svar- og lagringskontrakt er uendret: valgfri `aiFeedback.text`, ordinær lærerkommentar og eksisterende atomisk lagring av innlevering/indeks. Automatisk resultat, elevens svar og oppgaveforklaringer skrives ikke om. Vanlig åpen skriving og øvrige oppgavetyper beholder tidligere instruks. Ingen ny automatisk KI-utløser er lagt til.

## Faktisk test

**39/39** tester bestod: 7 nye integrasjonstester gjennom den faktiske KI-ruten og 32 eksisterende tester for grammatikk, ferdigark, elevvisning, svarhint og utskrift. Full TypeScript-kontroll og målrettet ESLint bestod. En `let` i testfiksturen ble rettet til `const` etter første lint-kjøring; sluttkontrollen bestod.

Ruteprøven brukte eget prosjekt **`demo-grammar-feedback-20261206`** på lokal Firestore-emulator 8336, syntetisk lærer/elev og simulerte modellsvar. Ingen HTTP- eller leverandørkall var tillatt i testprosessen. Bare dette prosjektets syntetiske samlinger ble ryddet etter prøven; andre lokale prosjekter og forhåndsvisninger er bevart.

Kontrollert gjennom ruten:

- Det faktiske regresjonsmønsteret, 12 riktige og/å-valg, får smal grammatikk-instruks, konkrete antall og opprinnelige forklaringer. Resultat og elevsvar er uendret etter lagring; eksisterende lærerkommentar er bevart. Simulert, konkret KI-tekst ble lagret i både innlevering og indeks.
- 10 riktige / 1 feil / 1 ubesvart gir riktig underlag selv når et syntetisk lagret summeringsfelt er inkonsistent. Oppgavenes faktiske valg og fasit styrer underlaget; summeringsfeltet selv endres ikke.
- Eldre 10-verbsett og 15-substantivsett støttes. Forespørsel med engelsk og brasiliansk-portugisisk plattformspråk får riktig språkinstruks, mens norske oppgaver/svar beholdes.
- Ugyldig grammatikkgrunnlag gir 422 uten modellkall. Ingen KI-kall oppstår bare ved innlevering/klargjøring. Uinnlogget kall gir 401, annen lærer gir 403 og eksisterende romvalg med KI avslått gir 403 før modellen kalles.
- En ordinær åpen skriveoppgave bruker fortsatt sin tidligere instruks.

Detaljerte logger ligger lokalt i `tmp/local`. Testene verifiserer instruks, faktagrunnlag, tilgang og lagring med simulerte modellresultater. Det er **ikke** gjort en ny faktisk leverandørgenerering eller vurdert et nytt faktisk KI-svar. Ingen nettleserflate er endret; eleven beholder eksisterende retting og forklaring per oppgave. Nye KI-forslag bruker den nye instruksen, mens allerede lagrede lærer-/KI-kommentarer bevares.

## Data, reversering og neste steg

Ingen endring i identitet, medlemskap, tilgang, filregler, felles oppgave-/innleveringsformat, lærerens godkjenning eller forbrukskontroll. Eksisterende innloggings-, rolle-, rom-, skole-KI- og forbruksvilkår i ruten er bevart. Ingen migrering, nye elevprofiler eller samlet elevresultatlagring.

Appens uendrede regelkilder: Firestore **`e01955a6fb8666e46ba73b929a43f457b85dcbb1`**, Storage **`21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`**. Ingen regelutrulling eller miljøendring. Ingen push eller produksjonssetting er utført i denne oppfølgingen. Før eventuell publisering avstemmes fersk master, aktiv kilde og den delte KI-ruten med hovedsporet. Tilbakeføring av bare appcommitten gjenoppretter tidligere valg av instruks; alle eksisterende resultat-, kommentar- og innleveringsdata kan fortsatt leses.
