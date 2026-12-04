# Offentlig Foreldre-side med moduldesign

**4. desember 2026 · Design og internasjonalisering · Lokal kandidat, ikke publisert.**

Produkteier bestilte Foreldre-siden som neste trinn etter den felles offentlige navigasjonen. Egenproduserte opplegg rundt barnets interesser, språk og nivå skulle komme tydelig fram. [Felles plan](plan.md) · [Parents-sporet](parents.md) · [Forrige leveranse: offentlig topnav](offentlig-topnav-20261204.md).

## Revisjoner og ansvar

- Verifisert GitHub-master ved oppstart: `2302fea53d663d980020504aa35318d29710883c`.
- Separat arbeidskopi: `tmp/public-parents-20261204`, gren `codex/public-parents-20261204`.
- Grunnlaget bevarer den godkjente forsideendringen og topnav-leveransen som `cff297b5` → `c6c9f1fd` → `596b7840`, tilsvarende tidligere leveranse `c936de63` → `83b8dff0` → `2cd61346`.
- **Appkandidat: `668f151c9c5c065d2eff8895d04fbb4e24f3bf7d`.**
- Uendrede regelkilder: Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1`, Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`. Ingen regelutrulling er utført.

Dette sporet eier offentlig side og modulkomponenter. Parents-sporet eier funksjonene inne i plattformen. Ingen elevidentitet, medlemskap, brukerprofil, tilgangsregel, API, kvote eller betalingsfunksjon er endret. Ingen oppdrag er sendt til andre spor.

Hovedagenten eier senere integrering og utrulling. Kandidaten er bygget fra master med eksplisitte designavhengigheter, og må ikke erstatte nyere produksjonsarbeid. Ved publisering må blant annet Parents-dashbordkjeden `d55aaba` → `3f4e948` → `1b23d7c` og øvrige godkjente, publiserte endringer bevares. Foreldre-commiten avhenger av den felles topnav-leveransen, men trenger ikke at de samme patchene legges inn to ganger.

## Side og komponenter

Ny offentlig adresse: `/{locale}/for/parents`, tilgjengelig på nb/en/pt under den felles topp- og bunnmenyen. Menypunktet «Foreldre» og forsidens «Les mer»-vei for foreldrerollen peker til den nye siden. Appens `/parent` er beholdt.

Siden inneholder en varm introduksjon med eksisterende bilde `public/landing/parents_study.jpg`, en fremhevet modul om å lage egne opplegg, ferdige oppgaver, mål, familierom, hilsener, lesing/lyd og trygg bruk. «Lag egne opplegg» beskriver at forelderen velger tema, språk og nivå og gjennomgår innholdet før bruk.

Den interaktive demonstrasjonen har tre interesser og to tekstnivåer: dinosaurer, fotball og verdensrommet, med korte og lengre tekster. Alle 18 varianter på de tre språkene er ferdigskrevne eksempler med tre spørsmål hver. De kaller ingen KI-tjeneste, bruker ingen kvote og lagrer ingen data. Eksempelmerking skiller demonstrasjon fra arbeidet som utføres inne i plattformen.

Målmodulen lar besøkende prøve fremdrift fra 2 til 5 lesestunder og starte på nytt. Forklaring av mål utvides på siden. Familierommet har en merket illustrasjon og dialog med tre oppstartstrinn. Lydmodulen forklarer eksisterende støtte uten å starte avspilling. Trygghetslenken leder til eksisterende Trust Center. Ingen nye sikkerhets- eller gratisløfter er lagt til.

Gjenbrukbare komponenter er `ModuleGrid` med 1/2/3 kolonner, `PublicModule` med farge- og breddevarianter, `PublicDisclosure` og `PublicDialog`. Siden serverrendres; klientkomponenter er avgrenset til demonstrasjoner og dialoger. CSS er lokalt avgrenset.

Dialogen bruker nettleserens [native dialogmekanisme](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog), med eksplisitt Tab/Shift+Tab-avgrensning, Escape, synlig lukkeknapp og tilbakeføring til åpningsknappen. Bakgrunnen holdes på samme bredde og rulleposisjon. Lange dialoger ruller inne i vinduet med synlig lukkeknapp. Ingen nye biblioteker er installert.

Startlenkene bruker eksisterende `/{locale}/login?mode=signup&next=/{locale}/parent`, med korrekt URL-koding. Bibliotek og priser bruker dagens innganger. Oppstartssiden velger ikke rolle eller endrer konto automatisk.

## Faktisk verifikasjon

| Kontroll | Resultat |
| --- | --- |
| TypeScript | Full `tsc --noEmit` bestod, inkludert de nye modulene og dialogen. |
| ESLint og diff | Målrettet ESLint og `git diff --check` bestod. |
| Tester | 9 tester bestod: eksisterende offentlige adresser og skille fra appflytene, menymål, aktiv Foreldre-side, språkstruktur og fullstendige tekstvarianter. |
| Nettleser, introduksjon og moduler | Visuelt gjennomgått på stor skjerm, 390 px og 320 px. Egenproduserte opplegg ligger rett etter introduksjonen. Modulene stabler i riktig rekkefølge på mobil. |
| Smal overskrift | Et avkuttet norsk sammensatt ord ble rettet med valgfritt orddelingspunkt og bryting som reserve. Ved 320 px var både overskriftens klientbredde og rullebredde 205 px. |
| Tema og nivå | Bytte til verdensrommet og A2 endret norsk forhåndsvisning og dialog. Portugisisk fotball/A2 viste riktig tekst og spørsmål. |
| Mål og utvidelse | Tre klikk ga 5 av 5 og fullføringsmelding; ny start ga 2 av 5. Målforklaringen kunne åpnes på siden. |
| Tastatur | Tab fra siste lenke gikk til lukkeknappen, og Shift+Tab gikk motsatt vei. Escape lukket dialogen og gjenopprettet fokus. |
| Rulleposisjon | Eksempeldialog beholdt 725 → 725 px. Lang mobildialog beholdt 1427 → 1427 px etter intern rulling. Familieromdialog beholdt 3568 → 3568 px. Siste prøve med fast lukkeknapp beholdt 1188 → 1188 px. |
| Lang dialog | Ved intern rulling på 315 px var lukkeknappen fortsatt synlig innenfor dialogen. Ingen sideveis rulling i den undersøkte mobildialogen. |
| Språk | Norsk, engelsk og portugisisk side, metadata, meny og eksempeltekster fungerte. Engelsk side ved 320 px hadde dokumentbredde 305 px uten overbredde. |
| Startlenke | Åpnet eksisterende «Foreldreportalen» med teksten «Opprett en foreldrekonto for å dele oppgaver og følge opp hjemme». Ingen konto ble opprettet og ingen vilkår ble akseptert. |
| Konsoll | Ingen registrerte klientfeil i avsluttende nettleserkontroll. |

Forhåndsvisningen kjører separat på port 3106 med det isolerte demo-oppsettet fra topnav-prøven. Ingen produksjonsnøkler, elevdata, familiedata eller faktisk generering er brukt. Demonstrasjonene er ikke en ny backendflyt. Registrering, innlogging og oppretting av faktiske opplegg er ikke prøvd ende til ende i dette oppdraget. Ingen komplett produksjonsbygging eller publisering er utført.

## Neste vurdering og reversering

Produkteier kan vurdere ordlyd, rekkefølge og samspillet mellom egne opplegg, ferdige ressurser og familiens læringsvaner. Den offentlige Student-siden kan deretter gjenbruke modulene; selvstudium og skolerom må fortsatt avstemmes i hovedsporet.

Reverser `668f151c` for å fjerne Foreldre-siden og de nye modulene og sette Foreldre-lenkene tilbake til forsideseksjonen. Felles topnav fra forrige leveranse bevares. Ingen datamigrering eller endring av Firebase-regler kreves.
