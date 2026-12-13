# Gjestevisninger – publisering 13. desember 2026

Ansvarlig spor og integrering: Design og internasjonalisering, denne chatten. Produkteier godkjente isolert publisering av de fire gjesteinngangene. Verifisert GitHub-master: 11f390cb5e8a4b46fee964620d2b86438931226f. Godkjent kilde: 67b8e53276fe42b80d298c02c8b3f059454eac87, med presisering av hjelpetekst 4cf9a7db404502f7aef313d6a8289b48581de28a.

## Versjoner og tilbakeføring

- school: grunnlag d271a68a98b0980476b74016521e1cc92ebd388c, ny app 10d3e37898d090b07e90afd6dbed7365d08f6f81, bygg dpl_Gr6in9F6xtxNgrMgtirmpAniF64o (https://321skole-translate-8fqxeuh6q-jan-hogne-christiansens-projects.vercel.app). Firestore-kilde 20c45115b2e7d51ded32d72798d5afde5bf5c77e, Storage-kilde 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c.
- common: grunnlag 367fe8bf73732441c3332ea4aac7e8cffef039f5, ny app 1f1c2749862a7cc97a2bc2143ccdf76e7b206b55, bygg dpl_9wVJJAXWkV32u8sbbMt9o8TLDJgh (https://321skole-translate-bmuaap1j3-jan-hogne-christiansens-projects.vercel.app). Firestore-kilde e01955a6fb8666e46ba73b929a43f457b85dcbb1, Storage-kilde 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c.

Returbygg: skole dpl_4qcWNCRN3rkU2aHczRLKGsouGEAN, felles dpl_ApUdCJSbs8zUi66ZgReyoJ1YN9YQ. Ved tilbakeføring må ferske domenetildelinger avstemmes først, så nyere leveranser ikke overskrives. Tre eksisterende omdirigeringsalias på dpl_EpwEh92ZfSNkerbuz6Ksza4PmdSo skal beholdes. Ingen datamigrering eller Firebase-regelutrulling inngår.

## Omfang

Nøyaktig 14 app-/test-/språkfiler er endret mot hver aktive produksjonskilde. De samsvarer med den godkjente lokale koden og tekstpresiseringen. Alle øvrige kildefiler er bevart, inkludert innlogging, post-login, elevkode, medlemskap, oppgaveformat, API-er, regler og kvoter. Hovedmappens øvrige lokale arbeid og master er urørt. Ingen globale miljøverdier er endret; skolens fire eksisterende elevkodevalg videreføres per bygg.

Lærer og forelder får sammenhengende gjestedashbord, forklarende Mitt innhold og verktøykatalog med innlogging før bruk. Elev/student uten konto får kode-, konto- og selvstudievalg. Bekreftet kodeelev og endret skolekode bruker eksisterende elevvisning og sperrer. Lokal gjesterolle styrer presentasjon, aldri rolle/medlemskap i profil eller token. Ny eksplisitt gjesteinngang på content viser presentasjon for ren gjest.

## Kontrollgrunnlag

Begge utgivelsesgrener bestod målrettet TypeScript, ESLint, fem tester og eksakt fil-/kildekontroll. Felles regel- og innloggingsfiler er sammenlignet med produksjonsgrunnlagene og er identiske. Begge fulle Vercel-bygg med Next.js 16.4.6 og full TypeScript-kontroll bestod og ble READY uten domenebytte. Byggtider omtrent ett minutt for skole og to minutter for felles, samlet CLI-forløp omtrent to / tre minutter.

De lokale vanlige gjesteflytene, nb/en/pt, tastatur og 390/320 px er prøvd med isolerte syntetiske data. Kodeelev fikk riktig oppgave og beholdt verktøysperre; endret skolekode skjulte oppgaven og ga kodebyttevarsel uten utforskervalg. Tre lokale negative API-prøver ga 403/401/401. Ingen produksjonselev eller KI-kall er brukt. Nye gjestefunksjoner endrer ikke elevkodevalideringen; selve kodeutstedelsen er ikke nytestet ende til ende.

Før utgivelse ble en eksisterende syntetisk lærerkonto logget inn via e-post fra gjestens Mitt innhold. Eksisterende post-login åpnet kontoens lærerdashbord, deretter kunne ordinært Mitt innhold åpnes uten gjestekomponenter. Derfor er hjelpetekstens løfte om automatisk retur til samme side fjernet på nb/en/pt. Innloggingskoden er ikke endret. Ingen onboarding eller tredjepartsinnlogging er endret eller nytestet.

Den eksisterende globale toppmenyen kan fortsatt klippe portugisisk innloggingsknapp ved 320 px; dette er utenfor gjestekomponentene og ikke endret. Utrullede Firebase-regelsett er ikke lest på nytt.

Fellesbyggets første kontrollsett stoppet på siste test fordi save-order-operations-worksheet bare inngår i skolevarianten (forventet eksisterende 404 på felleskilden). Ingen generator ble lagt til. Endelig felles-/offentlig avvisningskontroll bruker eksisterende tools/audio-reading/save, som avviser manglende token før eventuell lagring. Alle øvrige 26 kontroller i første felleskjøring nådde forventet resultat; endelig kontrollsett kjøres på nytt med korrekt testmål.

## Publisert og etterkontrollert

Begge testede produksjonsbygg er publisert. Alle 54 endelige kontroller mot beskyttede bygg og 81 offentlige kontroller bestod. Kontrollene omfattet fem innganger på nb/en/pt, leverte gjestekomponenter og responsiv CSS, åtte eksisterende destinasjoner og to API-avslag uten appinnlogging per mål. Skolebyggets opprinnelige avvisningsprøve brukte save-order-operations-worksheet, felles-/offentlige prøver brukte tools/audio-reading/save; alle de endelige prøvene ga forventet 401. Skolens private elevkodefelt og husk-valg i HTML er bevart.

321school.com peker på dpl_Gr6in9F6xtxNgrMgtirmpAniF64o. www.321escola.com.br, www.321skole.no og 321skole-translate.vercel.app peker på dpl_9wVJJAXWkV32u8sbbMt9o8TLDJgh. Alle sju domenetildelinger er lest tilbake. Fire eksisterende HTTP 308-omdirigeringer bestod; www.321skole.no beholder sin tidligere videresending til 321school.com/nb. De tre omdirigeringsaliasene er uendret.

Produksjonsnettleseren på www.321escola.com.br bekreftet lærer som gjest → Mitt innhold → Verktøy med samme gjesterolle, bytte til forelder med riktig innholdstekst og elevinngang med kode-/konto-/selvstudievalg. Siste nettleseroppslag etter error-logger var tomt. Dette var et vanlig gjestebesøk med plattformens eksisterende anonyme økt; ingen elevkode, romtilknytning, oppgave eller KI-aktivitet ble opprettet i produksjon. Elevkodegrensene er testet med syntetiske identiteter i separat emulator, som beskrevet over.

Aggregert serverloggsøk etter error/fatal for hvert av de nye byggene de siste 15 minuttene ga ingen registrerte grupper ved etterkontrollen. Dette er et øyeblikksbilde av kontrollvinduet. Ingen åpne feil blokkerer leveransen. Produksjonsbyggene bruker apprevisjonene i versjonslisten over; dokumentasjonen lagres i separate commits etter appbyggene.
