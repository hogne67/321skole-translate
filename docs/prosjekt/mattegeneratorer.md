# Mattegeneratorer – standardvalg og større tallrekker

Status 29. november 2026. Ansvarlig spor: Mattegeneratorer. Grunnlag: verifisert GitHub-`master` `a6e9f07ed84865b19602edf89b78f220b72409a2`, egen gren `codex/math-defaults-larger-sequences-20261129`.

## Resultat og akseptkriterier

- Nye tallrekkeark starter med «Fortsett rekken», små hele tall, nivå 1 og 12 oppgaver på første ark.
- Tallområde kan settes til små tall, opptil 100 eller opptil 1 000 for hele tall, negative tall og desimaltall. Grensene gjelder alle ledd, også svarene. Nivå 3 bruker mindre hopp for å få gyldige rekker innenfor grensen.
- Lagret tallområde følger innstillingene gjennom generering og kanonisk lesing til papir og Space. Eldre ark uten feltet bruker den opprinnelige tallgenereringen og beholder oppgavetype, oppgaver, språk og antall.
- Ingen generator starter med blandet oppgavetype. Blandet kan fortsatt velges og gjenåpnes fra lagrede ark. Antallet følger kapasiteten til den nye standardtypen.

| Generator | Ny standard |
| --- | --- |
| Tallrekker og mønstre | Fortsett rekken |
| Brøk med figurer | Del av en hel |
| Geometri | Omkrets |
| Sammenlign tall | Samme uttrykksform |
| Tallinje | Les av |
| Klokka og tid | Les analog klokke |
| Statistikk og diagrammer | Les diagram |
| Koordinatsystem og speiling | Les punkter; x-aksen som speilingsvalg |
| Tekstoppgaver | Addisjon, ett steg, gjenstander |
| Tallforståelse og utvidet form | Utvidet form |
| Faktorisering | Faktorpar |
| Potensregning | Skriv som potens; multiplikasjon som potensregel |
| Volum og romfigurer | Tell enhetskuber |
| Pytagoras | Finn hypotenusen |
| Målestokk og formlikhet | Virkelig lengde |

Regnearter, brøkregning, omregning av enheter, prosentregning, ligninger og algebra hadde allerede konkrete standardvalg.

## Kontroll og avgrensning

Prøvene bruker genererte, syntetiske oppgaver og lokale visninger. Ingen elevdata eller Firebase-dokumenter er opprettet eller endret. Regelgrunnlaget i Git-kopien er Firestore `a6e9f07` og Storage `87a78af`, kontrollert med siste commit for hver regelfil. Denne endringen endrer ingen regler, identiteter, medlemskap eller innleveringsfelt og gjør ingen ny kontroll av aktive regelsett.

TypeScript, målrettet ESLint og alle 542 mattetester bestod i siste samlede kjøring. De 13 tallrekketestene dekker blant annet større tall på alle nivåer, eksakt retting, eldre lagrede ark, seks oppgaver uten fasit i papirvisningen og samme innhold med digitale svarfelt. Tester av blandede oppgaver velger nå denne typen eksplisitt. Kapasitetstestene bruker de nye standardtypene.

Nettleserprøven på localhost:3000 bekreftet «Fortsett rekken» og 12 oppgaver som standard, synlig tallområdevelger, tolv genererte oppgaver med hele tall opptil 1 000 og større desimaltall på nivå 3. Fasit var avslått, og de vanlige knappene for lagring, utskrift og deling ble aktivert etter generering. Denne prøven bruker hovedkopien på `5066de1` med eksisterende lokale endringer og den kontrollerte generatorpatchen. Den isolerte prøvekopien på 3087 viser innlogging. Ingen lagring eller Space-deling i det avtalte lærerbygget er bekreftet av denne prøven; den tidligere bestilte testen av faktisk lærerbygg er fortsatt en egen, åpen kontroll.

Endringene er lagt lokalt inn i hovedkopien med kontrollert patch uten overlapp og kopi av de berørte filene før innlegging. Tilbakeføring skjer ved å reversere bare denne endringen eller gjenopprette de berørte lokale filene fra kopien. Produksjon er ikke endret av dette arbeidet.
