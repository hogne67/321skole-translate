# Publiseringsregler i 321Quiz – 13. desember 2026

Produkteier godkjente utrullingen etter avpublisering av fire gamle quizkopier. Quizreglene ble samordnet med den samtidig publiserte oppdateringen av pris- og Trust-sidene. Integreringen tok utgangspunkt i verifisert GitHub-master `11f390cb5e8a4b46fee964620d2b86438931226f` og de to faktiske produksjonskildene.

| Appvariant | Grunnlag | Utgitt apprevisjon | Vercel-bygg | Returbygg |
| --- | --- | --- | --- | --- |
| Skole | `4a29636c90ae07d6a43c23c44294adb88e4685a4` | `457303c5246b45214175bba81989ffb2ab9d8122` | `dpl_4KRMT9EJPSjPiMFcPcESyZSzvfKe` | `dpl_54cAMiqnpthTTqjWdBZB1t9jwBCk` |
| Felles | `5025e38bbb582de95e20f1a742c9e8e19d413f87` | `48c3bf9596460820f152eb71b5d1516f164d9626` | `dpl_2HHkTU3hcVvmLmJkusCYzL3Zf7Ha` | `dpl_A6kWehy6LHNFJeB7LH6WPy1rdXfi` |

Skolebygget brukes på `321school.com`. Fellesbygget brukes på `www.321escola.com.br`, `www.321skole.no` og `321skole-translate.vercel.app`. Den norske adressen videresender fortsatt til hoveddomenet.

## Omfang og aksept

Lærere og andre innholdsprodusenter kan bruke quizer fra leksjon og PDF i Live med kode og QR. Begge åpne publiseringsmåter avviser disse kildene. Offentlig publisering av en quiz med tillatt kilde krever godkjent lærer eller aktiv partner. Nye quizutkast har en serverregistrert kilde. Eldre tekstquizer med uavklart kilde kan fortsatt brukes i Live.

Quizspørsmål, kilde og publiseringsstatus er de berørte innholdsdataene. De fire tidligere publikasjonene ble lukket før denne utgivelsen. Oppslag etter bokmål og portugisisk i produksjon viste ti quizkort uten de avpubliserte kopiene.

## Verifisering

Begge samordnede Vercel-bygg bestod full bygging med TypeScript. Tjue automatiserte kontroller bestod på den identiske quizendringen, inkludert kildeavslag, publiseringsroller, eierskap, tilgang til distribusjonsruta og Live. Tre beskyttede kontroller per samordnet bygg bestod. Etter domenebyttet bestod 21 offentlige HTTP-kontroller og kontrollen av 308-videresendingen. Kodefeltet i Live, beskjeden i vertsskjermen, biblioteket og innloggingskravene ble kontrollert.

En syntetisk leksjonsquiz ble startet fra Mitt innhold i nettleseren. Vertsskjermen viste deltakerkode og et QR-bilde som ble dekodet til samme økt som det vanlige kodeoppslaget. To uavhengige deltakere ble med og sendte svar gjennom den samme økten. Produksjonsprøven i nettleseren bekreftet også kodefeltets validering av korte koder. Elever og økter i prøven tilhørte det isolerte testmiljøet.

## Regler og tilbakeføring

Firestore-kilde er `20c45115b2e7d51ded32d72798d5afde5bf5c77e` for skole og `e01955a6fb8666e46ba73b929a43f457b85dcbb1` for felles. Storage-kilde er `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` i begge bygg. Utgivelsen består av appkode. Firebase-regelfilene har identisk innhold med forrige produksjonskilde. Distribuerte regelsett-ID-er ble ikke lest på nytt.

Kontroller ferske domenetildelinger før en eventuell tilbakeføring. Returbyggene i tabellen bevarer pris- og Trust-oppdateringen. Flytt hvert appalias til sitt respektive returbygg. De fire tidligere avpubliseringene håndteres i den separate driftsloggen.
