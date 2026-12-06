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

Appens uendrede regelkilder: Firestore **`e01955a6fb8666e46ba73b929a43f457b85dcbb1`**, Storage **`21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`**. Ingen regelutrulling eller miljøendring. Den lokale klargjøringen utførte ingen push eller produksjonssetting; den senere godkjente publiseringen er dokumentert nedenfor. Før eventuell publisering avstemmes fersk master, aktiv kilde og den delte KI-ruten med hovedsporet. Tilbakeføring av bare appcommitten gjenoppretter tidligere valg av instruks; alle eksisterende resultat-, kommentar- og innleveringsdata kan fortsatt leses.

## Godkjent publisering 6. desember

Produkteier godkjente deretter publisering for egen liveprøve. Aktiv kilde og GitHub-master var begge verifisert som **`9f343043445c930f036a037af757fdf7917a57d5`**, og 321school.com stod på fellesbygget **`dpl_4T5Qd8HKzRDFwV4QionMtnW9MLdM`**. En separat ren utgivelseskopi `tmp/grammar-feedback-release-20261206` ble opprettet fra fersk master. Den godkjente appdiffen og notatet ble tatt inn som `e78686f3` og `c5269fb5` på grenen `codex/grammar-feedback-release-20261206` (pushet).

**Faktisk publisert appkilde: `c5269fb5643eec9d7a58d3f2d87865eba8f82474`.** Hele kildetreet er identisk med den lokalt prøvde 38541f8f. Det foreligger derfor samme 39 beståtte tester med simulerte modellsvar; produksjonsklargjøringen introduserte ingen nye kodeendringer. Produksjonsbygget **`dpl_FR72NP54r2dxH7ppTtNhfU1XYXjF`**, URL `321skole-translate-fu2ilmx36-jan-hogne-christiansens-projects.vercel.app`, ble READY etter ordinær kompilering, full TypeScript-kontroll og statiske sider.

Den opplastede instruks-/underlagsfilen `src/lib/grammarTests/feedback.ts` ble funnet i Vercels kildemanifest med UID/SHA1 **`dceeb10208c9872e0367b8683b6b8a05396cc8cf`**, identisk med hele den testede lokale filen. Filinnholdsverktøyets separate svar var avkortet og ble ikke brukt som bevis for komplett tekst. Tre beskyttede sider – grammatikk, Tallrekker og Lytteprøver – svarte 200 med kandidatens bygg-ID.

Umiddelbart før domenebytte ble 321school.com og produksjonsinnstillingene lest tilbake: fortsatt fellesbygget 4T5Qd8HKzRDFwV4QionMtnW9MLdM, `READING_REALTIME_BOKMAL=true`, `LISTENING_REALTIME_BOKMAL=true`, `LISTENING_REALTIME_LANGUAGES=en,pt-BR`. Ingen innstillinger ble endret. Bare **321school.com** ble deretter flyttet til FR72NP54r2dxH7ppTtNhfU1XYXjF. Ny tildeling ble lest tilbake. Master og øvrige domener er ikke flyttet av dette sporet.

Faktisk livekontroll ga 200 med riktig bygg-ID for grammatikk, Tools, Lytteprøver, Tallrekker og Tallinje. POST uten innlogging til `/api/teacher/ai-feedback` ga 401 og utløste ingen modellgenerering. Første error-/fatal-oppslag for bygget var tomt. Dette er en innledende driftskontroll, ikke vedvarende overvåking.

**Ingen ny faktisk leverandørgenerering, produksjonskonto, oppgave eller innlevering inngikk i vår etterkontroll.** Produkteier utfører selv liveprøven av KI-svaret. Nye forespørsler for grammatikk bruker den nye instruksen. Allerede lagrede lærer-/KI-kommentarer endres ikke. Automatisk resultat og forklaringene per oppgave er bevart. De nye lokale rutetestene dokumenterer at rettingen, elevsvarene og eksisterende lærerkommentar ikke endres når et simulert KI-forslag lagres.

**Returpunkt:** `9f343043` / **`dpl_4T5Qd8HKzRDFwV4QionMtnW9MLdM`**. Dette bevarer Tallrekker-/Tallinje-lesere, skole-KI-kontroll, automatisk grammatikkdeling og lesing av 10/12/15-sett. Tilbakeføring gjeninnfører tidligere KI-instruks for grammatikk, mens kommentarer og innleveringer fortsatt bruker uendret format. Avstem fersk aktiv kilde og nyere leveranser før eventuell tilbakeføring. Ingen Firebase-regler ble publisert; kildeblobene er fortsatt Firestore e01955a6fb8666e46ba73b929a43f457b85dcbb1 og Storage 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c.

Hovedsporet fikk kilde og returpunkt før byttet og varsles om faktisk aktiv revisjon etter kontroll. Detaljerte livekontroller ligger i utgivelseskopiens lokale `tmp/release-checks`, utelukket fra opplasting. Lokale eiermiljøer og deres øvingsdata er bevart.
