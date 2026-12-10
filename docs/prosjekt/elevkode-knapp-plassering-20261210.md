# Elevkode som innloggingsknapp

10. desember 2026. Spor og integrator: Design og internasjonalisering.
Grunnlag: GitHub-master 11f390cb5e8a4b46fee964620d2b86438931226f, verifisert med fetch og ls-remote.
Gren: codex/login-pupil-button-20261210. Lokal leveranse, ikke publisert.

«Logg inn med elevkode» er flyttet fra den separate boksen over kontovalgene til rett under e-postknappen i innloggingsvalgene. Knappen arver e-postknappens størrelse og typografi, med sentrert nøkkelikon og tekst. Den lyse grønnfargen er beholdt. Norsk, engelsk og portugisisk knappetekst er tilpasset.

Kontroll: ESLint og git diff --check bestod. Faktisk lokal innloggingsside ble kontrollert på stor skjerm og ved 320 px. De tre knappene målte alle 522 x 54 px på stor skjerm og 223 x 54 px på smal mobil med portugisisk tekst. Dokumentbredden var 305 px ved 320 px viewport, uten horisontal overflyt. Norsk mobilvisning ble vurdert visuelt. E-postknappen åpnet fortsatt e-postskjemaet. Elevkodeknappen åpnet /nb/join?method=code med Romkode og Personlig elevkode. Ingen kode ble sendt inn, og ingen konto ble opprettet. Lokal visning brukte bare demo-konfigurasjon.

Berørte roller: Alle som åpner innloggingssiden. Tilgang, identitet, API, medlemskap og innmelding er uendret. Appgrunnlag er revisjonen over pluss denne lokale leveransecommitten. Regelkildene er uendret: Firestore e01955a6fb8666e46ba73b929a43f457b85dcbb1, Storage 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c. Ingen regler er distribuert.

Tilbakeføring: Reverter den lokale leveransecommitten i en separat arbeidskopi. Ingen datatilbakeføring er nødvendig. Produkteiers vurdering gjenstår før eventuell publisering.
