# Offentlig Student-side

**4. desember 2026 · Design og internasjonalisering · Lokal kandidat, ikke publisert.**

Oppdraget er en offentlig Student-side i det modulbaserte designet fra Foreldre-siden, med den felles toppmenyen. Felles plan og Spaces-underlaget i hovedarbeidskopien er lest. Student-siden presenterer eksisterende innganger; tilgang til skole og selvstudium utvikles fortsatt i hovedsporet.

## Revisjoner og integrering

- Verifisert GitHub-master ved oppstart: `71af4a9a8b7d0d4527481fddd4b1ccdfe6a73678`. Dette grunnlaget bevarer de nyere, publiserte Parents-, matte- og lydendringene.
- Egen arbeidskopi `tmp/public-students-20261204`, gren `codex/public-students-20261204`.
- Felles topnav og Parents-komponenter er tatt inn som `bd5012cc` → `b9ebd524` → `437f21e7` → `52f5b893`, tilsvarende godkjente lokale designleveranser `83b8dff0`, `2cd61346`, `668f151c` og `8b68e437`. Den allerede publiserte fjerningen av elevkodeknappen finnes i master og er ikke lagt inn på nytt.
- **Appkandidat: `beebeadde718649610840e6caaa0a7a0511a881f`.**
- Regelkilder er uendret: Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1`, Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`. Ingen regelutrulling er utført.

Hovedagenten eier senere integrering og publisering. Sammenlign kandidat og da gjeldende master/produksjon før utrulling, og bevar nyere arbeid. Topnav og modulbibliotek er avhengigheter, ikke nye patcher som skal legges inn dobbelt dersom de allerede er integrert.

## Resultat og avgrensning

Ny offentlig side: `/{locale}/for/students` på nb/en/pt. «Elever og studenter» i hovedmenyen og «Les mer» fra forsidens studentkort peker hit. Appens `/student` og dens dashbord er beholdt.

Siden bruker eksisterende `ModuleGrid`, `PublicModule`, `PublicDisclosure` og `PublicDialog`. Den serverrendres, med klientkomponenter avgrenset til øvingseksempel og dialog. Bildet `public/landing/studentstudy.jpg` gjenbrukes. Nye stiler er avgrenset til Student-siden; Foreldre-siden og de felles modulene er ikke endret.

Innholdet viser tre eksisterende startvalg: romkode/elevkode, innlogging med konto og registrering for egenstudier. Valgene er samlet i `lib/publicSite/studentEntryLinks.ts` og følger de samme adressene som `StudentGuestEntry` inne i appen:

- `/{locale}/join?method=code`.
- `/{locale}/login?next=/{locale}/student`, URL-kodet.
- `/{locale}/login?mode=signup&next=/{locale}/student`, URL-kodet.

En skolelenke skal fortsatt åpnes direkte slik læreren har delt den. Siden endrer ikke kontomodus automatisk, tildeler ingen rolle og gir ingen romtilgang. Teksten følger skolens/lærerens valg for skolearbeid og beskriver egenstudier uten å foregripe den videre tilgangsavklaringen.

Øvingsmodulen har én ferdig tekst med tre ordforklaringer og ett spørsmål på hvert språk. Ordlisten kan vises/skjules. Native radioknapper støtter ett svar og piltaster. Besøkende får et hint eller en bekreftelse og kan nullstille. Alt skjer lokalt i komponenten uten KI-kall, kvotebruk eller lagring. Eksempelmerking viser at dette er en demonstrasjon.

Øvrige moduler viser egne interesser, lagret arbeid og neste steg, lesing/lyd, trygg bruk og lenke til Foreldre-siden. Ingen lyd starter automatisk, og ingen nye gratis- eller sikkerhetsløfter er gitt.

## Kontroll

| Kontroll | Faktisk resultat |
| --- | --- |
| TypeScript | Full `tsc --noEmit` bestod etter regenerering av rutetyper, uten samtidig utviklingsserver. |
| Genererte typer | En utviklingskjøring etterlot en ekstra hale i `.next/dev/types/routes.d.ts`. Bare denne genererte filen ble fjernet etter at egen utviklingsserver var stoppet. `next typegen` fullførte med «Types generated successfully». Ingen appkilde ble endret for å omgå feilen. |
| ESLint/diff | Målrettet lint og `git diff --check` bestod. |
| Tester | Alle 14 tester bestod. De dekker offentlige menymål, skillet fra appflyter, Parents-regresjon, språkstruktur, samsvar mellom tekst og riktig svar og startlenker uten tilgangsaktivering. |
| Nettleser, øving | Norsk ordstøtte, feil svar med hint, riktig svar med bekreftelse og nullstilling fungerte. Engelsk radiovalg med piltast endret svar og respons korrekt. Portugisisk ordstøtte og riktig svar fungerte. |
| Stor skjerm | Introduksjon, bilde, to inngangskort og moduloppsett er visuelt kontrollert. Student er markert i toppmenyen. |
| Mobil | Ved 320 px var dokumentbredden 305 px uten sideveis rulling. Norsk overskrift hadde lik klient- og rullebredde på 205 px. Portugisisk øvingsmodul hadde lik klient- og rullebredde på 255 px. |
| Dialog | Tab ble holdt inne i dialogen. Escape/lukkeknapp gjenopprettet åpningsknappen. Rulleposisjon var 1696 → 1696 px på stor skjerm og 4365 → 4365 px i portugisisk mobilvisning. |
| Språk | nb → en → pt → nb beholdt Student-ruten og fragmentet `#prove`. Sidetekst, eksempel, respons og meny var oversatt. |
| Startvalg | Klikk på kodeinngangen åpnet «Bli med» med feltene Romkode og Personlig elevkode. Klikk på egenstudier åpnet «Opprett konto» med `mode=signup` og retur til `/nb/student`. Ingen felt ble fylt ut og ingen konto opprettet. URL-kontrakten er også kontrollert av testene. |

Forhåndsvisningen bruker isolert demo-konfigurasjon uten produksjonsnøkler og kjører på port 3108. Ingen elevkoder, besvarelser eller kontoopplysninger er sendt. Ingen faktisk registrering, rominnmelding, levering eller generering er utført. Serverautorisasjon er uendret og er ikke testet på nytt med faktiske roller eller skoler i dette presentasjonsoppdraget. Ingen komplett produksjonsbygging eller publisering inngår.

## Reversering

Reverser `beebeadd` for å fjerne Student-siden og sette studentlenkene tilbake til forsideseksjonen. Foreldre-siden, felles topnav og modulbiblioteket bevares. Ingen migrering eller tilbakeføring av Firebase-regler kreves.
