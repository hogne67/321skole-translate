# Publisert: inngangsvalg og mobiljusteringer

7. desember 2026. Ansvarlig spor/integrator: Design og internasjonalisering. Produkteier godkjente publisering i denne chatten.

## Avgrenset kilde

Felleskilden ble hentet fra verifisert GitHub-master a97aa3f8d7f76bd0e1db7d401c5b1367076eafe2. Bare de godkjente commitene 76e2030f, 5de3ed94 og fecb0404 ble tatt inn. Det omfatter de fire mobile toppseksjonene, elevkodevalget uten forklaring, gjestelenken, gjenåpning for anonyme økter og oversettelser. Ingen andre lokale endringer eller data ble tatt med.

Felles appkilde er 33b76a9301279bd27e58fa4bc6a34b1e3f103801, også bekreftet i GitHub-master. Egen arbeidskopi: codex/entry-mobile-release-20261207. Utgivelsesnoten ligger som etterfølgende dokumentasjonscommit på denne grenen.

## Domenene er bevart som to varianter

Før utrulling hadde 321school.com det publiserte Regnerekkefølge-bygget f3d8eb1c / dpl_EbXFuNyq2TPwcc1TWCbJqVAZdoM4. De seks andre tildelingene hadde felleskilde a97aa3f8 / dpl_6aRC2xtTSkCspav4XzAnZYZVNtrV. Denne forskjellen er bevart.

- 321school.com: appkilde 08ded66a (f3d8eb1c pluss de samme tre UI-commitene), gren codex/entry-mobile-school-release-20261207. READY-bygg dpl_3gStHJaKgGxBY1q1D7hxVym2nnc6, 321skole-translate-8qcu0p4kd-jan-hogne-christiansens-projects.vercel.app.
- www.321school.com, 321skole.no, www.321skole.no, 321escola.com.br, www.321escola.com.br og 321skole-translate.vercel.app: READY-bygg dpl_7PhCHtqfwXEZqC9jvZtWXD4hCUTw, 321skole-translate-fyn2fcmrc-jan-hogne-christiansens-projects.vercel.app, kilde 33b76a93.

Begge ble bygget med produksjonsinnstillinger og --skip-domain. Vercels automatiske GitHub-master-bygg dpl_FspK4M1BDqZsPE4Yh5obR2muHR9f ble kansellert som et overflødig bygg, slik at det ikke overstyrte den separate domenekilden. Forsøk på midlertidig å pause autoAssignCustomDomains ble avvist av automatisk godkjenningskontroll. Innstillingen ble ikke endret; sluttavlesningen bekreftet true. Bare de konkrete domenetildelingene til ferdig kontrollerte bygg ble brukt.

Ved neste felles utrulling må 321school.com-kilden med Regnerekkefølge fortsatt avstemmes. En ny automatisk masterutgivelse uten denne avstemmingen kan erstatte den domenespesifikke versjonen.

## Faktiske kontroller

- ESLint for de seks berørte TSX-filene: bestått.
- Ti eksisterende navigasjons-/Student-side-tester: 10/10 bestod.
- Full produksjonsbygging og TypeScript: bestått i begge Vercel-bygg (172 og 174 statiske sider). Funksjonsregion fra1 er bevart.
- Begge beskyttede kandidatbygg leverte riktig elevkodeknapp, /nb/join?method=code og gjestelenke, uten den fjernede forklaringen.
- Alle sju domenetildelingene ble lest tilbake på riktig nytt bygg.
- Offentlig etterkontroll: 16/16 bestod. Innlogging på tre språk på 321school.com, www.321escola.com.br og 321skole-translate.vercel.app; elevkodeskjema med begge kodefelt på disse tre adressene; fire bevarte omdirigeringer (HTTP 308).
- www.321skole.no har fortsatt sin tidligere omdirigering til https://321school.com/nb, mens de øvrige kontrollerte omdirigeringene beholdt /nb/login.
- De to kildevariantene har identiske godkjente UI-filer. Ingen produksjonskonto, elevkode eller elevdata ble sendt inn. Den innloggede gjeste- og returflyten ble tidligere prøvd lokalt med demo-emulatorer, se de to lokale leveransenotatene.

Detaljert offentlig kontrollbevis er bevart lokalt i .vercel/entry-mobile-live-check.json i felles utgivelsesarbeidskopi. Ingen miljøfiler, testkontoer, testoppsett eller logger inngår i byggene.

## Roller, regler og tilbakeføring

Berørte roller: gjester, elever med kode og brukere av generatorenes toppseksjoner. Ingen endring i elevidentitet, medlemskap, tilgangsregler, innleveringsformat eller datalagring. Ingen Firebase-regler er distribuert. Regelkilder er uendret fra begge grunnlag: Firestore e01955a6fb8666e46ba73b929a43f457b85dcbb1, Storage 21498da82ceb0821f2a66bb8e66fcbb9ee129f1c.

Ved tilbakeføring gjenopprettes de tidligere domenebyggene separat etter fersk avlesning. 321school.com må beholde Regnerekkefølge-leser/renderer/retter etter eventuell elevbruk. Kodebasert tilbakeføring gjøres ved å reversere bare de tre UI-commitene mot riktig domenekilde. Ingen datatilbakeføring kreves.
