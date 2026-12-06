# Mobilvisning for lærerplaner

Oppgave og ansvar: design og internasjonalisering, denne tråden. Grunnlag er GitHub-master `1f109f2b3334800ec659bb85cb1dac5c3f9f8478`, bekreftet med fetch og ls-remote 6. desember 2026. Egen arbeidskopi `tmp/pricing-mobile-20261206`, gren `codex/pricing-mobile-20261206`. Annet lokalt arbeid er bevart.

## Endring og akseptkriterier

Under 1024px vises lærerens Free, Basic, Plus og Pro som fire kort under hverandre. Hvert kort har navn, pris og en romslig valgknapp. «Se funksjoner» åpner og lukker kortets funksjoner med native details/summary. Fra 1024px beholdes sammenligningen side om side. Kort og tabell bruker samme pris- og funksjonsdata og eksisterende lenkemål. Rolleknappene kan bryte til ny linje, har større trykkflate og oppgir aktiv tilstand. Ny tekst er oversatt til norsk, engelsk og portugisisk.

Berørte roller: offentlig lærerinngang; små forbedringer på rolleknappene gjelder også student og forelder. Ingen priser, kvoter, betaling, elevdata, identitet eller tilgang er endret.

## Utført kontroll

- ESLint på endret TSX bestod.
- De fem eksisterende testene for offentlige priser bestod.
- Nettleser: 320px og 390px viste fire lesbare kort uten vannrett rulling. Ved 320px var dokumentbredde 305px; ved 390px var den 375px. Valgknappene hadde 60px høyde i den målte 320px-visningen.
- Funksjoner lot seg åpne med klikk og lukke med Enter. Åpen liste hadde alle 14 funksjonsrader med riktig plans verdier. Free og Plus er prøvd.
- 768px viste fire kort; 1280px viste fire valg i sammenligningen og ingen synlige mobilkort.
- Norsk, engelsk og portugisisk renderte med riktig valuta. Portugisisk ved 320px hadde dokumentbredde 305px også med Plus utvidet.
- Rollebytte lærer → student → forelder → lærer ga henholdsvis fire, to, to og fire valg.
- «Velg denne: Basic» åpnet eksisterende `/nb/join` med HTTP 200. Dette eksisterende målet viser innmelding i rom; videre kjøps-/kontoflyt er ikke endret eller prøvd i denne mobilrettingen. Ingen abonnement er opprettet.

Typekontroll av den endrede komponenten og dens importerte avhengigheter bestod med prosjektets TypeScript-innstillinger. Første fulle kjøring traff en uferdig, generert Next-rutefil mens utviklingsserveren startet. En ny full kjøring brukte uvanlig lang tid og ble stoppet; den avgrensede kontrollen er det bekreftede resultatet. ESLint bestod også etter siste formatering. `git diff --check` bestod.

## Levering og tilbakeføring

Lokalt forslag på port 3133. Ikke publisert. Kan reverseres ved å reversere denne avgrensede commiten; ingen migrering kreves. Firebase-regler er uendret og ikke distribuert: Firestore-kilde `e01955a6fb8666e46ba73b929a43f457b85dcbb1`, Storage-kilde `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`.
