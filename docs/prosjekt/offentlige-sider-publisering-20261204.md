# Publisering av offentlig Student, Foreldre og toppmeny

**4. desember 2026 · Design og internasjonalisering · Publisert etter produkteiers uttrykkelige godkjenning.**

Oppdraget var å publisere Student-siden, og ta med felles offentlig toppmeny og Foreldre-siden dersom disse ikke var publisert. Alle tre manglet i verifisert produksjon. Hovedlandingssidens nye moduldesign og en ny lærerside inngår ikke. Forsiden har fått den allerede godkjente felles navigasjonen og lenker til de nye sidene.

## Kilde og avgrensning

- Verifisert GitHub-master og forrige produksjonsgrunnlag: `71af4a9a8b7d0d4527481fddd4b1ccdfe6a73678`.
- Publisert apprevisjon og bekreftet GitHub-master: **`9b58792eec69e775fb4cf0ee5e4e7dc7f62276ed`**.
- Kandidaten inneholder bare seks commiter over grunnlaget: `bd5012cc`, `b9ebd524`, `437f21e7`, `52f5b893`, `beebeadd`, `9b58792e`. Tre er designimplementeringer, tre er tilhørende leveransenotater.
- Ren publiseringskopi: `tmp/public-pages-release-20261204`, gren `codex/public-pages-release-20261204`. Ingen lokale miljøfiler ble tatt med. Opplasting utelukket blant annet `.env*`, `.git`, `.next`, `node_modules` og `tmp` gjennom eksisterende `.vercelignore`.
- Hovedarbeidskopiens lokale endringer og usporede filer ble ikke endret eller tatt med.
- Firebase-regelkildene er uendret: Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1`, Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`. Ingen Firebase-utrulling eller datamigrering ble utført.

De nye sidene er `/{locale}/for/students` og `/{locale}/for/parents`, på nb/en/pt. De øvrige offentlige sidene bruker felles topp- og bunnmeny med bevarte adresser. Flyttingen krever bare to importstiendringer i eksisterende kursvisninger og en oppdatert skolesti i Planner-testen. API-er, tilgangslogikk, elevidentitet, medlemskap, betalingskode, avhengigheter og selve oppgave-/innleveringsformatene er uendret.

## Bygg og produksjonssetting

Vercel-prosjekt og team ble kontrollert både gjennom tilkoblingen og CLI: `prj_HtOBLrjRpLLLiAU4OBhplQokaAt2`, `team_XnPrVhARNU5Iz7hyNo7arXcU` (`jan-hogne-christiansens-projects/321skole-translate`).

CLI-bygget `dpl_y1dSjsNzK4fMRttZuVkC584YYFoQ` ble opprettet med produksjonsinnstillinger og `--skip-domain`, og fikk `READY` etter vellykket komplett produksjonsbygg og TypeScript-kontroll. Tretten HTTP-kontroller mot dette beskyttede bygget bestod før domenebytte. GitHub-koblingen avviste ref-oppdateringen med «Resource not accessible by integration»; eksisterende Git-tilgang fullførte deretter en vanlig fast-forward-push fra `71af4a9a` til `9b58792e`, uten force. Vercel-koblingen promoterte det testede bygget.

GitHubs automatiske bygg ble deretter klart og overtok domenene med samme kilde: **`dpl_3qorJDzEZHpCzA2schi3PKyouELF`**, `READY`, produksjon, region `fra1`, Git SHA `9b58792eec69e775fb4cf0ee5e4e7dc7f62276ed`.

Alle sju domenetildelingene er bekreftet på dette bygget: `321school.com`, `www.321school.com`, `321skole.no`, `www.321skole.no`, `321escola.com.br`, `www.321escola.com.br` og `321skole-translate.vercel.app`. Eksisterende omdirigeringer er bevart. Ingen beskyttelse eller miljøinnstilling ble endret.

## Faktisk kontroll

| Kontroll | Resultat |
| --- | --- |
| Regresjonstester | 14 av 14 bestod på nytt: offentlige adresser og menymål, språk, Parents-eksempler, Student-eksempel og startlenker uten tilgangsaktivering. |
| Diff og tidligere kvalitetskontroller | `git diff --check` bestod. Målrettet ESLint og full lokal typekontroll var allerede bestått i designleveransene. Vercels komplette produksjonsbygg med TypeScript bestod i denne publiseringen. |
| Ekstra Planner-kjøring | Den gamle komplette `pause.test.cjs` kunne ikke starte fordi ekstern `../planner-selection.json` mangler i denne isolerte arbeidskopien. Ingen test eller appkode ble endret for å omgå dette. Den eneste testendringen i kandidaten er den flyttede skolestien. |
| Beskyttet produksjonsbygg | 13 sider svarte 200, med riktig hovedoverskrift, felles toppmeny og lenker til både Student og Foreldre: de to nye sidene på alle tre språk, samt nb-forsiden, skole, priser, Trust, DBA, bestilling og om oss. |
| Offentlige adresser | Begge nye sider på nb/en/pt svarte 200 med oversatt innhold og felles toppmeny. Kontrollene startet på det promoterte bygget og fortsatte på automatisk Git-bygg av samme kilde. |
| Nettleser, Student live | Ordlisten kunne åpnes. Riktig radiovalg ga korrekt bekreftelse. Læringsdialogen åpnet og lukket. Logo og hovedbilde var lastet. |
| Nettleser, Foreldre live | Navigasjon fra felles meny fungerte. Verdensrommet og A2 ga den lange teksten «En reise fra stua» og tilhørende tre spørsmål i dialog. |
| Eksisterende innlogging | Den offentlige headeren viste «Åpne plattformen» i en allerede innlogget økt. Ingen rolle eller konto ble endret. |
| Klient og drift | Ingen klientfeil i den avsluttende live-kontrollen. Runtime-søket på endelig Git-bygg ga ingen `error`-/`fatal`-treff i kontrollvinduet på 15 minutter. |

Mobil, tastatur, dialogfokus, rulleposisjon, oversettelser og eksisterende startskjemaer er kontrollert i de tidligere designleveransene. Ingen nye kontoer, elevkoder, besvarelser, ordrer, KI-genereringer eller betalinger ble sendt under publiseringen. Endrede tilgangsflyter er ikke del av dette oppdraget og er ikke testet på nytt.

## Tilbakeføring og videre arbeid

Forrige bekreftede produksjonsbygg er `dpl_78FtsFU7eDKNSN2okjWojxmauaBU`, kilde `71af4a9a8b7d0d4527481fddd4b1ccdfe6a73678`. Ved behov kan dette produksjonsbygget promoteres tilbake med samme sju domenetildelinger og omdirigeringer. Samordne samtidig Git-tilbakeføring av de tre implementeringscommitene i omvendt rekkefølge, og bevar eventuelt nyere arbeid. Ingen data- eller regeltilbakeføring kreves.

Produkteier prøver nå sidene live sammen med andre før videre design av lærersiden og hovedlandingssiden. Dette publiseringsnotatet lagres separat i publiseringsgrenen etter apprevisjonen, uten å starte enda en produksjonsbygging for dokumentasjon alene. De tidligere notatene beskriver status da hver lokal kandidat ble levert.

- [Student](https://321school.com/nb/for/students)
- [Foreldre](https://321school.com/nb/for/parents)
- [Publisert kilde](https://github.com/hogne67/321skole-translate/commit/9b58792eec69e775fb4cf0ee5e4e7dc7f62276ed)
- [Endelig produksjonsbygg](https://vercel.com/jan-hogne-christiansens-projects/321skole-translate/3qorJDzEZHpCzA2schi3PKyouELF)
