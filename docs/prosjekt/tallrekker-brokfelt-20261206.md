# Tallrekker og mønstre med oppstilte brøker

Ansvarlig spor og integrator: Mattegeneratorer. Egen arbeidskopi og gren `codex/sequences-fraction-input-20261206`, fra verifisert GitHub-master `6264e817` med publisert Tallinje-kilde `25442925` og dokumentasjonscommit `9d3b81b1` bevart. Oppdraget er lokal implementering; push og publisering er ikke bestilt i denne runden. Hovedagenten er varslet om avgrensningen.

## Leveranse

- Ved talltype Brøk brukes teller over nevner som standard, med eget desimalvalg per svarfelt. Brøktall i regler får samme felt også når selve rekken består av heltall.
- Brøkene vises oppstilt i rekken, tallinjestøtten, støttetabellen, papirfeltene, fasiten og riktig-svar-tilbakemeldingen hos elev og lærer. De utfylte svarene vises også på riktig plass i rekken.
- Svarfeltene ligger under brøkrekken, med navn som Ledd 5 og Ledd 6, slik at feltene har plass til teller og nevner. Figuroppgaver beholder heltallsfelt og tegnerutenett.
- Veiledningen er oppdatert på bokmål, engelsk og portugisisk. Oversettelse og opplesing beholder den opprinnelige tekststrengen bak den rike visningen.
- De eksisterende `fields`-strengene, tegningen og forklaringen bevares. Et valgfritt `formats`-kart i Tallrekkers eget svarobjekt lagrer visningsvalget. Gamle svar og uferdige kladder leses fortsatt; felles innleveringskonvolutt, identitet og tilgang er uendret.
- Formatbytte endrer ikke den eksakte svarverdien eller poengsummen. Teller og nevner utgjør ett logisk svarfelt; delvis uttelling følger fortsatt antall riktige ledd. Avrundet desimalvisning merkes. Et eksakt tredelssvar kan gis som brøk; rettingen er fortsatt eksakt.
- Gjenbruk av Tallinjens felt har fått valgfri presisjon på seks desimaler for Tallrekkers eksisterende tallparser. Tallinjens standard på åtte desimaler er bevart.

## Kontroller og avgrensninger

72 tester bestod for Tallrekker og Tallinje, deretter 45 tester i en avsluttende kjøring som også omfatter Tallinjens papirflyt, Sannsynlighet og felles lesestøtte. Kjøringene overlapper. Målrettet ESLint og full TypeScript-kontroll bestod etter siste kildeendring. Nye kontroller dekker gammel svarform, formatkart, uferdige og negative brøker, ugyldig nevner, formatvalg uten svar, brøklikhet, desimalpresisjon, tre språk, papir uten elevsvar, brøkfasit og samsvar mellom elev og lærer. Loggene er bevart lokalt i `tmp/sequences-fraction-qa`.

En midlertidig lokal komponentprøve i nettleseren bekreftet to svarfelt per brøkoppgave, negativ teller, bytte fra 5/4 til desimalvisning 1,25, kladdlagring, sidelasting og gjenåpning med bevarte verdier og format. Retting ga én riktig og én delvis riktig oppgave, 75 prosent, riktig feilmarkering og oppstilte korreksjonsbrøker. Fokus flyttet til rettingssammendraget. Svarene ble også vist i rekken. Prøveruten er fjernet; prøvekomponenten er bevart lokalt i `tmp/sequences-fraction-qa/harness.tsx`.

En separat API-prøve mot lokal app og eksisterende demo-emulator bekreftet identisk seksoppgaveark ved lagring og Space-tildeling, gjenåpning av kladd med uferdige brøker og desimalvalg, og levering med 3 riktige, 1 delvis riktig, 1 feil og 1 ubesvart / 58 prosent. Eierlæreren kunne lese identiske svar og retting; annen syntetisk lærer fikk 403. Lagring uten innlogging fikk 401. Bevis: `tmp/sequences-fraction-qa/space-result.json`. Ingen tidligere testoppgaver ble overskrevet. Ny lokal eksport er bevart i `tmp/sequences-fraction-qa/private/verified-export-20261206`; den egne app-prosessen er stoppet. API-prøvens klient ble stoppet etter at alle kontroller og bevisfilen var ferdige, fordi SDK-avslutningen ventet videre.

Dette er komponent- og API-prøver, ikke en komplett manuell Space-knappflyt eller manuell PDF-kontroll. Faktisk PDF-sideantall og livebruk er ikke bekreftet i denne runden. Automatisk kontroll dekker papirmarkup, sideinndeling, fasit og fravær av elevsvar. Ingen produksjonsbygg, utrulling eller regelendring er utført. Bare syntetiske kontoer og data er brukt i `demo-math-feedback-20261205`. Appens regelkilder er Firestore `b2e74899` og Storage `87a78afb`; sist dokumenterte produksjonsregelutgivelser er `e01955a` og `21498da`.

## Tilbakeføring

Før publisering kan kildeendringen reverseres i denne grenen. Etter eventuell elevbruk bør lesingen av det valgfrie `formats`-kartet beholdes ved tilbakeføring, slik at visningsvalg i nye kladder fortsatt kan åpnes. Svarverdiene ligger fortsatt i de gamle strengfeltene og krever ingen datamigrering. Tallinjens standardpresisjon skal beholdes på åtte desimaler.

## Publisert på 321school.com

Produkteier godkjente push og publisering 6. desember 2026 og tester PDF videre live. Utgivelsen er appkilde **`9f343043445c930f036a037af757fdf7917a57d5`**, pushet til `codex/sequences-fraction-release-20261206`, og READY-bygg **`dpl_9VQtCRVsr7hjjnrGUb3e2Tr2e9Q8`**. Utgivelsen er sammensatt i en ny, ren arbeidskopi fra verifisert master `6264e817`. Den bevarer den faktisk aktive skole-KI-kilden `e049f7a9`, Tallinje `25442925`, grammatikkdelingen `6860ff89` og hele Tallrekker-endringen `ee4379e0`. Sammenslåingen ga ingen konflikter; bare de avtalte mattefilene og dokumentasjonen skiller seg fra aktiv kilde.

94 av 94 regresjonstester bestod i utgivelseskopien. Vercels ordinære produksjonsbygg og TypeScript-kontroll bestod. Bygget ble laget med produksjonsmiljøet og uten automatisk domenetildeling. Domenet ble lest tilbake umiddelbart før det avgrensede byttet. Bare `321school.com` ble flyttet; alle sju offentlige aliaser ble kontrollert etterpå, med seks øvrige tildelinger og eksisterende omdirigeringer uendret. Ingen konfigurasjon, regel, identitet eller tilgang ble endret.

78 offentlige etterkontroller bestod: faktisk generatorrute og kompilerte brøk-/desimalkomponenter, oppdatert tekst, visuell støtte, papirfelt og bevarte Tallinje-stiler; generering på tre språk, med/uten støtte, alle oppgavemoduser og talltyper; øvrige relevante ruter og forventede 400/401-avvisninger. Første tekstkontroll måtte justeres for JavaScripts `\\x`-koding av norske bokstaver i minifiserte filer; produktkoden var riktig og ble ikke endret. Første driftsoppslag ga ingen error-/fatal-treff. Bevis og logger ligger lokalt i utgivelseskopiens `tmp/release-qa`, inkludert `publication.json` og `live-check.json`.

Forrige 321school.com-bygg er `dpl_CqbeRhK71i85BVAtVYHCJURt6wrM`, fra `e049f7a9`. Ved eventuell tilbakeføring etter elevbruk bør leseren for nye Tallrekker-formatvalg beholdes, sammen med eksisterende Tallinje-leser og håndhevingen av skolens lagrede KI-valg. Hovedagenten er varslet om fullført byttevindu og om å bevare `9f343043` ved neste felles utrulling. Manuell PDF-sidekontroll og komplett live Space-knappflyt er fortsatt ikke bekreftet av denne publiseringskontrollen.
