# Live og Studio publisert 10. desember 2026

Ansvarlig spor og integrator: Design og internasjonalisering. Produkteier bestilte Studio i samme stil som det godkjente Live-forslaget og godkjente publisering av begge i denne chatten. Ingen øvrige lokale oppgaver inngår.

## Kilde og avgrensning

Begge arbeidskopiene startet fra verifisert GitHub-master `11f390cb5e8a4b46fee964620d2b86438931226f`. Master er fortsatt uendret etter publiseringen. Utgivelsesgrenene er `codex/live-studio-release-20261210` og `codex/live-studio-school-20261210`.

Produksjonen hadde nyere kode enn master og ulike kilder på domenene. Felleskilden i `dpl_CQzrRSjjkMLwfZySCyqErrdjfWVj` ble kontrollert mot alle 1947 kildefiler i Vercels komplette kildetre: `e6d0508b` med to allerede publiserte filavvik i `SpaceMembersContent.tsx` og `TeacherPupilPicker.tsx`. Begge ble hentet fra produksjonsbygget og kontrollert mot Vercels filhash-er. Hoveddomenets kildearkiv ble hentet og kontrollert separat. En ny publisering under arbeidet, `dpl_pYjXR4nXj3yamVmKdAtWRd1byAtJ`, ble bevart før utrulling; det eldre `dpl_CUeoapobxSGZ16RRPCVroj328Bji` ble ikke brukt som endelig tilbakeføringspunkt.

Sluttkontrollen mot hver faktisk publisert kilde fant nøyaktig åtte endrede eksisterende appfiler: to sider og seks oversettelsesfiler. I tillegg kommer fire nye komponent-/stilfiler og leveransenotatet. Alle designfilene er identiske mellom variantene. Ingen andre lokale endringer, demooppsett, nøkler eller logger inngår. Innloggingsendringen fra den separate lokale grenen er ikke tatt inn som ny endring.

## Resultat

- Live: fire visuelt ulike aktiviteter, kompakt elevinngang, separat tidtaker og ett synlig oppsett om gangen. Skjematilstand bevares ved bytte. Åpning og lukking flytter fokus til riktig sted.
- Studio: skriveverksted med illustrasjon, bildeverksted med eksisterende fotografi og mørkt podcastverksted. Eksisterende verktøylenker, roller og gjesteinnlogging er bevart.
- Responsivt oppsett og ny tekst i eksisterende next-intl-system for nb, en og pt.

## Appversjoner og domener

| Variant | Appkilde | Produksjonsbygg |
| --- | --- | --- |
| 321school.com | `12eaac9d8296b9cfcd58f4002503076488b8d807` | `dpl_AVehMTboc7EpnTAHepV55HzVL8EM` |
| Fellesdomener | `ab1ee572dbfc0b776ee708fc20632aaf1c25860a` | `dpl_4o1ZLSbDhXf1utN4d9MXMXAHRNAz` |

Begge bygg er READY, mål production, Next.js 16.4.6 og funksjonsregion fra1. De ble bygget med `--prod --skip-domain`, kontrollert og deretter tildelt de fire aktive domenene: 321school.com, www.321escola.com.br, www.321skole.no og 321skole-translate.vercel.app. De tre Vercel-omdirigeringene er uendret. www.321skole.no beholder også den eksisterende app-omdirigeringen til 321school.com/nb.

Ingen endring av automatisk domenetildeling, produksjonsgren, miljøvariabler, Deployment Protection eller Firebase-oppsett ble utført. Ingen push til master.

## Faktiske kontroller

- ESLint på de fire endrede TSX-filene og `git diff --check`: bestått.
- Lokal nettleser med syntetisk lærer i isolert demo-emulator: tre Studio-moduler åpnet riktig verktøy; podcastlenken også med Enter. Ingen oppgaver ble lagret eller KI-kall startet.
- Studio kontrollert på vanlig skrivebord, 768, 390 og 320 px. Norske, engelske og portugisiske tekster, lastet fotografi og ingen målt horisontal dokumentoverflyt. Midlertidig visningsbredde ble nullstilt.
- Live-kontroll fra samme leveranse: alle fem oppsett, fokus og lukkeknapp, bevarte verdier, deaktivert tom instruksjon, lokal ordskyoppstart med API 200 og forventet 401 uten innlogging.
- Begge Vercel-produksjonsbygg fullførte kompilering, TypeScript og produksjonsbygg. Det ble ikke nødvendig å endre pakke- eller låsefiler.
- Fire kontroller av beskyttede kandidatbygg: Live og Studio på begge varianter ga 200, oppdatert tekst og faktisk ny komponent i sidens JavaScript-pakke.
- Etter publisering: 18 offentlige sidekontroller bestod (to sider, tre språk, tre tjenestedomener), samt fire bevarte 308-omdirigeringer. Alle sju domenetildelingene ble lest tilbake.
- Første oppslag etter publisering ga ingen error/fatal-grupper for noen av de to nye byggene i de siste 15 minuttene. Dette er en kort etterkontroll, ikke løpende overvåking.

Begrensning: full produksjonsinnlogging og pedagogisk gjennomføring med reelle elever ble ikke prøvd. Verktøyene og tilgangslogikken er uendret. Detaljerte, ikke-sensitive kontrollbevis ligger lokalt i fellesarbeidskopiens `.vercel/live-studio-scope.json`, `.vercel/live-studio-check/results.json` og `.vercel/live-studio-public-check.json`.

## Regler og tilbakeføring

Ingen Firebase-regler er distribuert og ingen data er migrert. Regelkildene er uendret fra hver av de bevarte produksjonsvariantene; Git-blobversjonene registreres i slutten av notatet. Dette er kildeversjoner, ikke en ny avlesning av tjenestens aktive regelsett.

Ved behov flyttes bare 321school.com tilbake til `dpl_pYjXR4nXj3yamVmKdAtWRd1byAtJ`, og de tre øvrige aktive tildelingene tilbake til `dpl_CQzrRSjjkMLwfZySCyqErrdjfWVj`. Omdirigeringene beholdes. Kontroller først at ingen nyere utgivelse er kommet. Alternativ kodebasert tilbakeføring reverserer kun Live- og Studio-UI-et mot riktig oppdatert grunnlag. Ingen datatilbakeføring er nødvendig.

| Byggkilde | Firestore-regelkilde | Storage-regelkilde |
| --- | --- | --- |
| Felles | `e01955a6fb8666e46ba73b929a43f457b85dcbb1` | `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` |
| 321school.com | `20c45115b2e7d51ded32d72798d5afde5bf5c77e` | `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` |
