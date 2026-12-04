# Felles navigasjon for offentlige sider

**4. desember 2026 · Design og internasjonalisering · Lokal kandidat, ikke publisert.**

Oppdraget er første trinn i produkteiers godkjente designretning: felles topnav og integrering av eksisterende offentlige sider. Parents-siden og modulbiblioteket kommer etterpå. [Felles plan](plan.md).

## Revisjoner og integrering

- Verifisert GitHub-master ved oppstart: `2302fea53d663d980020504aa35318d29710883c`.
- Egen arbeidskopi: `tmp/public-topnav-20261204`, gren `codex/public-topnav-20261204`.
- Allerede publisert fjerning av elevkodeknappen er bevart som `c936de63`, tilsvarende produksjonsendringen `d1ddde1`.
- Appkandidat for denne leveransen: **`83b8dff07bc735f444be6eaa16f4f2f4e158378e`**.
- Regelkilder i kandidaten, uendret: Firestore `e01955a6fb8666e46ba73b929a43f457b85dcbb1`, Storage `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c`. Ingen regelutrulling er utført.

Hovedagenten eier senere integrering. Kandidatgrenen er bygget fra master og skal **ikke publiseres direkte over en nyere produksjonskjede**. Ved neste utrulling må blant annet Parents-kjeden `d55aaba` → `3f4e948` → `1b23d7c` og publisert forsideendring bevares. Integrer topnav-commiten i den da verifiserte samlede appkjeden. Ingen master-push eller produksjonssetting inngår i dette oppdraget.

## Resultat

19 eksisterende offentlige sider ligger i rutegruppen `(site)`, med felles topp- og bunnmeny. En Next.js-rutegruppe endrer ikke de offentlige adressene. Dette omfatter forsiden, skole og bestilling, priser, om oss, kontakt, personvern og vilkår, Trust-dokumentene, kurspresentasjonene og partnersøknaden.

Menypunktene er Lærere, Skoler, Foreldre, Elever og studenter, Priser og Trygghet. De tre nye målgruppesidene er utsatt; inntil de er bygget går målgruppelenkene til eksisterende seksjoner på forsiden. Disse lenkemålene er samlet i `lib/publicSite/navigation.ts`.

På mobil vises logo, innlogging og en sammenleggbar meny. Språkvelgeren ligger inne i menyen på smale skjermer. Menyen kan lukkes med Escape med fokus tilbake på knappen, ved nytt menyvalg eller ved trykk utenfor. Gjeldende skole-, pris- og Trust-side markeres.

Språkbytte beholder offentlig rute, søkeparametere og fragment. Ny tekst følger eksisterende next-intl-system i nb/en/pt. Felles bunnmeny gir tilgang til om oss, kontakt, priser, Trust, personvern og vilkår.

Forsiden videresender ikke lenger innloggede automatisk. En innlogget ordinær konto får «Åpne plattformen» («Min side» på smal mobil), som bruker den eksisterende `post-login?from=home`-inngangen. Gjester får «Logg inn». Headeren observerer innloggingsstatus uten å hente eller opprette brukerprofil. Ingen rolle-, medlemskaps- eller innloggingsregler er endret.

Trust Center beholder dokumentmenyen som undernavigasjon. Bestilling beholder skjemainnhold, landsavgrensning og tilbake-lenke. Priskilde og betalingshandlinger er uendret. To eksisterende kursvisninger inne i appen har fått oppdatert importsti til de flyttede presentasjonene; de får fortsatt appens egen ramme.

## Faktisk kontroll

| Kontroll | Resultat |
| --- | --- |
| TypeScript, hele arbeidskopien | `tsc --noEmit` bestod. Første fullførte kjøring fant to kursimporter etter flyttingen; disse er rettet. En tidligere duplikatkjøring ble stoppet. |
| ESLint | Bestod for nye komponenter, navigasjon, endrede presentasjoner, TrustNavigation, kursimporter og meldingsindekser. |
| Navigasjonskontrakt | 5 tester bestod: 19 adresser bevart, målgruppelenker finnes, alle tre språk har komplett ordforråd, nested rute bevares, riktig aktivt menypunkt. |
| Nettleser, stor skjerm | Skoleside, Trust Center, DBA, priser, bestilling og målgruppelenker på forsiden fungerte. Foreldreseksjonen begynte nedenfor den klebrige toppmenyen. |
| Nettleser, mobil | Åpning, lukking med Escape og navigasjon prøvd. Etter retting av menybredden hadde menyen lik klient- og rullebredde på 390 px og 320 px. |
| Språk | nb → en → pt → nb beholdt Trust-adressen og viste riktig oversatt meny. Portugisisk skoleinformasjon og meny fungerte også ved 1280 px uten overbredde i headeren. |
| Konsoll | Ingen registrerte klientfeil i den avsluttende nettleserkontrollen. |
| Avgrensning | Konto-/kodeinnganger, barn, invitasjonsaksept, delte oppgaver og øvrige appflyter ligger utenfor `(site)`. Kontrollen sammenlignet også kildeområdene for Firebase, brukerprofil, billing, API-er og regler: ingen endringer. |

Forhåndsvisningen bruker et isolert `demo-public-topnav`-oppsett uten produksjonsnøkler. Ingen elevdata, ordrebekreftelse eller betaling ble sendt. Faktiske Stripe-beløp er ikke prøvd i dette oppsettet. Innlogget konto og elevkode er ikke prøvd ende til ende i denne leveransen; den nye headerens kontolenke gjenbruker eksisterende rute. De datadrevne kurssidene er typekontrollert og ruteplassert, men ikke kjørt mot en database. Ingen komplett produksjonsbygging er kjørt.

## Videre arbeid og reversering

Gjennomgå den lokale rammen før Parents bygges. Deretter kan Parents få en offentlig side i `(site)` og menymålet endres fra forsideseksjonen til den nye adressen. Behold samme mønster for lærer- og studentsiden. Tilgang til selvstudium og skolerom avklares i eksisterende hovedspor.

Tilbakeføring av `83b8dff0` gjenoppretter tidligere ruteplassering, separate headere og automatisk forsidevideresending. Den publiserte fjerningen av elevkodeknappen ligger i egen foregående commit og kan bevares. Ingen datamigrering eller regeltilbakeføring kreves.
