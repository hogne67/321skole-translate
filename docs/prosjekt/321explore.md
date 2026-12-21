# 321explore

Generatorsporet har ansvar for lærerens turbygger. Hovedagenten samordner elevaktiviteten med Spaces, lyd og sikkerhet før integrering. Første leveranse tar utgangspunkt i verifisert GitHub-master `11f390cb`. Regelkildene ved dette grunnlaget er Firestore `e01955a6` og Storage `21498da8`.

## Første leveranse

Læreren åpner 321explore fra Verktøy, redigerer poster, plasserer kartnåler og kan legge inn tekst, bilde, lyd og gåter. Det er en felles modell for bygger og guidevisning. Turfilen har formatversjon 1 og kan åpnes igjen med mediene. Visningen har postliste og utskrift. Kartet hentes fra Kartverket ved aktiv åpning. Enhetens posisjon vises bare på enheten ved forespørsel. Piloten bruker øvingsinnhold. En nedlastet turfil kan leses av alle som får filen.

KI tar imot turtittel, språk og nivå fra verifiserte lærerkontoer og reserverer plass i den eksisterende tekstkvoten før kall til leverandøren. KI foreslår redigerbare poster. Læreren plasserer poster og kontrollerer sted og tekst. Turens redigeringsdata og medier ligger i nettleseren eller i den nedlastede turfilen. Kontodata og eksisterende kvotetelling brukes på serveren.

## Kontroll og retur

TypeScript, målrettet ESLint og to tester for turformatet bestod. Chrome med syntetisk lærer, elev og KI-respons dekket verktøykatalog, KI-forslag, redigering, rekkefølge, kartklikk, avvist GPS, lokal turfil med bilde og lyd, gjenåpning, utskriftsvisning og 320 px bredde. Uinnlogget forespørsel, elev fra en annen syntetisk skole og ugyldig språk ga henholdsvis 401, 403 og 400 før KI-kall. Nettleserprøven brukte lokale testfliser. En separat forespørsel til Kartverket svarte med PNG og CORS-header. Feltprøve og produksjonsbygg gjenstår.

Tilbakeføring skjer ved å reversere appcommiten på `codex/321explore-20261213`. Ingen Firebase-regelutrulling eller datamigrering inngår.

## Videre integrering

Avklar styring av talesyntese og oversettelse under skolens innstillinger. Åpen visning og eventuell bruk fra 321guide.com bygger på godkjente, versjonerte visningskopier og avklares separat.

## Elevverksted i Spaces

Generatorsporet utvidet `2cd852d7` fra verifisert GitHub-master `11f390cb`. Læreren tildeler et turoppdrag fra rommet og kan legge ved en turfil med tekst og kartpunkter som eksempel. Eleven får en privat kladd med samme postredigering og visning, kan gjenåpne den og levere til læreren. Læreren kan åpne guiden, sende den tilbake for ny redigering eller dele den i det aktuelle rommet. Delingen kan trekkes tilbake. Revisjonskontroll avviser samtidige overskrivinger.

Oppdrag og manus ligger under `spaces/{spaceId}/exploreActivities`. Tilgang går gjennom serveren og Spaces sin eksisterende konto-, medlemskaps- og rollekontroll. Den delte visningen inneholder guideinnhold uten registrert elevnavn eller konto-ID. Første utgave av Space-oppdragene tok imot manus og kartpunkter. Den vanlige romslettingen sjekker også Explore-innleveringer. Regelkildene er Firestore `e01955a6` og Storage `21498da8`.

I Chrome med syntetiske lærere og elever i to skoler bestod tildeling fra rommet, lærerens eksempelguide, kladd, gjenåpning, levering, deling, tilbakekalling og ny redigering. Verifiserte avslag for gjest, elev som prøver å tildele eller dele, andre rom og skoler, direkte Firestore-lesing, lesing av privat utkast, mediefiler, utdatert revisjon, skriving i lukket rom og romsletting med innlevering. Elevkode fikk tilgang bare med aktivt medlemskap og skolens tillatelse. Firebase-emulatoren brukte prosjektets Firestore-regler. Skrive- og delingsflyten er prøvd med syntetiske data. Rutiner for eksport og sletting av Explore-data per elev må avstemmes før skolebruk med elevdata.

Tilbakeføring skjer ved å reversere appcommiten for Spaces-leveransen. Fjern øvingsdata fra Firebase-emulatoren hvis de skal ryddes bort.

## Bilder og lyd i elevverkstedet

Generatorsporet videreførte `8ab2d29e` fra verifisert master `11f390cb`. Læreren kan tillate bilder og lyd hver for seg når et turoppdrag tildeles. Valgene starter av. Eleven kan bruke egne bilde- og lydfiler eller ta opp opptil ett minutt per post i nettleseren. Bilder som velges i elevbyggeren, omkodes i nettleseren før opplasting. Manus vises i guiden og er tilgjengelig også når media er slått av.

Elevmedier gjenbruker Spaces sin private filflyt. Firestore lagrer filreferanser, og innleveringen kan bare knytte en klar fil til rett elev, rom, oppdrag, post og medietype. Læreren får tilgang etter levering, og andre elever i rommet får tilgang etter deling. Tilbaketrekking stenger nye filforespørsler for medelever. Ved bilde- eller lydbytte håndteres den frakoblede filen med den eksisterende sletteflyten. På dette trinnet brukte lærerens Space-eksempel tekst og kartpunkter.

Chrome med syntetisk mikrofon, øvingsbrukere fra to skoler og lokale Firebase-emulatorer bestod opptak, bilde, lagring, gjenåpning, bildebytte og fysisk sletting av det gamle bildet, lærerens avspilling etter levering og elevens avspilling etter deling. Avslag er verifisert for privat utkast, annet rom og annen skole, direkte Storage-lesing, medier som er slått av, gjenbruk av en annen elevs referanse og nye filkall etter tilbaketrekking. Avvist mikrofon med lokal lydfil som alternativ bestod ved 320 px. TypeScript, ESLint, fire modelltester og alle 19 testene i filregresjonspakken bestod. Skoleoppsettet i en eksisterende KI-bildetest ble supplert med en syntetisk skolepost. Regelkildene er Firestore `e01955a6` og Storage `21498da8`.

Tilbakeføring skjer ved å reversere appcommiten. Øvingsfiler og referanser kan ryddes i det lokale testmiljøet. Utprøvingen bruker syntetiske data. Tilgangsvalg for skoleeier, oppbevaring, eksport og sletting per elev gjenstår å avstemme før skolebruk med reelle elevdata.

## Medier i lærerens eksempelguide

Generatorsporet videreførte `eae0de9b` fra verifisert master `11f390cb`. Læreren kan laste ned en turfil fra turbyggeren og legge den ved ved tildeling i Space. Turfilen kan inneholde manus, bilder og lyd. Lærerens eksempel er tilgjengelig for autoriserte brukere av oppdraget. Valg for mediebruk i elevinnleveringer styres per oppdrag og gjelder uavhengig av eksemplet.

Valgt bilde omkodes i nettleseren ved opplasting. Filene lagres med egne private formål og knyttes til lærer, rom, oppdrag, post og medietype. Ufestede filer er utilgjengelige for lesing. Tildelingen validerer alle filreferanser i samme transaksjon som oppretter oppdraget. Etter tildeling kan medlemmene åpne eksempelbildet og spille av lyd i den ordinære guidevisningen. Firestore- og Storage-regelkildene er `e01955a6` og `21498da8`.

Chrome-prøven med syntetiske brukere i to skoler bestod fra lærerbygger og turfileksport til tildeling, lesbart eksempelbilde, spillbart eksempelopptak, elevens egen lydinnlevering, lærerens avspilling og deling. Nye filkall fra gjest og brukere i andre rom og skoler ble avvist. Alle 20 filregresjonstester og fire modelltester bestod. Under første prøve kolliderte to lokale Storage-emulatorer om den midlertidige filkatalogen. Test og forhåndsvisning fikk hver sin katalog. De to berørte filene i den tidligere syntetiske demoen ble gjenskapt og åpnet på samme guidelenke.

Tilbakeføring skjer ved å reversere appcommiten. Mediereferansene i nye oppdrag krever denne appversjonen for avspilling. Øvingsoppdrag og -filer kan ryddes i det lokale testmiljøet. Før bruk med reelle elevdata gjelder de samme avklaringene om oppbevaring og sletting som for elevmedier.

## Flerspråklige audioguider

Generatorsporet videreførte apprevisjon `aeedef4f` med verifisert master `11f390cb` som grunnlag. Læreren kan oversette en post og redigere oversettelsen av turtittel, innledning, posttekst, bildetekst og gåte. Læreren kan lage MP3-opplesing av hvert manus. Redigering av et manus fjerner den tilhørende syntetiske lyden, slik at den kan lages på nytt fra riktig tekst. Guidevisningen lar leseren bytte språk, merker syntetisk tale og viser originalposten med språkmerke der en oversettelse mangler. Språkversjonene deler kartpunkter og bilder.

En verifisert lærerkonto kan be eksplisitt om oversettelse eller opplesing. Oversettelsen sender tekstfeltene til den eksisterende KI-leverandøren med `store: false`. Opplesing gjenbruker talesyntesen og lydkvotene. Bilder, koordinater og elevarbeid fra elevbyggeren inngår ikke i disse kallene. Turfilen kan tas med mellom nettleser og Spaces. I Spaces holder lydsporene samme private rom- og oppdragstilgang som annen lyd i lærerens eksempel. Hvert spor er knyttet til både post og språk. Regelkildene er Firestore `e01955a6` og Storage `21498da8`.

Chrome-prøven med syntetiske kontoer bestod oversettelse, lyd på bokmål og engelsk, lyd etter manusendring, bytte av språk, gjenåpning av turfil, tildeling i Spaces og avspilling av begge språk hos eleven på mobilbredde. Filkall fra gjest og brukere i andre rom og skoler ble avvist. Eleven fikk avslag på å generere lyd. Fem modelltester, ESLint og 20 filtester bestod. Filtesten avviste også en tildeling der originalspor og oversatt spor var byttet om. Den første lokale forhåndsvisningen brukte en simulert oversettelsesleverandør og lokale Windows-stemmer.

Tilbakeføring skjer ved å reversere appcommiten for flerspråklige guider. Behold turfilen ved behov for senere gjenåpning med alle språk. Beskyttede språkspor krever appversjonen som binder spor til språk. Produksjonssetting og avklaring av medlemskap, skoleinnstillinger og oppbevaring ligger i de eksisterende prosjektsakene.

## Lokal forhåndsvisning med OpenAI

Generatorsporet koblet den lokale forhåndsvisningen av apprevisjon `edcd6d5d` til prosjektets OpenAI-oppsett 14. desember 2026. En øvingslærer oversatte et syntetisk manus fra bokmål til fransk og spansk i Chrome. Talesyntesen genererte tre ulike MP3-spor, og alle spilte av i guiden etter språkbytte. Kall fra gjest og øvingselev svarte henholdsvis 401 og 403. Innlogging, oppdrag og filer ble prøvd mot lokale Firebase-emulatorer, med Firestore-regelkilde `e01955a6` og Storage-regelkilde `21498da8` som revisjonsgrunnlag for appen. Teksten som læreren velger å oversette eller lese opp sendes til OpenAI. Produksjonssetting og bruk av elevdata står igjen til egen avklaring.

For å gå tilbake til simulert KI startes bare den lokale appserveren med den tidligere demooppstarten. Bruk de samme emulatorene for å beholde øvingsrommet.

## Oversett hele turen

Generatorsporet videreførte appen fra `65c67864`. Læreren velger ett målspråk og kan oversette turtittel, innledning og utfylte poster i én handling. Språkversjonene bruker samme turfilformat. For delvis oversatte turer kan læreren fylle inn resten. Oversatte manus og lydspor fra tidligere arbeid beholdes. Nye manus kan redigeres og brukes til opplesing på vanlig måte.

Lengre turer oversettes i grupper under eksisterende tilgangskontroll og KI-kvote. Fullførte grupper blir tilgjengelige i kladden, og ny kjøring etter en feil kan oversette de manglende postene. KI-kallene inneholder tekstfeltene for målspråket. Firestore-regelkilde `e01955a6` og Storage-regelkilde `21498da8` er grunnlaget for forhåndsvisningen.

Chrome-prøven med øvingslærer og OpenAI bestod heloversettelse av tre poster til spansk, redigering før lydgenerering, avspilling og eksport. En prøve av resten av turen på fransk beholdt et håndredigert manus og lydsporet. Et simulert leverandøravbrudd på post seks lot læreren fortsette med den ene manglende posten. Uinnlogget bruker, øvingselev og ugyldige forespørsler ble avvist. Åtte modelltester bestod.

Tilbakeføring skjer ved å reversere appcommiten. Turfiler med flerspråklige manus og lydspor kan åpnes i forrige flerspråklige versjon.

## Lag lyd for alle poster

Generatorsporet videreførte appen fra `8460dd09`. Læreren velger originalspråket eller en oversettelse under Språk og opplesing. Et klikk lager ett lydspor per utfylt manus som mangler lyd på det valgte språket. Manusene kan redigeres før generering. Ferdige spor legges til fortløpende, og et nytt forsøk kan fortsette med de manglende sporene. Knappen gjenbruker lærerens eksisterende lydtilgang, lydkvote og turfilgrense. Forhåndsvisningen bygger på Firestore-regelkilde `e01955a6` og Storage-regelkilde `21498da8`.

Chrome-prøven med syntetiske manus og OpenAI bestod opplesing og avspilling av tre redigerte spanske manus. Etter en ny manusendring lagde knappen bare lyd til den aktuelle posten. Opplesing på originalspråket beholdt lærerens opplastede fil, og turfilen inneholdt begge språk. En simulert feil på post to lot læreren fortsette med de to manglende sporene. Ti modelltester, TypeScript og målrettet ESLint bestod.

Tilbakeføring skjer ved å reversere appcommiten. Opprettede lydspor bruker det eksisterende formatet for turoppføringer og turfiler.

## Bruk en guide direkte i Spaces

Generatorsporet videreførte apprevisjon `8e2dbbc5`. Læreren velger **Bruk i Spaces** fra turbyggeren og velger et rom, oppdragstittel og instruksjon. Den ferdige guiden legges ved som lærerens eksempel ved tildeling. Romlisten bruker eksisterende lærerrettigheter, og tildeling og privat filopplasting går gjennom de ordinære kontrollene for rommet. Guider som allerede er lastet ned kan fortsatt legges ved fra romsiden.

Chrome-prøven i den lokale forhåndsvisningen brukte syntetiske lærere og elever. En guide med bilde og lydspor på bokmål og spansk ble tildelt direkte. En elev i rommet spilte av begge språkene, og filkall fra uinnloggede og brukere i andre rom og skoler ble avvist. Romlisten utelot lukkede og arkiverte rom, familierom og rom der læreren manglet tildelingsrett. Ved et simulert brutt svar ble det eksisterende oppdraget hentet opp med lydsporet klart i medlærerrommet. Filvedlegg fra romsiden bestod også. Ti modelltester og 21 fil- og tilgangstester bestod. Regelkildene er Firestore `e01955a6` og Storage `21498da8`.

Tilbakeføring skjer ved å reversere appcommiten. Tildelte oppdrag bruker det eksisterende formatet for turoppdrag og eksempelguider.

## Legg audioguiden ved et eksisterende turoppdrag

Generatorsporet videreførte apprevisjon `c31d78e9`. Læreren velger rom og **Eksisterende turoppdrag** under **Bruk i Spaces**. Lagringen oppdaterer lærerens eksempelguide på oppdraget. En eksisterende guide vises med tittel og krever bekreftelse før erstatning. Appen sperrer en oppdatering hvis en annen økt har endret guiden siden oppdraget ble valgt.

Private mediefiler lastes opp til oppdraget med samme lærerrettighet og bindes til oppdragets opprettelse og versjon. Ved erstatning stenges de tidligere filadressene når guiden byttes, og frakoblede filer ryddes opp. Regelkildene er Firestore `e01955a6` og Storage `21498da8`.

I lokal Chrome ble et eksisterende øvingsoppdrag oppdatert med bilde og lyd på bokmål og spansk. Avspilling som elev, eksplisitt bekreftelse og gjenoppretting av lagring etter et brutt svar bestod. Filtesten verifiserte også erstatning av en medlærer, avvisning av eldre versjon og at elevinnleveringen og de øvrige oppdragsfeltene ble bevart. Ti modelltester, 22 fil- og tilgangstester, TypeScript og målrettet ESLint bestod.

Tilbakeføring skjer ved å reversere appcommiten. Eksempelguiden som er lagt inn kan vises i den tidligere appversjonen. Ved behov for en tidligere guide kan den legges ved på nytt fra den originale turfilen.

## Fjern audioguiden fra et turoppdrag

Generatorsporet videreførte apprevisjon `f55a5d24`. Læreren kan velge **Fjern audioguiden** inne i oppdraget og bekrefte fjerning av den navngitte eksempelguiden. Handlingen avgrenser oppdateringen til eksempelguiden og revisjonen dens. Oppdraget, innstillingene, elevinnleveringene og elevmediene bevares.

Serveren krever lærerrett og gjeldende eksempelrevisjon i et åpent rom. Oppdateringen fjerner koblingen til de private lærerfilene før oppryddingen. Elevens egne filer blir fortsatt kontrollert mot elevinnleveringen. Regelkildene er Firestore `e01955a6` og Storage `21498da8`.

Chrome-prøven i det lokale øvingsrommet bestod avbrutt og bekreftet fjerning, oppfrisking etter brutt svar og avspilling av elevens innleverte lyd i samme oppdrag. De tidligere bilde- og lydadressene for eksempelguiden svarte 404. Filtesten kontrollerte avslag for elev, lærer fra annet rom, lukket rom og utdatert revisjon. Ti modelltester og 23 fil- og tilgangstester bestod.

Tilbakeføring skjer ved å reversere appcommiten. En fjernet eksempelguide kan legges ved på nytt fra turbyggeren eller den originale turfilen.

## Rediger audioguiden fra oppdraget

Generatorsporet videreførte apprevisjon `cab8ec8e`. Læreren åpner **Rediger audioguiden** på oppdragssiden og får den lagrede eksempelguiden inn i turbyggeren. **Lagre i oppdraget** lagrer på samme oppdrag og går tilbake til visningen. Lagringen bruker den opprinnelige eksempelrevisjonen for å avvise overskriving fra en annen økt.

Ved redigering gjenbrukes bare eksisterende private filer som allerede er festet til samme oppdrag, post og språk. Et redigert manus mister den tidligere syntetiske lyden, slik at læreren kan lage lyd fra det nye manuset. Nye filer lastes opp med ordinær autorisasjon og revisjonskontroll. Regelkildene er Firestore `e01955a6` og Storage `21498da8`.

Én lokal Chrome-prøve dekket kartpunkter, bilde, oversettelse til spansk, opplesing, direkte tildeling, avspilling og elevinnlevering. Læreren åpnet samme oppdrag i turbyggeren, oppdaterte et manus og lydsporet, la til en post og lagret. Uendrede private filer beholdt samme referanser, elevinnleveringen kunne åpnes, og en elev kunne ikke åpne lærerredigeringen. Filtesten bekreftet at medlæreren kunne gjenbruke en eksisterende fil i samme post og at flytting av referansen til en annen post ble avvist. TypeScript, målrettet ESLint, ti modelltester og 23 fil- og tilgangstester bestod.

[Betaprøven](321explore-beta.md) beskriver én gjennomkjøring og inneholder tekst til et betainnlegg. Den lokale forhåndsvisningen er oppdatert. Ingen Vercel-distribusjon for denne 321explore-grenen var registrert ved kontrollen.

Tilbakeføring skjer ved å reversere appcommiten. Den lagrede guiden bruker samme oppdrags- og filformat som den tidligere visningen.

## Læreropptak, kartavspilling og elevfremdrift

Generatorsporet videreførte apprevisjon `96948e23`. Læreren kan ta opp opptil ett minutt per post i både turbyggeren og redigeringen fra Spaces. Opptaket blir postens originale lydspor og følger de samme mediegrensene som en lydfil. En kartnål åpner posten og spiller av lydsporet for språket i guiden når posten har lyd. Elever kan fortsatt bruke postlisten.

Læreren ser **Startet** etter første lagring av et elevutkast. Serveren sender status og lagret visningsnavn til læreren. Selve utkastet med tittel, tekst, kartpunkter og medier forblir privat fram til levering. Etter levering kan læreren åpne guiden og godkjenne deling i rommet. Elevvisningen viser bare delte guider fra andre elever. Regelkildene er Firestore `e01955a6` og Storage `21498da8`.

Den samlede Chrome-prøven i lokal Firebase brukte syntetiske kontoer og mikrofonsignal. Læreren plasserte poster og brukte opptak, bilde og lydfil i et oppdrag. Eleven spilte begge poster fra kartet, lagret en egen post og leverte den. Læreren så statusene og godkjente deling. Elevguiden kunne spilles fra kartet. En kontroll på mobilbredde med Kartverkets kartfliser bekreftet også avspilling med Enter. Ti modelltester, 23 fil- og tilgangstester, TypeScript og målrettet ESLint bestod.

Tilbakeføring skjer ved å reversere appcommiten. Lyd og elevarbeid lagres i det eksisterende formatet. Åpning i plattformen avventer den manuelle [betaprøven](321explore-beta.md).

## Publisert beta på 321school.com

Generatorsporet integrerte 321explore fra `cafce173` i det aktive skolegrunnlaget `8b7f485c`, fra verifisert GitHub-master `11f390cb`. Produkteier hadde prøvd kart, lærer- og elevvisning, bilde og lyd før godkjenning. Apprevisjon `be1eb01f239bf348b139e300bdc55c5a1745b87c` ble bygd med produksjonsinnstillingene før `321school.com` ble flyttet til `dpl_CxPBPHwoUZnk92rR7Sc2dPfm5kPz` 14. desember 2026. Lærere finner **321explore** merket **Beta** under **Verktøy**. De eksisterende øvrige domenetildelingene og omdirigeringene ble bekreftet etter byttet.

Den integrerte skoleutgaven åpnet turbyggeren fra betakortet i Chrome med en syntetisk lærerkonto. En syntetisk elevkonto fikk beskjed om lærerkravet ved direkte åpning. Produksjonsbygget, TypeScript, ESLint, 15 modell- og rolletester, 23 fil- og tilgangstester og sju romslettingstester bestod. Tolv HTTP-kontroller bestod både på det beskyttede bygget og på 321school.com. De dekket de nye sidene, forventede 401-avslag og eksisterende inngang for personlig elevkode og husk-valg. Det første aggregerte produksjonsoppslaget viste ingen feil på nivå error eller fatal. Lærer- og elevflyten med opptak, innlevering og godkjenning ble kjørt med øvingsdata lokalt. Ingen innleveringer eller KI-kall ble opprettet i produksjonskontrollen.

Tilgangen bruker plattformens eksisterende lærerroller og Space-medlemskap. Firestore-kildeblob `20c45115b2e7d51ded32d72798d5afde5bf5c77e` og Storage-kildeblob `21498da82ceb0821f2a66bb8e66fcbb9ee129f1c` følger skolegrunnlaget. Ingen regelsett ble distribuert. For tilbakeføring kontrolleres først at det fortsatt er denne utgivelsen som er aktiv. Bare `321school.com` flyttes i så fall tilbake til `dpl_EHHAUHHqJXfUNutiF3aUKNdzA5t7`. Eventuelle data fra betaperioden beholdes i eksisterende lagring. [Betakortet](https://321school.com/nb/tools) · [Turbyggeren](https://321school.com/nb/321explore) · [Vercel-bygget](https://vercel.com/jan-hogne-christiansens-projects/321skole-translate/CxPBPHwoUZnk92rR7Sc2dPfm5kPz)

## Bildeforhåndsvisning i lærerbyggeren

Generatorsporet rettet bildevelgeren fra skoleappen `be1eb01f`. Den nye apprevisjonen `39b04af6` viser bildet direkte når læreren velger det i turbyggeren. Bildevelgeren bytter fra **Velg bilde** til **Bytt bilde** når posten har et bilde. Eksisterende turfiler og oppdragsguider bruker samme medieformat. Firestore-kildeblob `20c45115` og Storage-kildeblob `21498da8` er uendret.

I lokal Chrome bestod avvisning av ugyldig bilde, visning av bildet i guiden, fjerning og nytt bildevalg, ny åpning av turfilen og visning av det private bildet som lærer og elev i Spaces. TypeScript, målrettet ESLint og Vercel-bygget bestod. Tolv HTTP-kontroller bestod før og etter at `321school.com` ble tildelt `dpl_6iAJqBCc2iVU2LRboUKPy1z91JoZ` 14. desember 2026. Live-bygget leverte de nye bildevalgene. Øvrige tildelinger ble lest tilbake, og den første aggregerte kontrollen hadde ingen feil på nivå error eller fatal. Tilbakeføring skjer ved å flytte bare `321school.com` til forrige bygg `dpl_CxPBPHwoUZnk92rR7Sc2dPfm5kPz` etter kontroll av aktivt bygg.

## Utekart og avspilling ved ankomst

Generatorsporet bygde videre på den publiserte skoleappen `39b04af6` fra verifisert GitHub-master `11f390cb`. I apprevisjon `3b0d8d62` får hver kartpost en valgfri radius på 15–200 meter. Eldre guider bruker 30 meter. Radius lagres som et valgfritt felt i det eksisterende Explore-formatet, både i turfiler og Spaces. Kartet viser sonen og fremhever den nærmeste posten når posisjonen er innenfor med tilstrekkelig nøyaktighet.

Egen posisjon, sentrering og stort kart er tilgjengelig både i turbyggerens guidevisning og i Spaces. Posisjonsmålinger brukes i nettleseren etter brukerens valg og lagres ikke i guiden eller i Spaces. Avspilling ved ankomst aktiveres av brukeren. En post med lyd spilles automatisk én gang per åpnet guide. Kartnåler og postliste åpner fortsatt avspilling manuelt. Ved avslag fra nettleserens avspillingsregler kan lyden startes fra spilleren.

I Chrome på mobilbredde med syntetiske roller og simulert GPS bestod lagring av radius, fullskjerm, løpende posisjon, visuell markering og automatisk lyd inne i sonen, avvisning av unøyaktig GPS, ingen gjentakelse og manuell avspilling ved avslag på posisjon eller automatisk lyd. Full vindusstørrelse er også prøvd uten nettleserens native fullskjermstøtte. TypeScript, ESLint, tolv modelltester og 23 fil- og tilgangstester bestod. Fysisk uteprøve av denne revisjonen gjenstår.

Produksjonsbygget `dpl_7oxP54vsLZ7j8NsCz8x3DgAcfaKj` ble tildelt `321school.com` 14. desember 2026. Tolv kontroller bestod både på det beskyttede bygget og på live-domenet. De nye kartvalgene ble bekreftet i levert nettleserkode for turbyggeren og Spaces. Øvrige domenetildelinger og omdirigeringer ble bekreftet. Regelkildene er Firestore `20c45115` og Storage `21498da8`. Ved tilbakeføring kontrolleres den aktive tildelingen først, før `321school.com` eventuelt settes tilbake til `dpl_6iAJqBCc2iVU2LRboUKPy1z91JoZ`. [Uteprøven](321explore-beta.md#uteprøve)

## Lærerbygger med faner og lokale utkast

Generatorsporet bygde videre på skoleappen `3b0d8d62` fra verifisert GitHub-master `11f390cb`. Apprevisjon `d87f3e3e` deler lærerflaten i **Om guiden** og **Poster**. Om guiden inneholder originalspråk, nivå, forsidetekst og valg av oversettelsesspråk. Posten viser manus og lyd for det valgte språket. Læreren kan redigere manus, laste opp eller ta opp lyd, og bruke eksisterende KI-funksjoner. Et allerede opplastet lydspor kan bevares ved senere oversettelse av manuset. Bilde, kart, forhåndsvisning og deling bruker dagens guideformat.

**Lagre utkast** og **Åpne utkast** bruker nettleserens IndexedDB. Hver rad tilhører én lærer-ID på dette nettstedet. En lokal revisjon avviser overskriving fra en eldre fane. Valgte oversettelsesspråk, også de uten ferdige oversettelser, lagres med utkastet. Lagrede turfiler og eksisterende Space-guider kan åpnes med det samme guideformatet. Elevens gamle oppgaveflyt har samme lagringsmodell.

I lokal Chrome ble en eldre femposters turfil åpnet. De fem postene, to lydspor, bilde, kartposisjoner, radius og språkvalg ble gjenåpnet etter at fanen ble lukket. En eldre fane fikk konfliktmelding, og en annen lærerkonto i samme nettleser fikk en tom utkastliste. Den gjenåpnede guiden ble delt til et syntetisk Space, og eleven spilte av det engelske lydsporet. TypeScript, ESLint og 13 modelltester bestod. Tolv HTTP-kontroller bestod på det beskyttede bygget og på live-domenet. Live-koden inneholdt de nye fanene og utkastlagringen. Ingen kundeinnhold ble brukt i testen.

`321school.com` ble tildelt produksjonsbygget `dpl_8QtbPTAn6pcsHAk8xPCmtVVsrkQX` 15. desember 2026. Firestore-kildeblob `20c45115` og Storage-kildeblob `21498da8` er bevart. Ved tilbakeføring kontrolleres først gjeldende tildeling, før `321school.com` eventuelt settes tilbake til `dpl_7oxP54vsLZ7j8NsCz8x3DgAcfaKj`. Nettleserutkastene blir liggende lokalt. [Lærerens prøve](321explore-beta.md#lærerens-utkast)

## Rutevisning og postvisning i lærerbyggeren

Generatorsporet bygde videre på lærerappen `d87f3e3e` fra GitHub-master `11f390cb`. Apprevisjon `0bef0f5d` gir venstrestolpen en inngang til **Ruteoversikt** og direkte tilgang til postene. Ruten har fanene **Om ruten**, **Poster** og **Språk og lyd**. Poster viser rekkefølge, mediestatus og flytting. Oversettelse og lyd for hele ruten ligger under Språk og lyd. Hver post har **Manus og lyd**, **Bilder** og **Kart**. Ved bytte til en annen post beholdes den valgte postfanen. Dagens stabile post-ID-er og lagringsformater brukes videre.

Den lokale prøven i Chrome brukte en eldre turfil med fem syntetiske poster. Engelsk manus, opplastet lyd, oversatt bildebeskrivelse og justert radius fulgte posten etter flytting og gjenåpning av utkast. Rute- og postfanene, tastaturbytte, mobilbredde på 390 px, deling til et øvingsrom og lærerens og elevens visninger i Spaces ble prøvd. TypeScript, ESLint og 13 modelltester bestod. KI-generering har modelltestdekning for de eksisterende jobbene, og betjeningen av knappene ble kontrollert i den lokale flaten.

Prøvebygget kjører på `127.0.0.1:3188` med syntetiske kontoer og lokal Firebase. Firestore-kildeblob `20c45115` og Storage-kildeblob `21498da8` er bevart. Tilbakeføring i arbeidskopien kan gjøres ved å reversere apprevisjonen. Neste beslutning tas etter produkteiers lokale prøve av navigasjonen.

## Språkstatus, enkeltpost og læreropptak

Generatorsporet bygde videre på den lokale lærerappen `0bef0f5d` fra verifisert GitHub-master `11f390cb`. I apprevisjon `ee9c4a30` viser **Ruteoversikt → Poster** manus- og lydstatus for valgt språk. Statusknappene åpner postens **Manus og lyd** på samme språk. **Prøv denne posten** bruker det samme postkortet som guidevisningen. Ledetråd og svar kan redigeres per språk i en valgfri seksjon. Eleven kan åpne svaret i guiden. Lagringsknappen for lokale lærerutkast viser tidspunkt for siste lagring eller markerer ulagrede endringer.

Grensen på ett minutt kom fra en timer i opptakeren. Læreropptak kan nå vare i opptil fem minutter, også når læreren åpner turbyggeren fra et oppdrag. Den løpende opptakstiden vises. Elevopptak har ett minutts grense, og lydfiler bruker den eksisterende grensen på 8 MiB per fil. Turfil, nettleserutkast og Space-oppdrag bruker dagens lagringsformater. Regelkildene er Firestore `20c45115` og Storage `21498da8`.

I lokal Chrome ble en syntetisk femposters turfil åpnet. Den engelske statusen viste manglende lyd selv om posten hadde norsk lyd. Statuslenken åpnet riktig manus, og enkeltposten viste bilde, ledetråd og skjult svar. Et mikrofonopptak med syntetisk lyd passerte 1:00, ble avsluttet manuelt og spilte i forhåndsvisningen. Etter avslag på mikrofontilgang fungerte opplasting av lydfil. Utkast viste lagringstid og ulagrede endringer, og den lagrede guiden åpnet med opptaket på riktig språk. Med syntetisk elevkonto på mobilbredde kunne lærerens guide med opptak, bilde og gåte åpnes i Spaces. Den lokale kartprøven bestod automatisk avspilling med nøyaktig simulert GPS, fullskjerm og manuell avspilling ved avslag på posisjon. TypeScript, målrettet ESLint og 13 modelltester bestod.

Prøvebygget ligger på `127.0.0.1:3189` med lokal Firebase. Nettleserutkast fra port 3188 hører til den adressen. En turfil kan åpnes på begge adresser. Fem minutters automatisk stopp og opptak på fysisk mobil er åpne punkter før en eventuell publisering. Appendringen kan reverseres med en tilbakeføringscommit for `ee9c4a30`.

## Stabilt fanebytte og kartverktøy i lærerbyggeren

Generatorsporet bygde videre på lokal revisjon `a69cbece` fra verifisert GitHub-master `11f390cb`. Apprevisjon `7ef42e67` holder faneraden i samme posisjon når et kort bildepanel erstatter et langt manus. Lyd- og bildeopplasting viser formater og maksimumsstørrelser. Bilder bruker JPEG, PNG og WebP opptil 4 MiB. Lyd bruker MP3, M4A, WAV, Ogg og WebM opptil 8 MiB.

Læreren kan åpne kartet i fullskjerm, søke etter norske stedsnavn og velge satellitt som bakgrunn. Søk sendes først når læreren velger Søk. Et treff flytter kartet, og læreren plasserer nålen. Bakgrunnslaget er Sentinel-2 fra 2016. [Kartverkets stedsnavn-API](https://data.norge.no/nb/data-services/f5976088-d214-3fd9-8b9e-cd3a68416469/apent-stedsnavn-api-fra-kartverket) · [EOxCloudless 2016](https://cloudless.eox.at/documentation/faq)

Et drahåndtak endrer sirkelradiusen. Læreren kan også tegne en sone ved å sette hjørner, angre siste hjørne og velge **Bruk polygon**. Sonen lagres som valgfrie koordinater i Explore-guiden og følger nettleserutkast, turfil og guidevedlegg i Spaces. Guider med sirkel bruker fortsatt radius. Elevens nøyaktige posisjon innenfor sonen kan aktivere lyd når eleven har valgt avspilling ved ankomst. Appen bruker GPS lokalt i guidevisningen. Regelkildene er Firestore `20c45115` og Storage `21498da8`.

Chrome-prøven brukte syntetisk lærer, elev og tur med fem poster. Fanen holdt posisjonen i oppsettet der forrige bygg flyttet den 36 piksler. Fullskjerm, faktisk stedssøk og satellittfliser, økning av radius fra 30 til 96 meter, avvist selvkryssing, lagring og gjenåpning av polygon samt avspilling fra en nøyaktig simulert posisjon i Spaces bestod. Guidens ankomstkontroll avstod fra avspilling utenfor sonen og ved unøyaktig posisjon. TypeScript, målrettet ESLint og 14 modelltester bestod.

Forhåndsvisningen ligger på `127.0.0.1:3190` med lokal Firebase. Mobilbruk ute og kartbildenes detaljnivå er åpne punkter for neste prøve. Tilbakeføring kan gjøres ved å reversere `7ef42e67`. Ved en tilbakeføring behandles poster som sirkler i den tidligere visningen, og polygoner skal eksporteres eller beholdes i kildeutkastet før eventuell viderelagring med eldre appkode.

## Fullfør polygon og få forslag til steder og adresser

Generatorsporet videreførte lokal revisjon `2f442ec4` fra verifisert GitHub-master `11f390cb`. I apprevisjon `36211292` markerer kartet første hjørne med en knapp når læreren har satt minst tre hjørner. En stiplet linje viser den siste kanten. Læreren lukker sonen ved første hjørne eller med **Fullfør polygon**. Valideringen viser beskjed ved kryssende kanter, og **Angre hjørne** lar læreren rette tegningen. Eksisterende soner bruker samme guideformat.

Kartet gir forslag etter tre tegn og en kort skrivepause. Stedsnavn slås opp i Kartverkets stedsnavnregister, og adresseoppslag legges til fra fire tegn. Søket sender teksten i kartfeltet til Geonorge uten innloggingsdata, nettleserhenvisning eller elevposisjon. Forespørsler avbrytes ved ny tekst, og treffene ligger midlertidig i kartfanen. Valg av treff flytter kartet. [Kartverkets stedsnavn-API](https://data.norge.no/nb/data-services/f5976088-d214-3fd9-8b9e-cd3a68416469/apent-stedsnavn-api-fra-kartverket) · [Kartverkets adresse-API](https://api.kartverket.no/adresser/v1/)

Sentinel-2 brukes som satellittoversikt. Ved zoom over 14 viser kartet Kartverkets detaljkart. **Vis satellittoversikt** zoomer ut rundt samme sentrum. Copernicus sitt skarpere europeiske bildelag svarte HTTP 503 under prøven. Tilgang, visningsvilkår og kvalitet på et skarpere lag må verifiseres før det eventuelt tas i bruk. [Copernicus VHR-EIM](https://land.copernicus.eu/en/news/new-web-map-service-available-for-vhr-image-mosaic-2021)

Lokal Chrome-prøve med syntetisk lærer, elev og GPS bestod autoforslag for `Osl`, tastaturvalg, Holmenkollen idrettsanlegg og adressen Kirkegata 1 i Ålesund. Berøring ved 390 px bestod også mens adresseoppslaget var blokkert. Et forsinket svar erstattet ikke nye forslag. Fullskjerm, klikk på første hjørne, avvist selvkryssing, lagring, turfiler og avspilling i Spaces bestod. Satellittoversikten mottok ekte bildefliser, og detaljkartet kom tilbake ved innzooming. TypeScript, målrettet ESLint og 14 modelltester bestod.

Forhåndsvisningen ligger på `127.0.0.1:3191` med lokal Firebase og syntetiske kontoer. Regelkildene er Firestore `20c45115` og Storage `21498da8`. Tilbakeføring kan gjøres ved å reversere apprevisjon `36211292`.

## Verdenskart og direkte satellittvalg

Generatorsporet videreførte lokal revisjon `bdf3d5a1` fra verifisert GitHub-master `11f390cb`. Apprevisjon `04ab4619` bruker MapLibre til å vise **Verdenskart** fra OpenFreeMap som standard. **Norgeskart** viser Kartverkets topografiske fliser. Valgene finnes i lærerbyggeren og i guidevisningen. Kartverkets søk dekker norske steder og adresser. Utenfor Norge kan læreren plassere nåla direkte på kartet eller angi koordinater. [OpenFreeMap](https://openfreemap.org/quick_start/) · [Kartverkets adresse-API](https://api.kartverket.no/adresser/v1/)

**Satellitt** viser Sentinel-2-bildene direkte. Hvis kartet er zoomet tettere enn laget støtter, zoomer MapLibre ut til nivå 14 rundt samme sentrum og setter dette som øvre grense til et annet kartlag velges. Ved flisfeil kan brukeren prøve igjen eller velge et annet kartgrunnlag. EOxCloudless er et oversiktslag. Det skarpere Copernicus-laget svarte fremdeles HTTP 503 ved prøven. [EOxCloudless](https://cloudless.eox.at/documentation/faq) · [Copernicus VHR-EIM](https://land.copernicus.eu/en/news/new-web-map-service-available-for-vhr-image-mosaic-2021)

Kartfliser hentes fra den valgte kartleverandøren. Kartvisningen bruker de eksisterende postene, koordinatene og sonene fra Explore. Chrome-prøven brukte syntetiske kontoer og testdata. Virkelige vektorfliser viste Tokyo, og en post kunne plasseres der. Fliser fra EOX kom inn direkte etter valg av satellitt fra stor zoom, og en simulert flisfeil kunne avhjelpes med **Prøv kartet igjen**. Post og polygon bestod kartbytte, fullskjerm og eksport. Norske søketreff og ekte Kartverket-fliser ble prøvd ved Holmenkollen. Eleven åpnet verdenskartet på mobilbredde i Spaces, og lyd startet ved en nøyaktig simulert posisjon i polygonet i Tokyo. TypeScript, målrettet ESLint og 14 modelltester bestod.

Forhåndsvisningen ligger på `127.0.0.1:3192` med lokal Firebase. Regelkildene er Firestore `20c45115` og Storage `21498da8`. Tilbakeføring kan gjøres ved å reversere apprevisjon `04ab4619`.

## Publisering av den oppdaterte 321explore-betaen

Generatorsporet publiserte apprevisjon `f4bebc1d555f63c674d795ea96b41de9a2a2b262` på `321school.com` 15. desember 2026. Arbeidsgrunnlaget var verifisert GitHub-master `11f390cb` og forrige skolebygg `dpl_8QtbPTAn6pcsHAk8xPCmtVVsrkQX`. Leveransen dekker lærerens rute- og postfaner, manus- og lydstatus, enkeltpost, utkaststatus, opptak og bilde-/lydfelt. Den dekker også verdenskart, Norgeskart og satellitt, norsk sted- og adressesøk, radius og polygon i lærer- og elevflyten. Polygon følger guiden som valgfrie posisjonsdata. Regelkildene er Firestore `20c45115` og Storage `21498da8`.

Det første beskyttede produksjonsbygget med standard miljøinnstillinger viste en annen innmeldingsvariant enn live. Utrullingen brukte derfor en ny kandidat med bygg- og kjøretidsverdien `true` for `PRIVATE_PUPIL_CODE_ENABLED`, `NEXT_PUBLIC_PRIVATE_PUPIL_CODE_ENABLED`, `NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED` og `NEXT_PUBLIC_PRIVATE_PUPIL_REMEMBER_BROWSER`. Disse innstillingene gjelder dette bygget. Produksjonsbygget `dpl_2gfEtCunxbm9r3ZkcPDKHbxJp6LQ` ble godkjent mot det beskyttede bygget før aliaset ble flyttet. [Vercel-bygg](https://vercel.com/jan-hogne-christiansens-projects/321skole-translate/2gfEtCunxbm9r3ZkcPDKHbxJp6LQ)

På den beskyttede kandidaten og på live bestod 12 HTTP-kontroller av sider, elevkodefelt, husk-valget og avvisning av uinnloggede API-kall. Begge leverte ni kontrollerte funksjonsmarkører i nettleserkoden, inkludert OpenFreeMap, satellittfliser, adresseoppslag og polygonavslutning. Etterkontrollen sammenlignet syv alias med de tidligere kartleggingene. Fjorten modelltester og målrettet ESLint bestod. Lærer- og elevflyten med GPS og avspilling ble kjørt lokalt med syntetiske kontoer og øvingsdata.

Ved tilbakeføring kontrolleres først aktivt alias. Hvis `321school.com` fortsatt peker på `dpl_2gfEtCunxbm9r3ZkcPDKHbxJp6LQ`, kan det settes tilbake til `dpl_8QtbPTAn6pcsHAk8xPCmtVVsrkQX`. En eldre app viser polygonposter som sirkler. Ved tilbakeføring bør en tur med polygon beholdes som turfil eller utkast fra den nyere byggeren før eventuell lagring med en eldre versjon. [321explore beta](https://321school.com/nb/321explore)

## Ett verdenskart i Explore

Generatorsporet videreførte publisert apprevisjon `f4bebc1d` fra verifisert GitHub-master `11f390cb`. Lokal revisjon `38dc64d7` viser ett sammenhengende OpenFreeMap-kart i lærerbyggeren og guidevisningen. Valg mellom ulike grunnkart er fjernet fra kartflaten. Norske Kartverket-oppslag flytter det samme kartet. Fullskjerm, plassering, radius og polygon bruker de samme guidekoordinatene. [OpenFreeMap](https://openfreemap.org/quick_start/)

Sentinel-2-oversikten er tatt ut av prøvebygget etter tilbakemelding om bildekvalitet. Et bildelag beregnet for plassering av poster krever verifisert detaljnivå, dekning og tilgang. Norge i bilder krever tilgangstoken, og de europeiske Copernicus-tjenestene for 2018 og 2021 svarte HTTP 503 ved prøven. MapTiler og ArcGIS er mulige kilder med egen API-tilgang. [Norge i bilder](https://www.geonorge.no/nib) · [Copernicus VHR-EIM](https://land.copernicus.eu/en/news/new-web-map-service-available-for-vhr-image-mosaic-2021) · [MapTiler Satellite](https://docs.maptiler.com/schema-raster/satellite/) · [ArcGIS Imagery](https://developers.arcgis.com/rest/basemap-styles/arcgis-imagery-webmap-get/)

I lokal Chrome bestod ny innlasting etter simulert nettverksfeil, ekte OpenFreeMap-fliser i Tokyo og Ålesund, zoom, fullskjerm, polygon og eksport. Eleven brukte samme kart på mobilbredde i Spaces. Simulert GPS inne i polygonet startet lyd. TypeScript, målrettet ESLint og 14 modelltester bestod. Forhåndsvisningen ligger på `127.0.0.1:3193` med syntetisk lærer og elev samt lokal Firebase. Regelkildene er Firestore `20c45115` og Storage `21498da8`. Tilbakeføring kan gjøres ved å reversere `38dc64d7`.

## Sirkel, polygon og kompakte kartfelt

Generatorsporet videreførte den lokale ettkartsløsningen `69b9bacb` fra verifisert GitHub-master `11f390cb`. I apprevisjon `2cb742eb` ligger symbolene **Tegn sirkel** og **Tegn polygon** under fullskjermkontrollen i lærerens kart. Koordinater og **Sett** ligger kompakt til venstre, og stedssøket ligger til høyre. Feltene stables på mobil. Lærerens radiusfelt er erstattet av håndtaket i kartet. Sirkler uten lagret radius bruker 30 meter. Håndtaket støtter både draoperasjoner og piltaster innenfor den eksisterende grensen på 15–200 meter.

Når læreren tegner et polygon på en post uten nål, blir første hjørne postens posisjon. Et polygon på en allerede plassert post bruker den lagrede nålen. Sone, radius og posisjon lagres i dagens Explore-format. Chrome-prøven med syntetiske kontoer i 1280 og 390 piksler bekreftet feltplassering, formknapper under fullskjerm, radius med mus og tastatur, polygon med og uten nål, eksport og kartet i elevvisningen. TypeScript, målrettet ESLint og 14 modelltester bestod.

Forhåndsvisningen ligger på `127.0.0.1:3194` med lokal Firebase. Regelkildene er Firestore `20c45115` og Storage `21498da8`. Tilbakeføring kan gjøres ved å reversere `2cb742eb`.

## Bilder på lærerposter

Generatorsporet videreførte lokal revisjon `fc00205f` fra verifisert GitHub-master `11f390cb`. Apprevisjon `dacf926d` gir lærerens Bilder-fane miniatyrer, teller og opptil fem bilder per post. Læreren kan velge flere filer i samme opplasting, beskrive hvert bilde og bytte eller fjerne enkeltbilder. Nye JPEG-, PNG- og WebP-filer på opptil 4 MB komprimeres lokalt i nettleseren til WebP med maks 1600 piksler langs lengste side. Utkast, turfiler og lærerens eksempelguide i Spaces beholder bildene i rekkefølge. Guidevisningen viser foreløpig det første tilgjengelige bildet. Gallerivisning for deltakere kan bygges videre på de lagrede bildene.

Nye galleribilder i Spaces har én privat filreferanse per bilde, knyttet til posten og oppdraget. Eldre turfiler beholder det opprinnelige bildet og den eksisterende språkstøtten for beskrivelsen. Tilleggsbilder har én beskrivelse per bilde. Elevbyggeren har fortsatt ett bilde per post når læreren har tillatt opplasting.

Lokal Chrome-prøve med syntetisk lærer og elev bekreftet fem miniatyrer, avvisning av et sjette bilde og avvisning av GIF. Bytte, komprimering, turfil, gjenåpnet utkast og mobilvisning bestod. Alle fem filer kunne leses av eleven i rommet. Gjester og en elev i et annet rom fikk avslag. Læreren fjernet første bilde i det samme oppdraget. Filen ble utilgjengelig, de øvrige bildene ble bevart og neste bilde ble vist på mobil. TypeScript, målrettet ESLint og 15 modelltester bestod.

Forhåndsvisningen ligger på `127.0.0.1:3195` med lokal Firebase. Regelkildene i apprevisjonen er Firestore `20c45115` og Storage `21498da8`. Prøven brukte det eksisterende emulatormiljøet med en eldre Firestore-regelfil (`498f994e` før normalisering av linjeskift). Filtilgangen i Explore ble prøvd gjennom det ordinære serverendepunktet. Tilbakeføring kan gjøres ved å reversere `dacf926d`. Behold original turfil hvis guiden åpnes og lagres i en eldre bygger som bare leser ett bilde per post.

## Publisering av kart og bilderekkefølge

Generatorsporet publiserte apprevisjon `3bce767f7908a172bc6bc9760be4273596aa5a7c` på `321school.com` fra verifisert GitHub-master `11f390cb` og forrige bygg `dpl_2gfEtCunxbm9r3ZkcPDKHbxJp6LQ`. Leveransen omfatter ett verdenskart, kartkontroller for sirkel og polygon, opptil fem bilder per lærerpost med komprimering og miniatyrer, og sortering med mus, berøring eller flytteknapper. Første bilde vises i postprøven og guiden. Rekkefølgen lagres i utkast, turfil og lærerens guide i Spaces. Omplassering beholder bildebeskrivelser og private filreferanser.

TypeScript, målrettet ESLint og 16 modelltester bestod. Lokal Chrome-prøve bekreftet sortering med mus, berøring og tastatur, gjenåpnet utkast, turfil og postprøve. En separat prøve med syntetisk lærer og elev brukte det vanlige Spaces-endepunktet. Den bekreftet lagring av ny rekkefølge i samme oppdrag, identiske private filreferanser og elevens lesetilgang til bildet som nå ligger først. Ingen elevdata ble brukt i produksjonskontrollene.

Den beskyttede produksjonskandidaten og den publiserte adressen bestod åtte HTTP-kontroller og sju funksjonsmarkører, inkludert OpenFreeMap i kartets egen fil. Elevkode og husk-valg ble kontrollert med de samme fire bygg- og kjøretidsverdiene som i forrige Explore-bygg. Etterkontrollen bekreftet de seks øvrige domenekoblingene. Regelkildene i apprevisjonen er Firestore `20c45115` og Storage `21498da8`. [Publisert bygg](https://vercel.com/jan-hogne-christiansens-projects/321skole-translate/496gufNJT3TLveryiMpbZZ42YmQh)

Ved tilbakeføring kan `321school.com` settes tilbake til `dpl_2gfEtCunxbm9r3ZkcPDKHbxJp6LQ` dersom domenet fremdeles peker på `dpl_496gufNJT3TLveryiMpbZZ42YmQh`. Den eldre byggeren leser bare det opprinnelige bildet per post, så en nyere turfil fungerer som sikkerhetskopi ved tilbakeføring.

## Bla i bilder i guiden

Generatorsporet videreførte publisert apprevisjon `3bce767f` og prosjektloggen `21738360` fra verifisert GitHub-master `11f390cb`. Apprevisjonene `719f9e46` og `786c9b29` bruker lærerens lagrede bilderekkefølge i postprøven, guiden og Spaces. Poster med flere bilder har piler, sveip på mobil og en teller. Bilde én vises når guiden eller postprøven åpnes, og når en kartnål åpner posten. Lagringsformatet og de private bildereferansene fra Spaces brukes videre.

Lokal Chrome-prøve på 390 piksler viste at både sveip og piler følger lærerens rekkefølge. Loddrett berøring lot bildevalget stå. Kartnål, postprøve og gjenåpning startet på bilde én. En syntetisk elev bladde i tre private bilder i Spaces og bekreftet ett steg per piltrykk i begge retninger. Eldre poster med ett bilde og poster uten bilder ble også prøvd. Målrettet ESLint og 16 eksisterende modelltester bestod.

Forhåndsvisningen ligger på `127.0.0.1:3197` med lokal Firebase og syntetiske kontoer. Regelkildene i apprevisjonen er Firestore `20c45115` og Storage `21498da8`. Chrome-prøven brukte det eksisterende lokale regelsettet i emulatoren. Tilbakeføring kan gjøres ved å reversere `786c9b29` og `719f9e46` i den rekkefølgen.

## Kart i ruteoversikten

Generatorsporet videreførte lokal revisjon `048bda1e` fra verifisert GitHub-master `11f390cb`. I apprevisjon `6cda5203` kan læreren velge, plassere og flytte poster fra kartfanen i ruteoversikten. Rute- og postkartet redigerer samme koordinater. Sirkelsonen følger nåla, og polygonets hjørner kan justeres i postkartet. Rutelinjen er valgfri og følger guiden via utkast, turfil og Spaces. Den kobler sammen nummererte naboposter som begge har posisjon. Kartstilen i `866858de` støtter også bakgrunnskart der de valgfrie feltene for skrifter og symboler er utelatt.

Lokal Chrome-prøve med syntetisk lærer og elev bekreftet draoperasjon, plassering av en post, koordinater oppdatert begge veier mellom fanene, rutelinje på og av, gjenåpning av utkast og turfil. Eleven så tre nummererte poster og linjen i Spaces på mobilbredde. Prøven brukte syntetisk bakgrunnskart. Målrettet ESLint og 17 modelltester bestod. Forhåndsvisningen ligger på `127.0.0.1:3198` med lokal Firebase. Appens regelkilder er Firestore `20c45115` og Storage `21498da8`. Tilbakeføring kan gjøres ved å reversere `866858de` og `6cda5203` i den rekkefølgen.

## Publisering av rutekart og bildeblading

Generatorsporet publiserte apprevisjon `776665415707b7ce1ad071359d43be23c48a18ba` på `321school.com` fra verifisert GitHub-master `11f390cb` og forrige bygg `dpl_496gufNJT3TLveryiMpbZZ42YmQh`. Læreren kan plassere og flytte poster i ruteoversikten og lagre valget om rutelinje i guiden. Lærer og elev kan bla mellom postbildene i guiden i Spaces. Ved åpning viser posten første bilde. Dataene omfatter eksisterende postkoordinater og private bildereferanser samt det valgfrie rutelinjevalget. Regelkildene i appen er Firestore `20c45115` og Storage `21498da8`. [Publisert Vercel-bygg](https://vercel.com/jan-hogne-christiansens-projects/321skole-translate/EumkF9Q37pc2PcCb3PnAY872HzJS)

De 17 modelltestene bestod. Det beskyttede bygget og produksjonsadressen bestod ni HTTP-kontroller, inkludert Spaces-siden, elevkode, husk-valget og avslag på uinnloggede kall til Explore og private filer. Kontrollene fant rutekart og bildeblading i lærerbyggeren, og rutelinje og bildeblading i nettleserkoden for Spaces. Prøvene med innlogget lærer og elev ble kjørt lokalt med syntetiske data. Produksjonskontrollen leste offentlige sider og tilgangssvar. Etterkontrollen bekreftet de seks øvrige domenekoblingene.

Ved tilbakeføring kan `321school.com` settes til `dpl_496gufNJT3TLveryiMpbZZ42YmQh` dersom domenet fremdeles peker på `dpl_EumkF9Q37pc2PcCb3PnAY872HzJS`. Det tidligere bygget viser første bilde per post og leser posisjonene i den lagrede guiden.


## Språk, oversettelser og Quiz på lærerposter

Generatorsporet videreførte prosjektloggen `d6d7032f` fra publisert apprevisjon `77666541` og verifisert GitHub-master `11f390cb`. Apprevisjon `8b692c18` deler lærerens postredigering i **Språk**, **Oversettelser**, **Bilder**, **Kart** og **Quiz**. Originalmanus og lyd ligger i **Språk**. Oversettelsesfanen viser valgte språk og manus- og lydstatus. Læreren kan fylle inn manglende oversettelser på den åpne posten og lage lyd fra de redigerte manusene. Lydopplasting og KI har egne knapper, og opptak ligger i **Lydvalg**.

Lærerens ledetråd og svar redigeres per språk i **Quiz**. Oppsettet bruker de eksisterende feltene for posttekst, lyddata og oversettelser, de samme KI-endepunktene og samme format for turfil, utkast og Spaces. Elevbyggeren bruker sitt eksisterende oppsett. Brukerroller og filtilgang følger dagens regler. Appens regelkilder er Firestore `20c45115` og Storage `21498da8`.

TypeScript, målrettet ESLint og 18 modelltester bestod. Lokal Chrome-prøve på desktop og mobilbredde brukte syntetisk lærer og simulerte KI-svar. Den bekreftet språkvalg, oversettelse av én post på flere språk, bevaring av en manuell tittel, lydgenerering fra redigert manus og gjenopptak for bare det berørte språket etter endring. Quiz, WAV-opplasting på originalspråket etter språkbytte, oversettelse av resten av ruten og turfileksport bestod.

Forhåndsvisningen ligger på `127.0.0.1:3199` med lokal Firebase. Endringen kan reverseres ved å reversere apprevisjon `8b692c18`.


## Ruteplanlegging og manusutkast for lærere

Generatorsporet videreførte lokal revisjon `0dd16f0d` fra verifisert GitHub-master `11f390cb`. Apprevisjonene `d0f4967d` og `aa99ced0` gir lærerens postoversikt kompakte kontroller og direkte tilgang til Kart, Bilder, Manus og Lyd. I **Ruteplanlegging** velger læreren sted, flere kategorier, språknivå, antall poster og ønsket manuslengde, med valgfrie tema eller fakta. KI-forespørselen lager forslag som læreren vurderer og velger før de legges til. Nåler plasseres av læreren.

I **Språk** kan læreren generere et manusutkast fra posttittelen og planinnstillingene, eventuelt med egen instruks. Læreren kan redigere utkastet før det erstatter manuset. **Oversett tekst** og **Generer lyd** bruker de eksisterende språk- og lydendepunktene. Planinnstillingene ligger i lokale lærerutkast og følger samme bruker og nettleser. Turfiler og Spaces leser de samme guidefeltene som før. KI bruker lærerens øvingsinnhold via det eksisterende Explore-endepunktet, som har lærerkrav og ordinær tekstkvote. Regelkildene er Firestore `20c45115` og Storage `21498da8`.

TypeScript, målrettet ESLint og alle 23 modelltestene bestod. En lokal nettleserprøve med syntetisk lærer genererte fire forslag, la til to av dem etter eksisterende poster og prøvde ikonknappene på 390 piksler. Språkvalget ble beholdt etter fjerning av en post. Prøven bekreftet redigering før innsetting av manus, avspilling av testlyd, oversettelse, gjenåpnet utkast og turfileksport. Forespørsel uten innlogging fikk HTTP 401, og ruteforespørsel uten sted fikk HTTP 400. Leverandørens lokalkunnskap og kvaliteten på ekte genererte forslag gjenstår å prøve.

Forhåndsvisningen ligger på `127.0.0.1:3199` og bruker Firebase-emulatorer og simulerte leverandørsvar. Den eldre kartforhåndsvisningen på port 3192 ble stanset for å frigjøre minne. Endringen kan tilbakeføres ved å reversere `aa99ced0` og deretter `d0f4967d`.


### Lokal prøve med ekte KI

I generatorsporet ble den eksisterende forhåndsvisningen på `127.0.0.1:3199` startet med den ordinære OpenAI-konfigurasjonen for apprevisjon `aa99ced0`. Innlogging, guideutkast og kvoteregistrering brukte lokal Firebase og syntetisk lærer. Regelkildene var Firestore `20c45115` og Storage `21498da8`. Prøven sendte ett kall med offentlig stedsinformasjon om Ålesund sentrum til OpenAI. Nettleseren viste tre forslag med manus på A2-nivå, og lot dem stå til gjennomgang. Leverandøren foreslo også et ubekreftet stedsnavn. Prøven bekreftet KI-koblingen og gjennomgangen i byggeren. Stedsforslagene trenger faglig kontroll. Lokal konfigurasjon kan tilbakeføres ved å starte den tidligere lokale testleverandøren på samme port.


## Publisering av postfaner og KI-ruteplanlegging

Generatorsporet publiserte revisjon `89cddaaf74934df490222bf44fa55303c6ccfbbf` på `321school.com` fra bekreftet GitHub-master `11f390cb`. Leveransen omfatter lærerens faner for Språk, Oversettelser, Bilder, Kart og Quiz, kompakt postoversikt, manusutkast per post og KI-ruteplanlegging med valg av forslag før de legges inn i guiden. Kart og bildeblading i Spaces følger samme format som i forrige utgivelse. Lærerutkast lagrer planinnstillinger lokalt. Appens regelkilder er Firestore `20c45115` og Storage `21498da8`. [Publisert Vercel-bygg](https://vercel.com/jan-hogne-christiansens-projects/321skole-translate/8ix2SaTirdRxxiMoNUgeEogWRg7n)

Alle 23 Explore-modelltester bestod, og Vercel kompilerte og typekontrollerte produksjonsbygget. Kandidaten og produksjonsadressen bestod 11 HTTP-kontroller og ressurskontroller for lærerbyggeren og Spaces. Elevkode og husk-valg brukte samme fire flagg som forrige Explore-bygg. Uinnloggede kall til KI, Spaces og private filer ble avvist. Innlogget test av KI med Ålesund som sted ble kjørt lokalt med syntetisk lærer. Produksjonsprøven brukte offentlige sider og tilgangssvar. Etterkontrollen bekreftet de seks øvrige domenekoblingene.

Tilbakeføring kan gjøres ved å sette `321school.com` til `dpl_EumkF9Q37pc2PcCb3PnAY872HzJS` dersom domenet fremdeles peker på `dpl_8ix2SaTirdRxxiMoNUgeEogWRg7n`.


## Sted og tema i KI-forslag

Generatorsporet videreførte produksjonsrevisjon `89cddaaf` og prosjektloggen `2a79317d` fra verifisert GitHub-master `11f390cb`. Apprevisjon `14a5bcd4` bruker samme stedsfelt i **Om ruten** og **Ruteplanlegging**. Valgt område, kategorier, nivå og lærerens føringer brukes også i manus for enkeltposter. En post kan få en nærmere plassering i selve KI-forespørselen. **Statuer** er en egen kategori. Når læreren oppgir kjente postnavn, beholdes bare samsvarende forslag. Ruteplanlegging kan vise færre forslag enn ønsket, også null treff. Åpne forslag uten en navngitt liste trenger fortsatt stedskontroll.

Endringen gjelder lærerbyggeren. Planen, inkludert kjente postnavn, lagres i lærerens lokale utkast. Lærerens eksplisitte KI-inndata sendes til det eksisterende Explore-endepunktet. Appens regelkilder er Firestore `20c45115` og Storage `21498da8`. Turfiler og oppdrag i Spaces bruker det eksisterende formatet.

TypeScript, målrettet ESLint og 26 modelltester bestod. Lokal Chrome med syntetisk lærer og ekte KI prøvde Ålesund sentrum, statuer, A2, maks tre poster og Avisgutten som eneste kjente post. Det kom ett forslag med manus. En egen manusforespørsel brukte ruteinnstillingene og den nærmere plasseringen. Gjenåpnet utkast beholdt sted, nivå, kategori og kjente navn. Et simulert tomt svar viste riktig melding. Mobilvisningen på 390 piksler ble kontrollert.

Forhåndsvisningen ligger på `127.0.0.1:3199` med lokal Firebase. Tilbakeføring kan gjøres ved å reversere `14a5bcd4`.


## Språkvalg og oversettelse av forsiden

Generatorsporet videreførte `14a5bcd4` via prosjektloggen `1d4fed30` fra verifisert GitHub-master `11f390cb`. Apprevisjon `74da7b24` og mobiljusteringen `80f47be4` gir lærerens **Språk og forside** en søkbar nedtrekksmeny med flervalg, originale forsidefelt og KI-oversettelse av tittel og innledning. Avkryssingen bestemmer hvilke språk som vises for redigering. Tidligere oversettelser og lyd beholdes i guiden. Lokal utkastlagring husker valgene og gjenkjenner eldre utkast.

Forsideforespørselen bruker eksisterende språk-endepunkt med tom postliste. Instruksen ber oversetteren beholde egennavn og stedsnavn i original skrivemåte, og læreren får påminnelse om å kontrollere dem. Oversettelse og lyd for enkeltposter ligger i postredigeringen. Guide- og Spaces-format, brukerroller og tilgangsregler følger eksisterende løsning. Appens regelkilder er Firestore `20c45115` og Storage `21498da8`.

TypeScript, målrettet ESLint og 27 modelltester bestod. I lokal nettleser med syntetisk lærer beholdt ekte engelske og italienske KI-svar Avisgutten og Ålesund. Ingen posttekst ble sendt. Den videre nettleserprøven brukte simulerte KI-svar og bekreftet flervalg på 390 piksler, gjenåpnet språkvalg, eksisterende forsidetittel og bevart postlyd i turfil og postredigering. Forhåndsvisningen ligger på `127.0.0.1:3199` med lokale Firebase-emulatorer. Tilbakeføring kan gjøres ved å reversere `80f47be4` og deretter `74da7b24`.


## Masseoversettelse, gjennomgang og lydproduksjon i Poster

Generatorsporet publiserte apprevisjon `c0f34c28b217a6a478fd0319469d396e7be2acb1` på `321school.com` fra arbeidskopien for postproduksjon med grunnlag i verifisert GitHub-master `11f390cb` og Explore-revisjon `21f3b882`. [Publisert bygg hos Vercel](https://vercel.com/jan-hogne-christiansens-projects/321skole-translate/4BQBynh3vBrRE5JunzdQ1eY5q6vA) inkluderer også avgrensing av KI-forslag til sted og tema og fanen **Språk og forside**. Appens regelkilder er Firestore `20c45115` og Storage `21498da8`. Ingen Firebase-regler ble endret eller publisert.

Læreren får **Postoversikt**, **Oversettelser** og **Lydproduksjon**. Oversettelse fyller bare manglende postfelt på valgte språk, uten forsidetekst. Original og oversettelse kan sammenlignes, og endringer i originaltittel eller manus markeres for ny gjennomgang. Gjennomgangsmerkene er valgfrie og lagres i lokale lærerutkast. De følger ikke turfil eller Spaces. Lyd lages separat fra ferdige manus som mangler spor. Ved endring av en oversatt tekst fjernes tilhørende KI-lyd. Opptak beholdes. Eksisterende lærer-API, kvoter og delingsformat er videreført. Elever får de ferdige tekstene og lydsporene i guiden.

Alle 31 Explore-tester, TypeScript, målrettet ESLint og produksjonsbygget bestod. En parallell lokal typekontroll gikk tom for minne og bestod da den ble kjørt alene. Med syntetisk lærer og lokale Firebase-emulatorer ble to poster prøvd på engelsk og italiensk med ekte KI og tre nye lydspor. Simulerte avbrudd ved oversettelse og opplesing ble fulgt av nytt forsøk for gjenstående arbeid. Siste versjon med størrelseskontroll ble prøvd med simulerte svar, også på 390 piksler, med redigering, gjenåpnet utkast, beskyttet opptak og eksport. Egennavn bør fortsatt sjekkes av lærer.

Både kandidaten og produksjonsadressen bestod 11 HTTP-kontroller og kontroll av bygg-ID og nettleserfiler for lærerbyggeren og Spaces. Uinnloggede kall til KI, Spaces og private filer ble avvist. Elevkode og husk-valg ble kontrollert. Innlogget KI-prøve ble kjørt lokalt. Bare `321school.com` ble flyttet. Tilbakeføring kan gjøres ved å knytte domenet til `dpl_8ix2SaTirdRxxiMoNUgeEogWRg7n` dersom det fortsatt peker på `dpl_4BQBynh3vBrRE5JunzdQ1eY5q6vA`.


## Uteaktiviteter og Turbygger

Generatorsporet videreførte publisert app `c0f34c28` via `18aa5a7e` fra verifisert GitHub-master `11f390cb`. Lokal apprevisjon `accae545c6e1e20a9a7a8d619dab37c30b1f957c` gir læreren et nytt kort i verktøyoversikten, valget mellom Turbygger og Turoppdrag, en startside med tre nylige utkast og en kompakt topp i redigeringen. Den gamle adressen `/nb/321explore` åpner Uteaktiviteter. `?view=builder` åpner Turbygger direkte. Romlenker og guideformat beholdes. Elever ser det nye navnet i Spaces. Lærerutkast og kopier ligger i dagens eieravgrensede nettleserlager. Ingen endret tilgang eller ny opplasting. Appens regelkilder er Firestore `20c45115` og Storage `21498da8`.

TypeScript, målrettet ESLint og 31 Explore-tester bestod. Lokalt i Chrome med syntetisk lærer ble kort, romvalg, oppdragsskjema i emulatoren, manuell oppstart, KI-inngang, lagring som kopi, gjenåpning, avbryt ved ulagrede endringer, import, eksport og forhåndsvisning kontrollert. Delingsdialogen brukte simulert romliste. Uinnlogget romkall ga 401. Mobilbredde 390 piksler og engelsk og portugisisk startside ble kontrollert. Ved første oppstart rapporterte Next lokalt en midlertidig gjengivelsesfeil. Den gjentatte nettleserprøven bestod. Utskriftsstiler skjulte toppen og beholdt postene. Ingen fysisk utskrift eller publisering ble gjort.

Til vurdering før videre arbeid er privat lagring av lærerens tur med medier i Mitt innhold, separat fra kopier delt til Spaces. Utskrift kan utvides med elevark uten fasit og egen lærerveiledning. Gjeldende utskrift bruker forhåndsvisningen. Tilbakeføring gjøres ved å reversere `accae545`. Ingen datamigrering er nødvendig.


## Lærerens private turer i Mitt innhold

Generatorsporet videreførte `bf52ca63` fra GitHub-master `11f390cb`. Lokal apprevisjon `fcf4f891ee3f09362e3d922d16a75f293fbbd39a`. Regelkildene er uendret, Firestore `20c45115` og Storage `21498da8`. Ingen produksjonssetting eller migrering.

- Læreren kan velge «Lagre i Mitt innhold» for en ny eller importert tur eller et lokalt utkast. Lesing og endring krever samme aktive lærerkonto. Lokale utkast lastes bare opp ved et eksplisitt valg. Turer kan åpnes, redigeres, kopieres i byggeren, slettes eller tas videre til det eksisterende delingsskjemaet. En privat lagring eller sletting endrer ingen oppdrag eller innleveringer i Spaces.
- Listen leser tittel, dato, antall poster, nivå, språk, størrelse, ID og revisjon fra `users/{uid}/outdoorTours`. Turfil med bilder, lyd, oversettelser, kart og privat redigeringsstatus lagres separat i Storage under `outdoor-tours`. API-et avleder eier fra bekreftet innlogging. Det leverer ingen åpne filadresser. Turfilgrensen er fortsatt 24 MiB. Hver del av overføringen er høyst 3 MiB. Bare en validert fil kan erstatte gjeldende revisjon.
- TypeScript, målrettet ESLint og 34 Explore-tester bestod. To separate Chrome-profiler med syntetisk lærer på lokal app og Firebase-emulatorer ble brukt. Fra lokalt utkast ble en tur på 3,53 MB lagret i to deler. En ny profil ved 390 px åpnet turen uten det lokale utkastet. Eksporten beholdt kart, bilderekkefølge og lyd på to språk. Redigering, gjenåpning, delingsskjema, sletting og vern mot overskriving fra gammel fane ble kontrollert. En ekstra avspillingsprøve stoppet ved lokal minnemangel og ble gjentatt i en ny nettleserprofil. Chrome viste begge bildene og spilte av begge WAV-sporene med dempet lyd etter språkbytte.
- En første Firestore-emulator uten innlastede regler tillot direkte metadataoppslag. Hele prøven ble gjentatt med prosjektets regler i en egen instans. Direkte oppslag fra annen konto i både Firestore og Storage ga 403. API-et avviste elev, anonym, deaktivert konto, uinnlogget, annen lærer i samme rom og lærer på annen skole. Ugyldig tur og eksternt bilde ble avvist. Av to samtidige oppdateringer lyktes bare én. Gammel sletting ble avvist. Test av opprydding ved oppdatering og sletting bestod.
- Før publisering bør driftsansvarlig følge opp lagringsforbruk, sletting ved kontofjerning og opprydding ved avbrudd. Midlertidige deler eldre enn ett døgn fjernes ved neste lagring fra samme lærer. Ved fravær av nye lagringer er det ingen tidsstyrt opprydding. Fysisk telefon og produksjon gjenstår. Utskriftsarbeidet er utsatt.
- Tilbakeføring gjøres ved å reversere `fcf4f891`. Kontoens turer blir da liggende utilgjengelige for appen. Ved behov for eksport bør turfilene hentes ut før tilbakeføring. Lokale utkast og delte kopier beholder sine eksisterende formater.


## Turbygger og Mitt innhold på 321school.com 18. desember 2026

Generatorsporet publiserte `00e73e105ced990d45da5d5e0e938fcefe20de71` fra `5eb42388` med Uteaktiviteter, Turbygger og private lærerturer. GitHub-master var `11f390cb`. Firestore-kilde `20c45115` og Storage-kilde `21498da8` er uendret. Ingen publisering av Firebase-tilgangsregler, endringer i elevdata eller migrering av lokale utkast. Det nye valget «Lagre i Mitt innhold» må brukes for å gjøre en lokal tur tilgjengelig på andre enheter.

Midlertidige opplastinger ligger separat fra lagrede turer og Space-filer. Ved ferdig overføring eller avvist sluttsteg rydder API-et opp i delene for den aktuelle overføringen. For avbrutte overføringer er [oppryddingsregelen](turbygger-midlertidige-deler.json) bekreftet i Cloud Storage med metagenerasjon 2. Den gjelder bare `.part` under `outdoor-tour-pending-v1/` fra ett døgns alder, uten krav om ny lagring. Tidsstyrt sletting skjer asynkront. Eksisterende sju dagers gjenopprettingsperiode er uendret. Regelen er kontrollert i konfigurasjonen. En faktisk utløpssyklus er ikke observert. Området var tomt før aktivering.

35 Explore-tester, målrettet ESLint og produksjonsbygg med typekontroll bestod. Tre samtidige syntetiske overføringer i emulatorene viste opprydding ved ugyldig innhold, versjonskonflikt og vellykket lagring. Foreldet sletting, samtidig redigering, feil rolle, deaktivert konto og tilgang fra annen lærer i samme rom og på annen skole ble kontrollert. Tre uinnloggede direkteoppslag i produksjon på syntetiske dokument- og filadresser ga 403. Både kandidaten og den offentlige adressen bestod 16 HTTP-kontroller og kontroll av levert kode for Turbygger, Mitt innhold og Spaces. Gjenåpning og avspilling på fysisk telefon med innlogget lærer og oppfølging av lagringsforbruk og sletting ved kontofjerning gjenstår.

Bare `321school.com` ble flyttet til `dpl_Gz5LkszwBAvYZB5zmVkMaTSmVKEn`. Ved tilbakeføring bekreft først at domenet fortsatt peker dit, og flytt det deretter tilbake til `dpl_4BQBynh3vBrRE5JunzdQ1eY5q6vA`. Kontoens turer forblir lagret, men kan ikke åpnes fra forrige app. Opprydding av midlertidige deler kan beholdes. Ved separat reversering må kun den dokumenterte regelen tas ut, etter kontroll av gjeldende regelsett.


## Bokformat i Turbygger 18. desember 2026

Generatorsporet har laget lokal apprevisjon `053aba958f0e8028187687c6de0e66e4cfe05e98` fra `d896c8e4`, videreført fra verifisert GitHub-master `11f390cb`. Produksjonen står på `00e73e10`. Firestore-kilde `20c45115` og Storage-kilde `21498da8` er uendret.

Læreren kan åpne Bokformat fra redigering, forhåndsvisning og Turer i Mitt innhold. Utskriften består av rutenavn, innledning, postnummer, tittel, manus og valgfritt opptil fem bilder per post i valgt rekkefølge. Bokformatet leser eksisterende turdata i nettleseren uten nye tilganger, lagring eller oversettelseskall. Ved ufullstendig oversettelse varsles læreren før utskrift, og manglende tekster vises på originalspråket. Kart, lyd, gåter og fasit er utelatt. Elev- og Spaces-visningene beholder sin eksisterende funksjon.

Typekontroll, ESLint og alle 38 Explore-tester bestod. Chrome mot emulatorer med syntetisk lærer bekreftet gjenåpning fra Mitt innhold, bevaring av ulagrede endringer, språkbytte, varsel ved manglende tekst, bildevalg og mobilbredde 390 px. Uleselig bilde stoppet utskriftsknappen. Utskriftskallet ble kontrollert med simulert dialog og PDF-er ble generert med Chromes utskriftsmotor. Visuell A4-kontroll av fem poster med elleve illustrasjoner ga to sider med bilder og én uten. Langt manus på to sider og blandede bildeformater ble kontrollert separat. Fysisk skriver og mobilnettlesere er ikke testet. Mulige neste steg er et elevhefte med skriveplass og en egen lærerveiledning. Lokal tilbakeføring gjøres ved å reversere `053aba95`. Ingen migrering er nødvendig.

## Bokformat publisert på 321school.com 18. desember 2026

Generatorsporet publiserte `ea77c78cb823e885eef7f652b0c836dbf81eed4e` med appendringen `053aba95` som `dpl_95z6Fn5VmGP9X2jZjNzMsk5Zz7pA` på 321school.com. Firestore-kilde `20c45115` og Storage-kilde `21498da8` er uendret. Læreren kan skrive ut egne turer fra Mitt innhold og Turbygger. Ingen endring av lagrede turer, elevdata, tilgang eller Firebase-regler.

Alle 38 Explore-tester, målrettet ESLint og produksjonsbygget bestod. Både testbygget og 321school.com bestod 17 HTTP-kontroller, inkludert avvisning av uinnloggede turkall. Leverte nettleserfiler ble kontrollert for Bokformat i Mitt innhold, tre grensesnittspråk, bildegrupper, A4-stiler og sidetall. Utskrift med lærerens egen tur og fysisk skriver gjenstår. Elevhefte og postark inngår ikke i denne versjonen.

Ved tilbakeføring, kontroller at 321school.com fortsatt peker på `dpl_95z6Fn5VmGP9X2jZjNzMsk5Zz7pA` og flytt kun dette domenet tilbake til `dpl_Gz5LkszwBAvYZB5zmVkMaTSmVKEn` (`00e73e10`). Ingen datamigrering er nødvendig.

## Tre utskriftsformater i Turbygger 18. desember 2026

Generatorsporet bygde `7318b0ef1f64334f0c759a16fd21d140c03b7dac` fra `0ee2ef76` med publisert bokversjon `ea77c78c` og verifisert GitHub-master `11f390cb`. Vercel-versjon `dpl_9neiQwAR2KDD4YRJmThauW9Cuux5` ble publisert på 321school.com. Firestore-kilde `20c45115` og Storage-kilde `21498da8` er uendret. Ingen regelpublisering eller migrering.

Læreren velger Utskrift fra Mitt innhold, redigering eller forhåndsvisning. Bokformat bruker alle bildene og manusene som før. Elevhefte og Postark bruker postrekkefølgen, første bilde og oppgaven fra Quiz på valgt språk. Manglende oppgave gir et observasjonsspørsmål. Postark forkorter posttekst over 300 tegn med varsel og beholder hele oppgaven. Elevheftet har valgfri posttekst og valg av skriveplass, tegnerute eller begge. Fasit, posisjon og lyd holdes utenfor. Dokumentene bygges i nettleseren uten nye kall til KI eller lagring av elevsvar. Ingen endring av elevflyten i Spaces.

40 Explore-tester, TypeScript, ESLint og produksjonsbygg bestod. Isolert Chrome-test med syntetisk femposterstur ga tre sider elevhefte og fem A4-postark med én post på hver. Testet bildevalg, språkbytte, manglende oversettelse, svarplass, fravær av fasit, 390 px bredde og avvisning av uleselig bilde med ny utskrift uten bilder. Verifiserte 12 ekstra kombinasjoner med lange tekster og titler etter justering av skriftstørrelsen. Både Vercel-kandidaten og 321school.com bestod 17 HTTP-kontroller inkludert avvisning av uinnloggede turkall samt kontroll av leverte nettleserfiler og utskriftsstiler. Lokal Next-server fikk minnefeil under innlogging. Inngangene fra Mitt innhold, redigering og forhåndsvisning samt retur med ulagrede endringer ble verifisert i Chrome med de faktiske komponentene, simulerte turdata og lokal navigasjon. Innlogget ende-til-ende-test på produksjonsdomenet gjenstår. Fysisk skriver og produkteierens egen tur er ikke testet.

Ved tilbakeføring, bekreft først at 321school.com fortsatt peker på `dpl_9neiQwAR2KDD4YRJmThauW9Cuux5`. Flytt kun domenet tilbake til `dpl_95z6Fn5VmGP9X2jZjNzMsk5Zz7pA`. Ingen endring av lagrede turer er nødvendig.

## Flere oppgaver per post i Turbygger 18. desember 2026

Generatorsporet publiserte `5fda1d48930c62bf8e32b4a26e916bc0f85c3474` fra `dd62832d` etter forrige app `7318b0ef` og verifisert GitHub-master `11f390cb`. 321school.com bruker `dpl_E1ydWwKJjmRxKhFmTZaPfinEZgTZ`. Firestore-kilde `20c45115` og Storage-kilde `21498da8` er uendret. Ingen endring av elevtilgang, medlemskap, Firebase-regler eller felles oppgave- og innleveringsformat i Spaces.

Læreren kan lage inntil 26 oppgaver per post med åtte typer, valgfri svarplass, hint og løsningsforslag. Flervalg har to til seks alternativer og ett valgfritt riktig alternativ. Elever kan åpne hint og svar i guiden. Oppgavene er del av turen. De samler ikke inn elevsvar og gir ingen poeng. Gamle ledetråder med oversettelser leses som gåter og konverteres når oppgavene redigeres. Nye oppgaver kan oversettes manuelt. Mangler oppgavetekst eller alternativer på et språk, brukes originaloppgaven samlet. Oppgaveoversettelse med KI og automatisk vurdering er utsatt.

Elevheftet følger oppgavenes svarformer. Læreren kan velge oppgaver på postark og ta med oppgaver i bokformatet. Nummereringen følger posten og oppgavens plass, også når én oppgave velges bort fra et postark. Lange sett fordeles på flere ark. Ufullstendige oppgaver kan lagres i private utkast, men må fullføres før deling. Hint og fasit utelates fra utskriftene.

45 Explore-tester, TypeScript, ESLint og produksjonsbygg bestod. Test av lærerkomponentene i Chrome med syntetiske turdata og simulert navigasjon dekket alle oppgavetyper, gammel gåte, flytting, sletting, språkbytte, guide og 390 px bredde. PDF-kontroll viste tre sider elevhefte og fem postark for fem poster. Lang flervalgsoppgave med seks alternativer holdt seg samlet på første ark, de tre neste oppgavene på andre ark. Etter et avvist forsøk i et tidligere testrom bekreftet eget midlertidig rom i Firebase-emulatoren at lærer kan lagre og endre et eksempel med kun oppgaver, eleven får endret rekkefølge og oppretting som elev og ugyldig fasit avvises. Testrommet ble fjernet. 17 HTTP-kontroller og kontroller av leverte filer for lærer, Spaces og utskrift bestod både på kandidaten og på 321school.com. Produksjonskontrollen omfattet ikke en innlogget brukertur eller fysisk skriver.

Før eventuell tilbakeføring må nye oppgaver sikres. Eldre appversjon ignorerer det nye feltet og kan miste oppgaver ved ny lagring. Prioriter retting fremover. Ved behov kontrolleres at 321school.com fortsatt peker på `dpl_E1ydWwKJjmRxKhFmTZaPfinEZgTZ` før bare dette domenet settes tilbake til `dpl_9neiQwAR2KDD4YRJmThauW9Cuux5`. Ingen datamigrering ble kjørt.

## Mobilvisning i Turbygger 18. desember 2026

Generatorsporet prøvde lokal app `a175c54c` fra `9210611e` etter publisert app `5fda1d48` og verifisert GitHub-master `11f390cb`. Firestore-kilde `20c45115` og Storage-kilde `21498da8` er uendret. Ingen publisering, nye lagrede data, endringer i tilgang eller endringer i tur- og innleveringsformat.

Lærer og elev kan gå direkte til en post og tilbake til det åpne kartet. Postvalg starter ingen lyd. Kartnåler og valgfri avspilling ved ankomst beholder lydfunksjonen. Lukking av kartet avslutter posisjonsfølging. Mobilredigering for lærer har felles valg for rute og post. Utskriftsvalgene har større trykkflater på mobil.

45 Explore-tester, avgrenset TypeScript, ESLint og diffkontroll bestod. Lokal Chrome-prøve med syntetisk femposterstur i guidekomponenten med Spaces-oppsett og i lærerbyggeren dekket 320–1280 px, bildebytte, språk, hint og svar, postvalg, bokformat, elevhefte og postark. MapLibre med simulert kartbakgrunn og posisjon ble prøvd med begge fullskjermvariantene, automatisk avspilling, overlappende nål og avslått posisjon. Ingen test mot innlogget rom eller fysisk telefon. Gjenstår å prøve særlig Safari, faktisk GPS og lyd ute. Kan reverseres med `git revert a175c54c` uten migrering.

## Mobilvisning publisert 18. desember 2026

Generatorsporet publiserte app `a175c54c` fra ren arbeidskopi `83f764be` med dokumentasjon, basert på verifisert GitHub-master `11f390cb` og forrige liveapp `5fda1d48`. Bare 321school.com ble flyttet til produksjonsbygg `dpl_B6q5uXpQnG1V7duWJvzWSaubrzu3`. Lærer og elev bruker eksisterende turer, medier og oppgaver. Ingen migrering eller endring av tilgang. Firestore-kilde `20c45115` og Storage-kilde `21498da8` er uendret.

45 Explore-tester og produksjonsbygg bestod. Før og etter domenebyttet bestod 15 HTTP-kontroller, inkludert avvist anonym tilgang til private turer, rom og filer. Bygg-ID, mobilmeny, språk og stiler ble bekreftet i leverte ressurser for Turbygger og Spaces. Første sjekk av driftsloggen viste ingen registrerte feil i det nye bygget. Innlogget bruk på fysisk telefon med GPS og avspilling ute gjenstår. Turmodus er utsatt.

Ved behov bekreft at 321school.com fortsatt peker på `dpl_B6q5uXpQnG1V7duWJvzWSaubrzu3`, og før bare dette domenet tilbake til `dpl_E1ydWwKJjmRxKhFmTZaPfinEZgTZ`.

## Turmodus i lokal forhåndsvisning

Generatorsporet utviklet app `84421969` fra `b0163dc6` etter mobilpubliseringen. GitHub-master var `11f390cb`. Produksjonen bruker fortsatt mobilappen `a175c54c`. Firestore-kilde `20c45115` og Storage-kilde `21498da8`.

Lærer og elev kan starte turmodus fra en guide med kartposter. Kart og panel bruker valgt språk, eksisterende bilder, lyd, oppgaver og tilgang til medier. Når brukeren gir posisjonstilgang, åpnes posten ved ankomst til en sirkel eller et polygon. Lyd ved ankomst kan slås på underveis. Postvalg fungerer også manuelt. Oppgavesvar holdes i sidens minne til turmodus lukkes. De inngår ikke i elevinnleveringer. Turformat og tilgangsregler er uendret.

45 Explore-tester, avgrenset TypeScript og ESLint bestod. Lokal Chrome-prøve med syntetiske poster dekket sirkel og polygon, upresis og avslått posisjon, post uten lyd, privat svar i nettleserens minne, lyd ved ankomst, bildeblading, dra og trykk, liggende skjerm, avslutning og lærerforhåndsvisning. Tidligere mobilprøve bestod på sju bredder fra 320 til 1280 px. Lokal prøve med ekte kartfliser åpnet en egen turfil og viste aktuell post med simulert posisjon. Gjenstår å gå en rute på fysisk telefon og prøve turmodus med innlogget elev og rombeskyttede medier. Tilbakeføring er `git revert 84421969` uten datamigrering.

## Turmodus publisert i Spaces og Turbygger

Generatorsporet publiserte app `84421969` fra arbeidskopi `3332f43a`, basert på verifisert GitHub-master `11f390cb` og forrige produksjonsapp `a175c54c`. 321school.com peker på `dpl_BmXAy7QGokd6ABHnj5xeLQkdkfLS`. Firestore-kilde `20c45115` og Storage-kilde `21498da8`. Publiseringen gjelder lærerens og elevens guidevisning og bruker eksisterende kartsoner og medier. Posisjon og oppgavesvar behandles i nettleseren under turen.

Alle 45 Explore-tester og produksjonsbygget bestod. Mobilprøven med syntetiske data bekreftet automatisk poståpning for sirkel og polygon, lyd ved ankomst, post uten lyd, manuelt postvalg, dra-bevegelse og avvist posisjonstilgang. Før og etter domenebyttet bestod 15 HTTP-kontroller, inkludert avvist anonym tilgang til private rom, turer og filer. Bygg-ID, turmodus, postpanel og lydvalg ble bekreftet i nettleserressursene til både Turbygger og Spaces. Feltprøven på fysisk telefon med Ålesund-turens egne medier gjenstår.

Ved behov kontroller at 321school.com fremdeles peker på `dpl_BmXAy7QGokd6ABHnj5xeLQkdkfLS`, og sett dette domenet tilbake til `dpl_B6q5uXpQnG1V7duWJvzWSaubrzu3`. Det kreves ingen datamigrering.

## Uteaktiviteter i lærerbiblioteket

Generatorsporet integrerte publisering og kopiering i app `e1024aa4`. Grunnlaget var verifisert GitHub-master `11f390cb` og arbeidsrevisjon `e10ae89f` med turmodus. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret.

En innlogget lærer publiserer en lagret tur fra Mitt innhold. Lærere ved andre skoler kan lagre en selvstendig kopi med bilder, lyd, oversettelser og oppgaver. Kopien kan beholde plasseringene eller åpnes i rutekartet med alle poster klare for ny plassering. Private planleggingsnotater og korrekturhistorikk følger ikke med. Publiseringer lagres som versjonerte dokumenter i et eget serverstyrt medieområde med en bibliotekoppføring i Firestore. Forfatteren kan oppdatere eller trekke bibliotekversjonen. Mottakernes kopier og forfatterens private tur lever videre uavhengig av dette. Elevdata og rom er ikke del av bibliotekoppføringen.

46 Explore-tester bestod. Integrasjon mot egne Auth-, Firestore- og Storage-emulatorer brukte to syntetiske lærere fra ulike skoler og en elev. Prøven dekket begge kartvalg, medier, oversettelser, oppgaver, ny plassering, samtidig gjentatt kopiering, redigering, versjonskonflikt, oppdatering, sletting av kildetur og tilbaketrekking. Tilgang uten innlogging og som elev ble avvist, og den andre læreren kunne hverken åpne den private kildeturen eller trekke forfatterens publisering. Chrome-prøven gikk gjennom knappene i Mitt innhold og biblioteket og åpnet begge variantene i Turbygger. Avgrenset TypeScript, ESLint og kontroll av endringssettet bestod.

Produksjonsbygget `dpl_H6LaKGbNUKbK2pPvD1QH9EGZT25c` er publisert på 321school.com. På både kandidaten og domenet bestod 14 HTTP-kontroller og fem kontroller av leverte nettleserressurser. Innlogget publisering og kopiering er prøvd i emulator, og første bruk med en ekte lærertur i produksjon gjenstår. Første driftskontroll viste ingen registrerte feil i bygget. Det er ingen loggdrain for prosjektet.

For å reversere visningen, bekreft først at 321school.com fortsatt bruker `dpl_H6LaKGbNUKbK2pPvD1QH9EGZT25c` og før dette domenet tilbake til `dpl_BmXAy7QGokd6ABHnj5xeLQkdkfLS`. Bibliotekoppføringene beholdes til funksjonen eventuelt åpnes igjen. Lærernes allerede lagrede kopier bruker eksisterende privat turformat.

## Ruteoversikt med forsidebilde, originalspråk og oversettelser

Generatorsporet utviklet app `fed6a13f` i en egen arbeidskopi fra bekreftet GitHub-master `11f390cb` med bibliotekversjonen `401918e1`. Lokal forhåndsvisning bruker et isolert Firebase-demoprosjekt. Produksjonsversjonen av biblioteket er fremdeles `e1024aa4`. Firestore-regler `20c45115` og Storage-regler `21498da8`.

Om ruten viser forside og nøkkeltall. Læreren redigerer originalteksten i Språk, velger språk og redigerer oversatt forside i Oversettelser, og setter nivå og kategori i Ruteplanlegging. Turfil, lærerutkast og bibliotekskopi kan lagre valgfritt forsidebilde. Opplasting beskjærer midten til 16:9, komprimerer til JPEG på maks 48 KiB og bruker samme bilde på bibliotekskortet. En oppdatering av bibliotekversjonen oppdaterer kortet. I Spaces bruker eksempelguidens forside eksisterende privat bildeflyt og egen mediereferanse. Språknavn og flagg leveres fra appen. Språk uten entydig valgt flagg har globus.

47 turtester inkludert publisering og kopiering i emulator bestod. Avgrenset TypeScript, ESLint og diffkontroll bestod. Chrome på skrivebordsbredde og 390 px åpnet en eldre femposterstur, beskar et stående foto, redigerte polsk oversettelse, vekslet mellom språk i rute og post, lagret, åpnet på nytt, viste guiden og hentet en annen lærers bibliotekskopi med samme bilde og kategori. En egen romprøve lastet opp bildet, knyttet det til lærerens eksempel, leste bildefilen som innmeldt elev og bekreftet avslag for lærer utenfor rommet. Syntetiske data. Fysisk mobil og produksjon er ikke prøvd med denne endringen.

Lokal tilbakeføring er `git revert fed6a13f`. Bevar nye turfiler og lagrede versjoner med forside før en eventuell tilbakeføring. Eldre appversjon kan utelate forsidefeltet ved ny lagring. Ingen datamigrering.

## Lærerens postvalg og felles manusutkast

Generatorsporet bygde app `06c621f8` i egen arbeidskopi fra verifisert GitHub-master `11f390cb` med den lokale ruteoversikten `8894be2e`. Endringen er lokal. Firestore-regler `20c45115` og Storage-regler `21498da8` gjelder som før.

Læreren navngir postene og kan skrive fakta ved hver post. Én handling ber om originalmanus og én elevoppgave per post. Ved et avbrudd kan læreren fortsette fra siste ferdige gruppe. Læreren gjennomgår, redigerer og velger manus og oppgaver før de legges inn. Erstatning av et eksisterende manus krever et aktivt valg. Lyd lages i et eget steg.

De valgfrie faktanotatene følger post-ID i lærerens private plan i utkast og Mitt innhold. Ved generering sendes rammene for turen og de valgte postenes navn og fakta til teksttjenesten. Elever og bibliotekskopier får det ferdige guideinnholdet. Endringen krever ingen datamigrering.

I lokal Chrome med syntetisk lærer og ekte KI ble fem navngitte poster behandlet. Prøven avbrøt én forespørsel etter fire poster. Fortsettelse bevarte den redigerte teksten og hentet det siste forslaget. En oppgave ble valgt bort. Postene ble lagret og åpnet fra Mitt innhold med faktanotater, valgt manus og oppgave. Det var ingen lydforespørsler under utkast eller lagring. Et eget klikk på «Generer lyd» ga lyd fra det gjennomgåtte manuset. Alle 50 turtester bestod, inkludert avvisning av ukjente post-ID-er og separat bibliotekstest i Firebase-emulatorer. Avgrenset TypeScript, ESLint og diffkontroll bestod. Faglig kvalitet på lærerens egen tur gjenstår å vurdere.

Lokal tilbakeføring er `git revert 06c621f8`. Eldre appversjon kan utelate faktanotatene ved neste lagring. Bevar derfor den private turversjonen med notatene ved tilbakeføring.

## Produksjonssetting av lærerens ruteplanlegging

Generatorsporet publiserte produksjonsbygg `dpl_2WN5Ww6n1Bhx13a9QQo8dNizc9dr` på `321school.com` etter produkteiers bestilling. Ren arbeidskopi fra bekreftet GitHub-master `11f390cb` og kilde `4abbdadf`, med manusflyt `06c621f8` og ruteoversikt `fed6a13f`. Firebase-regelversjoner er Firestore `20c45115` og Storage `21498da8`.

50 turtester bestod i den isolerte lærer- og elevprøven. Produksjonsbygget ble ferdigstilt av Vercel. Åtte HTTP-kontroller og tre kontroller av leverte nettleserressurser bestod både før tilkobling til domenet og på 321school.com. Kontrollene omfattet Turbygger på tre språk, Mitt innhold, biblioteket, markører for faktanotater og gjennomgang, samt krav om innlogging for manus, privat turlagring og språk/lyd. Domenet ble kontrollert mot bygg-ID. Innlogget generering av fem manus og oppgaver med egne fakta, lagring og lyd ble prøvd lokalt med ekte KI og syntetiske data. Lærerens egen Ålesund-tur er klar for manuell utprøving i produksjon.

Lærerens private plan får faktanotater. Guideinnhold som læreren velger føres videre til elever etter vanlig deling. Ingen migrering eller endring av Firebase-regler. Ved tilbakeføring, bekreft at domenet fremdeles peker på bygget over og tilordne kun `321school.com` til forrige bygg `dpl_H6LaKGbNUKbK2pPvD1QH9EGZT25c`. Bevar private turversjoner med nye faktanotater og forside før ny lagring med eldre appversjon.

## Manusimport i Turbygger

Generatorsporet bygde manusimport i egen arbeidskopi fra verifisert GitHub-master `11f390cb` og publiseringsrevisjon `930bd25e`. App `f75fc9c7` med mobiltilpasning `739017c2`. Lokal forhåndsvisning bruker syntetisk lærer. Firestore-regler `20c45115` og Storage-regler `21498da8`.

Læreren kan lage en tur fra startsiden eller hente valgte poster til slutt i en eksisterende tur fra Ruteoversikt → Poster. Nettleseren leser DOCX, PDF med tekstlag og innlimt tekst. Dokumentets overskrifter og nummererte poster brukes til å foreslå en inndeling. Læreren kan rette navn og manus, dele ved markøren, slå sammen naboposter, velge bort poster og avbryte før endring. Ved ny tur redigeres tittel og innledning i samme gjennomgang. Ved supplering beholdes turens tittel, innledning og eksisterende poster. Nye poster har egne ID-er og venter på kartplassering. Den opprinnelige dokumentfilen behandles lokalt. Lagring og deling bruker de eksisterende guidefeltene.

53 turtester bestod, inkludert innholdsbevaring, adgangsgrenser ved bibliotekskopiering, postgrenser og tekstlengder. Chrome-prøven importerte et DOCX-manus med fem poster, redigerte manus, la til én av to poster fra en tosiders PDF og hentet en post fra innlimt tekst. Gjenåpning fra Mitt innhold viste sju poster i riktig rekkefølge med opprinnelig innledning. Deling ved markør, sammenslåing, avbrutt gjennomgang og 390 px bredde ble prøvd. Skannet PDF, eldre Word-format, uleselig dokument, 21 valgte poster og manus over feltgrensen ble prøvd med forståelig tilbakemelding. Mobiltesten brukte en nettleser med mobilbredde. Fullt Next.js-produksjonsbygg med testkonfigurasjon, TypeScript, målrettet ESLint og diffkontroll bestod. PDF-leserens arbeidsfil fulgte med i bygget.

Lokal tilbakeføring er å reversere `739017c2` og deretter `f75fc9c7`. Ferdig importerte guider bruker det ordinære turformatet. Ingen migrering eller publisering.

## Publisering av manusimport på 321school.com

Generatorsporet publiserte produksjonsbygg `dpl_9BjCQQmwLMFAiBwCBxqTX6rkKbhm` på `321school.com` etter produkteiers bestilling. Egen ren arbeidskopi fra verifisert GitHub-master `11f390cb`, med kilde `85f07a9d`, app `f75fc9c7` og mobiltilpasning `739017c2`. Firestore-regler `20c45115` og Storage-regler `21498da8`.

53 turtester bestod. I lokal Chrome med syntetisk lærer ble en tur med fem poster lagret, åpnet igjen og supplert med én valgt post blant fem fra en DOCX-fil. Etter ny lagring og åpning med samme tur-ID var hele den opprinnelige guiden med medier, plasseringer og oversettelser bevart. Den nye posten var lagt til sist uten kartplassering. Dokumentet leses på lærerens enhet. Læreren velger det som skal inn i turen. Lagring og videre deling bruker eksisterende guideformat.

På Vercel-kandidaten og på domenet bestod ni HTTP-kontroller samt kontroller av Turbygger, Mitt innhold, biblioteket og de separat lastede Word- og PDF-ressursene. Domenet leverte bekreftet bygg-ID. Første opptelling av error/fatal viste ingen treff. Innlogget Word-import i lærerens egen produksjonstur gjenstår for produkteier.

Ved tilbakeføring, kontroller først at skoleadressen peker på dette bygget. Tilordne deretter bare `321school.com` til forrige bygg `dpl_2WN5Ww6n1Bhx13a9QQo8dNizc9dr`. Lagrede poster kan brukes videre.

## Tydelige postvalg og lengre innledning i Turbygger

Generatorsporet tok utgangspunkt i verifisert GitHub-master `11f390cb` og publisert manusimport dokumentert i `aa295221`. App `8bbd548c`, Vercel `dpl_4GidHQcHYXmGBHdRbt9GLxtjZQTr`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret.

Læreren skal se hvilke poster som følger med, velge alle eller fjerne alle valg uten å miste redigert tekst. Ved import til en ny tur eller en eksisterende tur vises antall, ord og tegn, samt felt og overskytende tegn ved avvisning. Innledningen kan inneholde opptil 4000 tegn. Den samme grensen brukes ved lesing, lagring og oversettelse. Lang innledning kan fordeles over flere sider i bok og elevhefte. Ingen endring i filtilgang eller deling. Lærere og elever kan lese lengre innledninger i guider de har tilgang til. Dokumentet behandles fortsatt på enheten.

Alle 54 turtester bestod, sammen med målrettede TypeScript- og ESLint-kontroller. Lokal Chrome med syntetisk lærer og emulatorer dekket Word, PDF, innliming, avvisninger, valg av fem blant ti, alle og ingen, feltfokus etter bortvalg og mobilbredde på 390 piksler. Ti poster med 1499 tegn i innledningen ble lagret i Mitt innhold og åpnet igjen. 4000 tegn ble bevart i turfil og begge utskriftsvisninger. 4003 ga riktig melding. En første medietest fikk HTTP 503 i emulatoren. Ny prøve alene og samlet bestod, med uendrede bilder, lyd, plasseringer og oversettelser etter innhenting av en post i en lagret tur.

På produksjonsbygget før og etter tilordning av bare `321school.com` bestod ni HTTP-kontroller, bygg-ID, importvalg, Mitt innhold, bibliotek og Word- og PDF-ressurser. Første opptelling av error/fatal viste ingen treff. Gjenstående brukertest er det opprinnelige Molde-manuset. Kopier ulagret tekst i gamle faner før ny innlasting.

Ved tilbakeføring, kontroller aktiv versjon først. Forrige bygg `dpl_9BjCQQmwLMFAiBwCBxqTX6rkKbhm` kan avvise turer med innledning over 1000 tegn. Lag derfor et korrigerende bygg der ønskede grensesnittendringer reverseres, men grensen på 4000 tegn i `HEADING_FIELDS.description` beholdes. Kontroller åpning og lagring av en lang tur før ny tilordning av skoleadressen.

## Ord og tegn i Turbygger

Generatorsporet bygde app `62345e31` i egen arbeidskopi fra verifisert GitHub-master `11f390cb` med siste Turbygger-grunnlag `cf050866`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Produkteier har bekreftet import av alle ti postene i Molde-turen med den publiserte importrettingen.

Tellingen i import, originaltekst, oversettelser, gjennomgang og redigerbare KI-forslag skal følge det aktuelle feltet. Lærer og elev deler originalfeltene. Ordene telles etter mellomrom og linjeskift, mens antall tegn følger feltets lengdegrense. Feltet beholder navnet sitt for skjermlesere. Tellingen skjer på enheten og lagres ikke. Ingen endring av turformat, tilgang eller deling.

54 turtester, målrettet TypeScript og ESLint bestod. Lokal Chrome med syntetiske data dekket språk- og postbytte, tom tekst, flere mellomrom, linjeskift, grensen på 4000 tegn, oversettelsesgjennomgang på 390 pikslers bredde og visning på norsk, engelsk og portugisisk. Enkeltforslag og fem samtidige manusforslag ble prøvd med simulerte KI-svar. Også Word, PDF, innliming, avvisninger og lagring og gjenåpning av ti poster bestod.

Lokal levering. Tilbakeføring er å reversere `62345e31`. Eksisterende turer kan åpnes uten migrering.

## Publisering av ord- og tegntelling i Turbygger

Etter godkjenning fra produkteier publiserte generatorsporet app `62345e31` fra ren arbeidskopi `4bd1e669` på verifisert GitHub-master `11f390cb`. Bygg `dpl_13yut8QRuQJp8yptPgrGc5FLhAk9` ble tilordnet bare `321school.com`. Uendrede Firebase-regler for Firestore `20c45115` og Storage `21498da8`. Tellingen for lærer og elev er lokal og endrer ingen lagrede data.

I tillegg til de lokale kontrollene over bestod en prøve på mobilbredde med ti syntetiske poster lagret og åpnet fra Mitt innhold. Innledningen viste 240 ord og 1499 tegn. Endret manus på post 10 beholdt riktig antall etter bytte til post 1 og tilbake. På Vercel før og etter tilordning bestod ni HTTP-kontroller inkludert avvisninger uten innlogging. Bekreftet bygg-ID, begge nye tellermarkører i Turbygger og tilhørende stiler, Mitt innhold, biblioteket og ressursene for Word og PDF. Produkteier kan nå prøve sin egen lagrede Molde-tur.

Ved tilbakeføring, kontroller at domenet fremdeles peker på dette bygget. Tilordne kun `321school.com` til forrige bygg `dpl_4GidHQcHYXmGBHdRbt9GLxtjZQTr` og kontroller bygg-ID og åpning av lagret tur. Ingen migrering kreves.

## Opplesingstid per manus og tur

Generatorsporet bygde `dea5f134` fra verifisert GitHub-master `11f390cb` med siste Turbygger-grunnlag `38a3832b`. Uendrede Firestore-regler `20c45115` og Storage-regler `21498da8`. Lærerens oversikt og manusfeltene som deles med elevbyggeren beregner tall lokalt uten kall til lydtjenester. Ingen nye lagrede opplysninger eller endringer i tilgang.

Et manus med 115 ord skal få ett minutts anslått opplesing, i tråd med tempoet i leseverktøyet. Oversikten summerer ordene i postmanusene på valgt språk før avrunding, viser hvor mange poster som har manus og viser også antallet ord med innledning. Den teller ingen ord fra et annet språk ved manglende oversettelse. Innledning, titler, oppgaver og gangtid inngår ikke i opplesingstiden. Estimatet følger eksisterende ordtelling med mellomrom og måler ikke opptak. Det er mer usikkert for språk uten mellomrom mellom ordene.

57 turtester, målrettet TypeScript og ESLint bestod. I lokal Chrome med syntetisk lærer og emulatorer ble ti poster importert, lagret, gjenåpnet og supplert med to poster. 30 manusord ga 16 sekunder samlet. Oversikten viste 270 ord inkludert innledning. Etter redigering og innhenting av to poster stemte 37 manusord, 277 ord totalt og 19 sekunder. Også delvis oversettelse, tomt manus, bytte av språk og post, simulerte KI-utkast, tre visningsspråk og mobilbredde på 390 piksler ble kontrollert.

Lokal levering. Tilbakeføring er å reversere `dea5f134`. Ingen migrering kreves.

## Publisering av opplesingstid og ruteoversikt

Etter godkjenning fra produkteier publiserte generatorsporet versjon `dea5f134` i ren arbeidskopi `9d08c15f` basert på verifisert GitHub-master `11f390cb`. Vercel-bygg `dpl_EEqnfAW2NRRo7MCmi3RKXKkkmFUa` ble tilordnet bare `321school.com`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Lærere ser oversikten per språk, og de delte manusfeltene viser estimater for lærere og elever. Ingen lagrede turer, lydfiler eller rettigheter ble endret ved publisering.

Før publisering ble det gjentatt en lokal nettleserprøve med syntetisk lærer, lagring og gjenåpning av ti poster, redigering og innhenting av to nye poster. Tid og ordmengde stemte også etter språkbytte og ved ufullstendige oversettelser. På produksjonsbygget før og etter tilordning av domenet bestod ni HTTP-kontroller med bygg-ID og avvisninger uten innlogging, samt kontroller av opplesingstid og ruteoversikt i JavaScript og CSS, Mitt innhold, biblioteket og ressursene for Word og PDF. Produkteier kan prøve med sin egen Molde-tur.

Før tilbakeføring, kontroller at domenet fortsatt peker på dette bygget. Tilordne bare `321school.com` til forrige bygg `dpl_13yut8QRuQJp8yptPgrGc5FLhAk9` og kontroller bygg-ID og åpning av en lagret tur. Ingen migrering kreves.

## Endre rekkefølge i Turbygger

Læreren kan dra en post til en ny plass i venstrestolpen. Slipp mellom to poster skal flytte hele posten med samme ID og bevare rekkefølgen på de øvrige. Åpen post og fane skal beholdes. Nummer, eventuell kartlinje, avspilling og utskrift følger postlisten. Slipp utenfor listen og Escape avbryter flyttingen. Behold flytteknappene under Poster og tilby Alt + pil opp eller ned i venstrestolpen.

## Målt lydlengde i postene og ruteoversikten

Etter godkjenning fra produkteier publiserte generatorsporet app `1c638349` fra en ren arbeidskopi med verifisert GitHub-master `11f390cb` og forrige grunnlag `5cc45cd9`. Vercel-bygg `dpl_K4oUkv13uhkH5orQkmgLvyLWVLz9` ble tilordnet bare `321school.com`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret.

I lærerbyggeren og de delte manusfeltene for elever har målt varighet forrang per post og språk, også ved tomt manus. For resten brukes 115 ord per minutt. Summen avrundes etter at målt og beregnet tid er lagt sammen. Ved uleselig lyd uten manus vises ukjent varighet. Innebygd lyd måles på enheten. For opptak som mangler varighet i filhodet, prøver nettleseren å måle dekodede lyddata. Private Spaces-filer lastes ikke ned for målingen. Spilleren kan rapportere varigheten etter at brukeren åpner filen. Ingen varighetsdata lagres, og selve turformatet er uendret.

60 turtester, målrettet TypeScript og ESLint bestod. Lokal Chrome med syntetisk lærer og emulatorer dekket lyd uten tekst, gjentatte lydspor, språkbytte, sletting og erstatning, endring av KI-manus, blandet total, ukjent lydlengde og mobilbredde. En lokal MP3 erstattet svaret fra tale-API-et. En prøve med WebM fra MediaRecorder avdekket avvik ved søk til siste tidsstempel. Ny prøve med dekodet lyd bestod. Ti WAV-filer ga 55 sekunder. Etter fjerning av siste lyd ble det 105 sekunder med manusanslag. En kortere fil ga 53 sekunder også etter lagring og gjenåpning, og den engelske tiden var fortsatt fem sekunder.

På Vercel-kandidaten og domenet bestod ni HTTP-kontroller inkludert avvisninger uten innlogging, bygg-ID, JavaScript og CSS for lydtid og oversikt, Mitt innhold, bibliotek og Word- og PDF-ressurser. Gjenstående brukertest er egen innlogget tur på telefon. Ved tilbakeføring kontrolleres aktiv versjon først. Flytt bare `321school.com` tilbake til `dpl_EEqnfAW2NRRo7MCmi3RKXKkkmFUa` og kontroller bygg-ID og åpning av en lagret tur. Ingen migrering kreves.

## Dra og slipp av poster i venstrestolpen

Generatorsporet publiserte app `a283a6f9` etter godkjenning fra produkteier. Grunnlaget var verifisert GitHub-master `11f390cb` med tidligere leveranser til og med `bb2a1fa2`. Bare `321school.com` ble tilordnet Vercel-bygg `dpl_FsHBMLKX6DprFm39AKeRYf1b91rw`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret.

Læreren kan flytte poster med mus, berøringshåndtak eller Alt + pil opp eller ned. På smale skjermer brukes pilene under Poster. Endringen lagres i turens eksisterende postliste. Samme post-ID beholder innhold, medier og koordinater. Kartlinjen følger fortsatt lærerens av/på-valg. KI-forslag under gjennomgang bygger på opprinnelig rekkefølge og utløser et varsel før flytting. Elevtilgang, turformat og innleveringer er uendret.

62 turtester, målrettet TypeScript og ESLint bestod. Lokal Chrome med syntetiske turer og emulatorer bekreftet flytting, avbrudd, tastatur, simulert berøring, rulling, lagring og gjenåpning, lyd, språk, mobilmeny, bokformat og forhåndsvisning. Begge MapLibre-kartene ble prøvd med tomt bakgrunnslag og fem og ti poster. Etter tolv flyttinger stemte nåler, aktiv post og linjesegmenter, også ved manglende koordinater og avslått linje. Med simulerte KI-svar beholdt avbrutt flytting redigerte forslag. Godkjent flytting fjernet forslagene.

Ni HTTP-kontroller bestod både før og etter domenebyttet, inkludert bygg-ID og avvisning uten innlogging. JavaScript, CSS, Mitt innhold, bibliotek, Word- og PDF-ressurser ble kontrollert. Produkteier kan prøve med sin innloggede Molde-tur. Ved tilbakeføring kontrolleres aktiv versjon først. Tilordne bare `321school.com` til `dpl_K4oUkv13uhkH5orQkmgLvyLWVLz9` og kontroller åpning av lagret tur. Ingen migrering kreves. Allerede lagret rekkefølge beholdes.

## Valgfri gangrute i Turbygger

Produkteier godkjente en avgrenset beta med lærerutløst beregning via Valhallas offentlige testtjeneste. Generatorsporet bygde app `daaa1579` fra verifisert GitHub-master `11f390cb` og forrige leveranse `ef99213e`. Vercel `dpl_7ks6bvfGUFTi9UeE45QtT2VM7tsW` ble tilordnet bare `321school.com`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret.

Under Ruteoversikt → Kart kan læreren velge luftlinje eller gangrute når linjen vises. Tidligere turer beholder valgt visning. Bare «Beregn gangrute» sender de plasserte postenes koordinater i valgt rekkefølge til tjenesten via serveren. Ingen navn, manus, elevposisjoner eller brukeridentifikatorer sendes med. Bruk offentlige steder. Det kreves en innlogget lærer med bekreftet konto. Betaen bruker 2–20 plasserte poster, maksimalt 50 km, høyst 80 m mellom nål og beregnet endepunkt og en felles pause på fem sekunder mellom forespørsler. Felles sperre i `exploreServiceLimits/walking` lagrer siste tidspunkt. Kontroll av kryssinger og fremkommelighet må gjøres av lærer.

Turfil, Mitt innhold og Spaces lagrer etappene som valgfri `walkingRoute` i eksisterende turformat. Visning, mobil turmodus og gjenåpning gjør ingen beregning. Endret rekkefølge eller plassering fjerner gamle etapper og krever ny beregning. Kopi til eget kart fjerner også ganglinjen. En feil skal aldri vise luftlinje som beregnet gangvei.

71 turtester, målrettet TypeScript og ESLint bestod. Emulatorene dekket roller, avvisninger, begrensning og bibliotekskopier. Lokal Chrome med testlærer og ti syntetiske nåler i Molde ga ni reelle etapper på 3,7 km i ett kall. Alle linjene stemte etter lagring, gjenåpning, postkart, forhåndsvisning og mobil turmodus. Vanlig OpenFreeMap-kart ble også kontrollert. Simulerte feil, endret rekkefølge og manglende etapper ble prøvd separat. Ti HTTP-kontroller på kandidat og domene dekket bygg-ID, ressurser og avvisninger uten innlogging. Innlogget prøve på produksjon og befaring gjenstår.

Ruteberegning er slått på bare for denne utrullingen med `--env EXPLORE_WALKING_ROUTER=valhalla-demo`. Ved ny leveranse må valget tas med dersom betaen skal fortsette. Før videre utrulling avklares kapasitet, behandling av koordinater og kontakt med driftsmiljøet som beskrevet i [Valhallas veiledning](https://valhalla.github.io/valhalla/start/introduction/). Ved tilbakeføring kontrolleres aktiv versjon før bare `321school.com` tilordnes `dpl_FsHBMLKX6DprFm39AKeRYf1b91rw`. Ingen migrering. Eldre bygg viser luftlinje og kan miste ganglinjen hvis en tur lagres om igjen.

## Gangtid og samlet varighet i ruteoversikten · lokal prøve

Generatorsporet testet app `fec7d6fa` på grunnlag av `e483a606` (gangrutebeta `daaa1579`, verifisert GitHub-master `11f390cb`). Firebase-regler uendret, Firestore `20c45115` og Storage `21498da8`. Produkteier valgte lokal forhåndsvisning. Ingen publisering.

Læreren ser ganglengde fra lagrede etapper, gangtid ved 4 km/t og samlet tid med opplesing på valgt språk. Målt lyd har forrang. Øvrige manus anslås med 115 ord per minutt. Summen avrundes etter addisjon. Oppgaver og pauser kommer i tillegg. Ingen nye datafelt, rutekall eller endringer for elever, Spaces eller tilganger.

74 turtester, målrettet TypeScript og ESLint bestod. Lokal Chrome med emulatorer, syntetisk lærer og ti testposter ga 3,7 km, ca. 56 min gange og 5 min 15 sek norsk opplesing, til sammen ca. 1 t 1 min. Delvis engelsk oversettelse ga 58 min. Kontrollerte språkbytte, måling, ukjent lyd, tur uten lyd, luftlinje, endret rekkefølge, lagring, gjenåpning og bredder fra 320 til 1280 px.

Produkteier kan vurdere gangtempoet i prøven. Lokal tilbakeføring til `e483a606` krever ingen migrering. Behold `--env EXPLORE_WALKING_ROUTER=valhalla-demo` ved en eventuell senere publisering hvis betaen videreføres.

## Sjekk turen, kartkontroll og tidsbruk · lokal prøve

Generatorsporet videreførte `4af9d7f9` i en egen arbeidskopi fra verifisert GitHub-master `11f390cb`. App `ab1a42dc` er kun prøvd lokalt etter produkteiers valg. Firebase-reglene er uendret, Firestore `20c45115` og Storage `21498da8`.

Læreren åpner «Sjekk turen» i Om ruten. Merknader skal føre til rett post, fane og språk. Kontrollen bruker eksisterende innhold, gjennomgangsstatus, soner og eventuelle lagrede gangetapper. Overlapp, gangvei utenfor sonen, uferdige oppgaver og manglende oversettelser kan undersøkes hver for seg. Bilder og lyd er valgfrie. Ingen ny sperre for lagring eller deling. Kartkontrollen utløser ingen rutekall og bruker ingen elevposisjoner.

Opplesing følger avspillerens valg av originalpost ved manglende oversettelse. Ordtelling gjelder fortsatt valgt språk. Læreren kan angi gangtempo, oppgaveminutter og pauser for hele turen. Standard er 4 km/t og ingen tillegg. Valgene lagres i lærerens private plan i Mitt innhold og lokale utkast. De inngår verken i elevvisningen, bibliotekskopien, turfilen eller KI-forespørsler. Ved redigering direkte i et Spaces-oppdrag er tidsvalgene midlertidige.

92 turtester med lokale emulatorer, målrettet TypeScript og ESLint bestod. Chrome med syntetiske data dekket snarveier, endret rekkefølge, ufullstendige oversettelser, manglende lydlengde, ugyldig tidsvalg, tilbakestilling, lagring og gjenåpning samt bredder 320–1280 px. Prøven med 10 poster på 3,7 km, 20 min oppgaver og 10 min pause viste ca. 1 t 31 min på norsk og 1 t 33 min på engelsk. De tre tilsiktede merknadene var én uferdig oppgave, en sone utenfor gangveien og et overlappende sonepar.

Feltprøve og «Prøvegå turen» gjenstår. Kartkontrollen vurderer geometri, ikke faktisk GPS-nøyaktighet eller fremkommelighet. Tilbakeføring til `4af9d7f9` krever ingen migrering. Lagring i eldre versjon kan fjerne tidsvalgene.

## Prøvegå turen · lokal prøve

Generatorsporet videreførte `49cbacb4` i egen arbeidskopi fra verifisert GitHub-master `11f390cb`. App `159dcbba` er lokal etter produkteiers valg. Ingen publisering. Firebase-regler er uendret, Firestore `20c45115` og Storage `21498da8`.

I lærerens forhåndsvisning kan «Prøvegå turen» simulere bevegelse langs lagrede gangetapper. Luftlinje merkes tydelig når det ikke er valgt gangrute. Minst to ulike steder og plassering på samtlige poster kreves. Ved utdatert gangrute bes læreren beregne på nytt. Gangtempo fra lærerens plan kan spilles av i 1×, 5×, 10×, 25× eller 50× hastighet. Lyd spilles i vanlig tempo. Pause, fortsett, hopp, omstart og avslutning skal fungere med eksisterende turpanel og soner. Simuleringen er lokal, uten GPS, nye rutekall eller lagring av bevegelse og svar. Vanlige kartfliser og eksisterende mediekilder lastes som i turmodus. Ingen endring i elevflyt, tilganger eller lagret turformat.

98 turtester med lokale emulatorer, målrettet TypeScript og ESLint bestod. Lokal Chrome med syntetisk lærer og ti testposter langs 3,7 km i Molde åpnet alle ti i rekkefølge og startet alle ti lydsignaler i 50× fart, uten kall til GPS eller rutetjenesten. Egen prøve med OpenFreeMap bekreftet bakgrunnskart og markør. Kontrollerte også smal polygonsone, sone utenfor gangveien, språkbytte, post uten lyd, oppgaver, pause og gjenopptak av lyd, hopp i begge retninger, omstart, avslutning, avviste ruter og bredder fra 320 til 1280 px. Ordinær turmodus ble kontrollert med simulert posisjonstilgang.

Prøven bruker ideell posisjonsnøyaktighet og erstatter ikke feltprøve. Ved høy fart kan neste post avbryte et langt lydspor som i turmodus. Lokal tilbakeføring til `49cbacb4` krever ingen migrering.

## Veipunkter og små ankomstsoner · lokal prøve

Generatorsporet videreførte `2becac0f` i en egen arbeidskopi fra verifisert GitHub-master `11f390cb`. App `208e100d` er kun lokal. Firebase-reglene er uendret, Firestore `20c45115` og Storage `21498da8`.

I Ruteoversikt → Kart kan læreren plassere inntil 40 gule veipunkter for veikryssing, undergang, overgang, busstopp eller annen informasjon. Valgfri beskjed på opptil 180 tegn vises som skrevet på alle språk. Plassering, type, radius og tekst følger turen i Mitt innhold, turfil, Spaces og bibliotek. Ved «Plasser postene selv» fjernes også veipunktene. De inngår ikke i postnummerering, tidsberegning, KI eller forespørselen om gangrute. «Sjekk turen» viser veipunkter som ligger utenfor beregnede gangetapper.

Lærere og elever kan åpne beskjedene fra kartet. Turmodus og prøvegang viser dem ved ankomst uten å bytte fagpost eller avbryte lyd. Ingen ny lagring av brukerposisjon. Sirklene kan justeres fra 5 til 200 m med 30 m som standard. Små soner kan utebli ved svak GPS-nøyaktighet. Beskjeder er ment som orientering og gir ingen bekreftelse på at en kryssing er trygg.

103 turtester med lokale emulatorer, målrettet TypeScript og ESLint bestod. Lokal Chrome med syntetiske data dekket plassering, flytting, sletting, tastatur, radius, kartkontroll med snarvei, gjenåpning, manuell visning, simulert GPS med avvisning og ny ankomst samt bredder 320–1280 px. Prøvegangen i Molde viste fem typer veipunkter, ti poster og ti lydstarter ved 50× uten GPS eller rutekall. OpenFreeMap ble også kontrollert. Reell GPS med liten radius og plassering i forhold til faktiske kryssinger krever feltprøve.

Ved lokal tilbakeføring til `2becac0f` må nye turer bevares i originalversjon. Eldre bygg kan miste veipunktene ved ny lagring og avviser fagposter med radius under 15 m. Det er ingen datamigrering eller regelendring.

## Samlet publisering av tidsbruk, kartkontroll, prøvegang og veipunkter

Etter produkteiers godkjenning publiserte generatorsporet revisjon `1a67ef1f` (siste appendring `208e100d`) fra en ren arbeidskopi på verifisert GitHub-master `11f390cb` med tidligere leveranser. Forskjellen fra forrige produksjonsrevisjon `daaa1579` gjelder bare Turbygger og tilhørende prosjektdokumentasjon. Kun `321school.com` ble flyttet til Vercel-bygg `dpl_BLV1LfxhnHMoeEM2KQdHZ2cW9svC`. Eksisterende gangrutebeta ble videreført med `EXPLORE_WALKING_ROUTER=valhalla-demo` for dette bygget. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret.

Lærere kan sjekke ruten, tilpasse tidsanslag og simulere turen uten GPS. Tidstilpasningene følger lærerens private plan. Veipunkter med beskjeder og ankomstsoner ned til 5 m følger guiden til lærer og elev i Spaces. Ingen nye tilganger eller lagring av elevposisjoner. Bruk nyåpnede faner ved redigering.

Alle 103 turtester med lokale emulatorer, målrettet TypeScript og ESLint bestod. Vercel fullførte produksjonsbygget. Ti HTTP-kontroller på både kandidat og domene bekreftet bygg-ID, aktuelle sider og avvisning uten innlogging. Leveransen av JavaScript og stiler for de nye funksjonene ble kontrollert på begge. Kartmodulen med veipunkter og begge radiushåndtakene ble også kontrollert på domenet. Innlogget feltprøve på produksjon, særlig med små soner, gjenstår.

Ved behov for tilbakeføring må aktivt bygg kontrolleres før kun `321school.com` tilordnes `dpl_7ks6bvfGUFTi9UeE45QtT2VM7tsW`. Eldre bygg kan miste tidsvalg og veipunkter ved ny lagring og avviser poster med radius under 15 m. Bevar nye turer og prioriter en kompatibel rettelse dersom slike turer finnes.

## Turmodus med kartfølging, besøkte poster og lyd · lokal prøve

Generatorsporet tok verifisert GitHub-master `11f390cb` frem til den publiserte Turbygger-koden med leveringsnotat `7c0617f2` i egen arbeidskopi. App `41efb2b2` er lokal. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret.

Lærere og elever kan starte turen med eller uten automatisk lyd når valgt språk har lyd på en kartpost. Kartet følger posisjonen frem til brukeren utforsker kartet selv. «Følg meg» gjenopptar følgingen. «Vis alle poster» viser hele ruten. Ved bekreftet ankomst får posten en hake. Aktiv post er lilla, besøkte poster er grå og øvrige poster grønne. Et manuelt oppslag registrerer ingen ankomst. Telleren utelater veipunkter og poster uten plassering. Dårlig GPS-nøyaktighet forklares ved posten. Lyd regnes som startet først ved faktisk avspilling. Gjenbesøk overtar ikke en åpen oppgave.

Post-ID-er for besøk og avspilling finnes bare i minnet frem til turmodus avsluttes. Prøvegang har egen økt. Ingen ny lagring eller deling av GPS-posisjoner, ingen endringer i elevsvar, tilgang, turformat eller databaseregler.

106 turtester med lokale emulatorer, målrettet TypeScript og ESLint bestod. Chrome med syntetisk posisjon og lyd bekreftet ti ankomster og ti lydstarter på en testtur i Molde med OpenFreeMap. Kontrollerte også fri rekkefølge uten rutestrek, manuelle oppslag, post uten lyd, svak og avvist GPS, gjenbesøk etter fullført avspilling, blokkert avspilling med nytt forsøk, kartbevegelser, lydvalg, veipunkter, språkbytte, prøvegang med hopp og omstart, samt skjermbredder 320–1280 px. Reell GPS og automatisk lyd på telefon i felt gjenstår. Tilbakeføring til `7c0617f2` krever ingen datamigrering.

## Opptrekkspanel og bilder i fullskjerm · lokal prøve

Generatorsporet videreførte lokal mobilversjon `75eb760d` i egen arbeidskopi fra verifisert GitHub-master `11f390cb`. App `6a3498d6` er lokal. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret.

Lærere og elever kan spille av og pause med lite panel, se bilder og lyd i halvåpent panel og trekke opp for manus og oppgaver. På liggende mobil står bildet ved siden av postnavn og lyd. Enkeltbilder og bildeserier beholder proporsjonene i guiden og i turmodus. Trykk åpner bildet i fullskjerm i nettleseren. Sveip, knapper og piltaster blar. Når bildet lukkes, vises samme bilde i panelet. Ny post lukker bildeviseren og begynner med første bilde. Samme lydspiller og lokale oppgavesvar beholdes under bildevisning. Eksisterende tilgangskontroll for bilder i Spaces er videreført. Ingen endring i lagring, filformat, dataflyt for posisjon eller turens forside.

106 turtester med lokale emulatorer, målrettet TypeScript, ESLint og Git-differansekontroll bestod. Chrome med testbilder, syntetisk lyd og posisjon dekket tre panelhøyder, dra, sveip fulgt av trykk, stående, liggende og kvadratiske bilder, rotering, tastatur, lukking, gjenopptak, svar, postbytte i fullskjerm og poster uten medier. Lokal prøvetur med OpenFreeMap ble kontrollert i vanlig guide, prøvegang og turmodus. Skjermbredder fra 320 til 1280 px. Reell mobilprøve og kontroll i et innlogget elevrom gjenstår. Tilbakeføring til `75eb760d` krever ingen migrering.

## Turmodus på mobil · begge runder publisert

Etter godkjenning fra produkteier publiserte generatorsporet revisjon `c08ff8a9` med kart og ankomstlyd `41efb2b2` og panel og visning av bilder `6a3498d6`. Ren arbeidskopi fra verifisert GitHub-master `11f390cb` med tidligere leveranser. Kun `321school.com` ble flyttet fra `1a67ef1f` til Vercel-bygg `dpl_3yBszYfj332MSuWuSpcNVapb2RxF`. Gangrutebetaen er videreført med `EXPLORE_WALKING_ROUTER=valhalla-demo`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret.

Lærere og elever får kartfølging, besøkte poster, lydvalg, opptrekkspanel og bilder i opprinnelige proporsjoner med fullskjerm i eksisterende guider. Besøk gjelder bare turøkten. Ingen endring i lagring av posisjon, elevsvar, medietilgang eller turformat.

106 lokale turtester bestod. Før og etter domenebyttet bestod 12 HTTP-kontroller med syntetiske adresser, inkludert fem avvisninger uten innlogging. Kontroll av leverte skript og stiler bekreftet blant annet mobilfunksjonene i Spaces og Turbygger. Begge Spaces-innganger, aktivt bygg og MapLibre-komponenten med besøksmerking ble også bekreftet på domenet. Ingen feil eller fatale hendelser var registrert for bygget i Vercel ved kontroll. Reell GPS og automatisk lyd på telefon i et innlogget Space gjenstår å prøve ute.

Ved behov for tilbakeføring kontrolleres aktivt bygg før kun `321school.com` tilordnes `dpl_BLV1LfxhnHMoeEM2KQdHZ2cW9svC`. Ingen datamigrering.

## Gå turen fra Spaces · lokal prøve

Generatorsporet, app `c048fa94` fra `bd581396` (publisert mobilkode `c08ff8a9`) i egen arbeidskopi fra verifisert GitHub-master `11f390cb`. Regelversjonene for Firestore `20c45115` og Storage `21498da8` er uendret. Ingen produksjonssetting.

- Læreren deler en ferdig guide direkte fra turkortet i Mitt innhold eller fra Turbygger. «Gå turen» er standard, med romvalg, tittel og valgfri beskjed. Delingen lager en selvstendig kopi i rommet, med de eksisterende private filene for lærerens guide. Endringer i Mitt innhold oppdaterer ikke rommet automatisk. Læreren kan redigere den delte kopien via turoppdraget.
- Eleven finner «Start tur» sammen med de vanlige oppgavene. Knappen åpner guiden med språkvalg, bilder, lyd, kart og oppgaver. «Til rommet» går tilbake til oppgavelista. Ingen elevkladd eller innlevering opprettes. Turen er bare tilgjengelig gjennom eksisterende romtilgang. Ingen ny posisjonslagring, åpne lenker eller QR.
- Feltet `mode` finnes kun på turoppdrag. `walk` krever en ferdig guide og avviser elevinnlevering og vurdering. `build` og eldre oppdrag uten feltet beholder elevbygger, vedlegg og eksisterende elevarbeid. For å prøve den direkte inngangen for en gammel eksempelguide deler læreren den som «Gå turen».
- 107 turtester og 23 private filtester bestod i lokale Firebase-emulatorer. Filtestene brukte en egen testkopi med lokale porter og tilpassede importstier. Testet blant annet rom- og skolegrenser, uinnlogget, stengt rom, ufullstendige guider, avviste elevendringer og kollisjon ved redigering. Målrettet TypeScript, ESLint og Git-kontroll bestod.
- Lokal Chrome-prøve med syntetisk lærer og elev og reelle komponenter i en isolert testside. Delte en femposterstur med beskjed, åpnet guiden direkte fra elevlista ved siden av en vanlig oppgave, så bilde, spilte av lyd, returnerte til rommet og åpnet et eldre byggeoppdrag. Kontrollerte også bredder 320–1180 px, avbryt og delingsvalg i byggeren. Innlogget test på produksjonsdomenet gjenstår.
- Lokal tilbakeføring til `bd581396` krever ingen migrering. Etter eventuell produksjonssetting vil en eldre app tolke turer med `walk` som byggeoppdrag. Behold derfor lesing og skrivevern for disse aktivitetene ved en eventuell tilbakeføring etter reell bruk.

## Gå turen fra Spaces · publisert på 321school.com

Etter produkteiers godkjenning publiserte generatorsporet `0f6364e5` (appkode `c048fa94`) fra egen arbeidskopi med verifisert GitHub-master `11f390cb` og forrige mobilversjon `c08ff8a9`. Kun `321school.com` ble tilordnet produksjonsbygget `dpl_D8LPbPTj2shDtM9MngguHMAf3JzZ`. Gangrutebetaen ble videreført med `EXPLORE_WALKING_ROUTER=valhalla-demo`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret.

Læreren kan dele «Gå turen» fra Mitt innhold og Turbygger. Eleven åpner rommets kopi fra «Start tur» i oppgavelista. Varsle om oppdatering av en allerede åpen romside ved behov. Eldre oppdrag, elevutkast, innleveringer og private originaler ble ikke endret. Ingen migrering, offentlige lenker eller QR-koder. Ingen reelle turer ble delt under kontrollen.

107 turtester og 23 filtester bestod på versjonen før publisering. Gjentatt lokal nettleserprøve med testkontoer bekreftet blant annet elevkort, direkte åpning, beskjed, bilde, lyd og eldre byggeoppdrag. Før og etter domenebyttet bestod 18 HTTP-kontroller, inkludert ni avvisninger uten innlogging. Bekreftet ressursene for Mitt innhold, elevrom, direkte guide, Turbygger og bibliotek, og MapLibre-komponenten på domenet. Ingen registrerte feil eller fatale hendelser i første loggkontroll. Innlogget feltprøve med lærerens egen tur gjenstår.

Tidligere bygg er `dpl_3yBszYfj332MSuWuSpcNVapb2RxF`. Kontroller aktivt domene og bruk av nye turoppdrag før eventuell tilbakeføring. Ved reell bruk av `walk` må en kompatibel rettelse beholde visning og skrivevern. Den eldre appen tolker slike aktiviteter som byggeoppdrag.

## Deling og QR · lokal prøve

Generatorsporet har lagt til fanen «Deling og QR» i ruteoversikten i app `5540cce2`. Arbeidskopien bygger på verifisert GitHub-master `11f390cb` med Spaces-leveransen til og med `d13940f4`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen migrering eller produksjonssetting.

Læreren aktiverer deling for en lagret tur i Mitt innhold. Alle med lenken eller QR-koden kan åpne og videredele guiden uten innlogging. En tilfeldig nøkkel i lenkefragmentet viser til en aktiv deling i `outdoorTourShares`. Tjenesten leverer en egen lagret versjon av guiden med kartpunkter, bilder, lyd og oppgaver. Planleggingsnotater, redigeringsstatus og elevdata fra Spaces følger ikke med. Læreren må sjekke innholdet før deling.

Lagring holder endringene private. «Oppdater delt tur» bytter versjon ved neste åpning med samme lenke og QR-kode. «Stopp deling» eller sletting av originalen trekker tilbake lenken. En ny aktivering gir ny nøkkel. Allerede hentet innhold kan ikke trekkes tilbake. Kopier i Spaces og biblioteket påvirkes ikke.

108 turtester bestod lokalt med syntetiske data og Firebase-emulatorer. Testet blant annet eier, elev, annen lærer, annen skole, deaktivert profil, avvist direkte fil- og dokumenttilgang, flerdelt guide, versjonskonflikter, oppdatering og tilbakekalling. TypeScript for berørte moduler og ESLint bestod. I lokal Chrome ble koden fra PNG og utskrift lest med egen QR-leser. En separat nettleserøkt uten innlogging viste bilde og spilte lyd. Sjekket også privat lagring, uendret kode etter oppdatering, avvist gammel lenke og bredder fra 320 til 1350 piksler.

Prøve med fysisk telefon og produksjonsdomene gjenstår. Følg med på trafikk fra åpne lenker og eventuell opprydding etter feil ved sletting av frakoblede filer under `outdoor-tour-shares/`. Tilbakeføring til `d13940f4` fjerner visningen og endepunktene. Ved permanent stans må aktive delinger trekkes tilbake og tilhørende filer ryddes slik at gamle lenker ikke gjenåpnes ved en senere utrulling.

## Deling og QR · publisert på 321school.com

Etter produkteiers godkjenning publiserte generatorsporet `d5a80aec` (app `5540cce2`) fra ren arbeidskopi med verifisert GitHub-master `11f390cb` og siste Spaces-leveranse. Kun `321school.com` ble flyttet til Next.js-bygget `dpl_335wvWc54EDy62YFn5rxxmLoupMQ` etter prøve uten domenebytte. Gangrutebetaen er videreført med `EXPLORE_WALKING_ROUTER=valhalla-demo`. Uendrede Firestore-regler `20c45115` og Storage-regler `21498da8`. Ingen migrering.

Lærer aktiverer selv deling av en lagret guide til alle med lenken, også besøkende uten konto. Først «Oppdater delt tur» bytter hvilken versjon samme lenke åpner. Stans bryter eksisterende QR-koder. Ingen reelle turer ble delt eller endret under publiseringen.

108 lokale turtester bestod før utgivelsen. Alle 25 HTTP-kontroller bestod både før og etter domenebyttet, inkludert åpning av turvisningen på nb, en og pt og avvisning av anonyme administrasjonskall. Kontrollerte ressursene for QR, Mitt innhold, Turbygger, bibliotek, Spaces og kart. På 321school.com viste en ny Chrome-økt i mobilstørrelse feilmelding for en inaktiv prøvelenke uten å kreve innlogging. To lokalt simulerte guidesvar ble vist med samme adresse i produksjonsklienten. Ingen registrerte feil eller fatale hendelser i første loggkontroll. Skanning med fysisk telefon og oppdatering av egen tur i produksjon gjenstår.

Forrige bygg er `dpl_D8LPbPTj2shDtM9MngguHMAf3JzZ`. Sjekk aktivt domene og aktive delinger før eventuell tilbakeføring. Den gamle versjonen har ingen åpen turvisning og rydder ikke delinger ved sletting av turer. Ved permanent stans må delinger og tilhørende filer ryddes separat.

## QR-kode per post og på postark · lokal prøve

Generatorsporet har lagt inn app `10e09c98` i egen arbeidskopi fra verifisert GitHub-master `11f390cb`, ført frem til publisert QR-grunnlag `fc72ef3a`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen nye endepunkter, migrering eller produksjonssetting.

Læreren kan vise, kopiere, åpne og laste ned koder for enkeltposter i «Deling og QR» når det delte innholdet er oppdatert. «Postark med QR» åpner utskriftsvalgene. I vanlig utskrift er «Ta med QR-koder» av som standard. Appen aktiverer aldri deling fra utskriften og sjekker status på nytt før utskriftsdialogen åpnes. Ark som tilhører samme post, har samme kode.

Koden bruker eksisterende delingsnøkkel og fast post-ID i lenkefragmentet. Alle med koden kan åpne hele den delte guiden. Mobilvisningen henter den delte guiden ved åpning, viser den valgte posten og starter uten posisjonsforespørsel eller automatisk lyd. Slettet post gir beskjed. Å stoppe deling bryter både postlenkene og lenken til hele turen. Private lærerutkast og Spaces er uendret.

111 turtester, avgrenset TypeScript, ESLint og differansekontroll bestod. Lokal Chrome med syntetisk lærer og anonym leser bekreftet valgfri utskrift, avvisning ved manglende eller utdatert deling, kopiering, PNG, bilder, lyd, språkvalg og åpning av hele turen. Uavhengig leser dekodet riktig post fra alle seks PDF-sidene for fem poster, også ved delt oppgavesett. Testet flytting fra post 2 til 3, uendret lenke etter oppdatering, manglende post og stanset deling.

Fysisk skanning på telefon fra trykt ark gjenstår. Vurder databruk ved mange skanninger av medietunge turer. Tilbakeføring til `fc72ef3a` krever ingen dataendringer. Den eldre leseren støtter bare lenker til hele turen. Behold støtte for postlenker ved tilbakeføring etter at slike ark er tatt i bruk.

## QR-koder for poster · publisert på 321school.com

Etter produkteiers godkjenning publiserte generatorsporet revisjon `68cad0d1` (app `10e09c98`) fra ren arbeidskopi basert på verifisert GitHub-master `11f390cb` og forrige leveranse `fc72ef3a`. Kun `321school.com` ble flyttet til produksjonsbygget `dpl_2REp2osH14VQTvaxRAK1FfoK7jMB` etter kontroll på egen adresse. Gangrutebetaen beholder `EXPLORE_WALKING_ROUTER=valhalla-demo`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen migrering.

Læreren kan velge «Postark med QR» på den oppdaterte, delte turen eller «Ta med QR-koder» under Utskrift og Postark. Hver kode åpner én post i den delte guiden, og alle med koden kan også åpne hele turen uten innlogging. Eksisterende lenker til hele turen er uendret. Ingen reelle turer eller elevdata ble brukt i kontrollene.

111 lokale turtester bestod før utgivelsen. De 25 HTTP-kontrollene bestod før og etter domenebyttet. Kontrollert ressursene for postark, Turbygger, bibliotek, Mitt innhold, Spaces og MapLibre. I mobiltilpasset Chrome på produksjonsdomenet ble inaktiv lenke avvist av tjenesten. Med lokalt simulerte guidesvar åpnet den publiserte visningen de fem riktige postene fra seks PDF-mål. Bekreftet også bilde og lyd, samme adresse ved omnummerering, hel tur og beskjed ved fjernet post. Ingen registrerte feil eller fatale hendelser i første loggkontroll. Fysisk skanning fra papir med egen tur gjenstår.

Forrige bygg var `dpl_335wvWc54EDy62YFn5rxxmLoupMQ`. Sjekk domenet og bruk av postark før eventuell tilbakeføring. Forrige versjon kan fortsatt åpne hele turer, men gjenkjenner ikke postkodene. Behold støtte for utstedte postkoder ved rettelser.

## QR-kort · lokal prøve

Generatorsporet har lagt inn «QR-kort» som eget utskriftsvalg i app `5200c99c`. Egen arbeidskopi fra verifisert GitHub-master `11f390cb` med publisert versjon til og med `3ac5ea45`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen migrering eller produksjonssetting.

Læreren velger fire (standard) eller åtte kort på stående A4 med stiplede klippelinjer. Hver post får ett kort med riktig nummer, tittel på valgt språk og den samme QR-koden som på postarket. Manglende oversatt tittel gir originaltittelen. Utskriften sjekker aktiv og oppdatert deling, også rett før utskrift. Kortene gir alle med koden samme tilgang til hele turen som ved skanning fra postark.

113 turtester med syntetiske data, avgrenset TypeScript, ESLint og differansekontroll bestod. Chrome viste ti poster som tre A4-ark med fire per side og to ark med åtte per side. Alle 20 kodene fra de to PDF-ene ble lest uavhengig og samsvarte med postenes ID og rekkefølge. Sjekket restplasser, lange titler, språkvalg, smal skjerm, åpning av post 10 uten innlogging, bytte av utskriftsformat og sperre når deling er av eller stoppes i en annen fane.

Skanning fra fysisk papir på telefon gjenstår. Tilbakeføring til `3ac5ea45` fjerner utskriftsvalget. Koder på tidligere utskrevne kort er vanlige postlenker og virker fortsatt så lenge turen er delt.

## Postvalg og lærerark · lokal prøve

Generatorsporet bygget app `5f173054` på den lokale QR-kortversjonen `f38812eb` fra verifisert GitHub-master `11f390cb`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen produksjonssetting, migrering eller ny tilgang.

I Turbygger deler elevhefte, postark, QR-kort og lærerark samme postutvalg så lenge utskriftsdialogen er åpen. Opprinnelig rekkefølge, nummer, oppgavebokstaver og QR-mål beholdes. Tomt utvalg sperrer utskrift. Bokformat omfatter alltid hele turen. Lærerarket viser alle fullførte oppgaver på valgte poster, også når læreren har skjult en oppgave på postarket. Det skiller åpne oppgaver fra manglende fasit. Ved delutvalg vises opplesingstid når den er kjent. Samlet estimat med gange gjelder bare hele beregnede gangruter. Lærernotater finnes kun i dialogen og lærerutskriften. Elevutskrifter inneholder ikke fasit eller lærernotater. Adgangen til hint og svar i den digitale guiden er uendret.

117 turtester bestod med lokale emulatorer og syntetiske data. Avgrenset TypeScript, ESLint og differansekontroll bestod. I Chrome med syntetisk lærer ble post 7 og 3 valgt i motsatt rekkefølge. Utskriftene beholdt 3 før 7. Lærerarket fylte én A4-side for utvalget, to for alle ti. Kontrollerte åpen oppgave, riktig første alternativ, notater, språkbytte, tomt utvalg, elevhefte, delt postark, helt bokformat og skjermbredder fra 320 til 1300 piksler. Begge kortoppsettene ga to lesbare koder til de riktige postene ved avlesing av PDF. En mobiltilpasset gjestevisning åpnet post 7. Uten aktiv deling kunne læreren skrive ut fasiten, men QR-kort var sperret.

Fysisk utskrift og skanning på telefon gjenstår. Tilbakeføring til `f38812eb` fjerner postvalg og lærerark og beholder QR-kort. Ingen lagrede turer må endres.

## QR-kort, postvalg og lærerark · publisert på 321school.com

Etter produkteiers godkjenning publiserte generatorsporet `e26dcf89` (app `5f173054`, inkludert QR-kort `5200c99c`) fra ren utgivelseskopi basert på bekreftet GitHub-master `11f390cb`. Produksjonsbygg `dpl_5KT1R8RHb6fSoYE4Ag8BtbAmTZBS` ble testet på egen adresse før bare `321school.com` ble flyttet. Gangrutebetaen beholder `EXPLORE_WALKING_ROUTER=valhalla-demo`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen migrering eller endring av tilgang.

Læreren kan gå fra Mitt innhold til Utskrift, velge poster og bruke samme nummerering på QR-kort med fire eller åtte kort per A4, elevhefte, postark og lærerark. Bare lærerarket skriver ut hint, fasit og lærernotater. Postutvalg begrenser utskriften. En skannet kode gir fortsatt leseren tilgang til hele den delte turen.

Alle 117 lokale turtester bestod. Prøvd med syntetisk lærer, ti poster, PDF-utskrifter, utvalg 3 og 7, fasit og avlesing av begge kortoppsettene. Alle 26 HTTP-kontroller bestod både før og etter domenebyttet, inkludert avvisninger. Verifiserte Turbygger, utskriftsressurser, Mitt innhold, bibliotek, Spaces og kart. Mobiltilpasset Chrome på domenet fikk forventet avvisning av en inaktiv lenke. Med lokalt simulerte guidesvar åpnet den publiserte visningen riktig post fra begge PDF-oppsettene. Sjekket også endret rekkefølge, fjernet post, bilde, lyd og hel tur. Ingen feil eller fatale hendelser i første loggkontroll. Ingen reelle turer eller elevdata ble brukt. Fysisk utskrift og skanning på telefon gjenstår.

Ved behov kan `321school.com` etter kontroll av aktiv versjon flyttes tilbake til `dpl_2REp2osH14VQTvaxRAK1FfoK7jMB`. Forrige bygg støtter de samme postlenkene. Ingen lagrede data trenger å endres.

## QR-leser i delt guide · lokal prøve

Generatorsporet bygget app `9601cdb8` fra verifisert GitHub-master `11f390cb` og publiseringsnotatet `8c38506b`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen publisering, migrering eller nye tilganger i Spaces.

Den som åpner en delt tur eller enkeltpost, kan skanne videre inne i guiden. Det fungerer også uten kartnåler og GPS. Postkoder må høre til samme opphav, delingslenke og en kjent post. Det navigeres aldri til et skannet eksternt mål. Kameraet er valgfritt og starter etter trykk. Bilder leses lokalt med jsQR 1.4.0 uten mikrofon, opplasting eller lagring av bilder. Kameraet stoppes ved treff, avbrudd eller skjult side. Manuelt valg i postlisten under telleren fungerer uten kamera.

Direkte postlenker, valg i besøkslisten, QR og GPS-ankomst i den delte turen bruker samme sett med post-ID-er. Det er en lokal oversikt, ikke dokumentasjon av oppmøte. Det sendes ingen besøksliste til læreren. Valgt språk og besøk beholdes mellom poster i den åpne guiden. Ny innlasting starter på nytt og henter gjeldende delt versjon. Eksisterende QR-kort og postark er uendret. Skanning er foreløpig avgrenset til delte guider, siden private Spaces-kopier mangler koblingen til den offentlige delingslenken.

120 turtester med øvingsdata, avgrenset TypeScript, ESLint og differansekontroll bestod. Lokal mobiltilpasset Chrome med simulert videostrøm leste post 3 to ganger og så 1 og 2 uten GPS eller ny nedlasting av guiden. Sjekket annen tur, ugyldig kode, fjernet post, avvist kamera, manuell åpning, avbrutt tillatelse, skjult side, språk, smal skjerm og GPS sammen med QR i turmodus. Alle fire prøvepostene ble avlest fra PDF. Fysisk kamera, lysforhold og mobilnettlesere på telefon må prøves før endelig vurdering. Tilbakeføring til `8c38506b` fjerner leseren og avhengigheten uten å påvirke utstedte koder eller turdata.

## QR-leser og besøkte poster · publisert på 321school.com

Etter produkteiers godkjenning publiserte generatorsporet `993739b6` (app `9601cdb8`) fra egen ren arbeidskopi basert på verifisert GitHub-master `11f390cb`. Produksjonsbygget `dpl_6cR9uD6nJTtJfAUu9rSbqm5oJ3XV` ble kontrollert før bare `321school.com` ble flyttet til det. Gangruting beholder `EXPLORE_WALKING_ROUTER=valhalla-demo`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen migrering.

Lesere av en delt guide kan åpne første post fra et eksisterende QR-kort, skanne videre i guiden og se besøkte poster i samme åpne tur. Kameraet er valgfritt og bilder behandles på enheten. Besøkslisten blir ikke lagret eller sendt til læreren. Private elevoppdrag i Spaces er uendret.

Alle 120 lokale turtester bestod. Bekreftet innendørsvisning uten GPS, språkvalg, simulert kamera og samspill med GPS lokalt. Før og etter domenebyttet bestod alle 26 HTTP-kontroller, med kontroll av sider, forventede avvisninger, utskrift og deling. MapLibre ble bekreftet på domenet. Mobiltilpasset Chrome på 321school.com med lokalt simulerte guidesvar og kamerabilder åpnet postene 3, 7, 3 og 7 fra post-ID-er lest fra tidligere prøveark med fire og åtte kort. Telleren viste to besøk, uten GPS eller ny nedlasting av guiden. Bekreftet også avvisning av annen tur og ukjent post, avslått kamera, manuell åpning, bilder, lyd, endret rekkefølge og inaktiv lenke. Ingen feil eller fatale hendelser i første loggkontroll. Ingen reelle turer eller elevdata brukt. Fysisk telefonskanning av trykte kort gjenstår.

Ved behov kan `321school.com` etter kontroll av aktiv versjon flyttes tilbake til `dpl_5KT1R8RHb6fSoYE4Ag8BtbAmTZBS`. Eksisterende QR-kort vil fortsatt åpne enkeltposter. Ingen lagrede data trenger å endres.

## Svar direkte på QR-poster · lokal prøve

Generatorsporet bygget app `12fef76d` i egen arbeidskopi fra verifisert GitHub-master `11f390cb` og publiseringsnotatet `78e1d3b1`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen produksjonssetting, migrering eller ny tilgang.

Leseren kan svare med fritekst, flervalg og «Utført» i den delte guiden uten å starte turmodus eller GPS. Oppgaver som er satt til kun tegning eller uten svarfelt, f.eks. samtale, beholder instruksjonen. Postlisten viser hvor mange oppgaver med mobilfelt som er besvart, adskilt fra besøk. Svar regnes ikke som rettet. QR-post, hel guide og turmodus bruker samme svar per post-ID og oppgave-ID mens denne turen er åpen. Språkbytte beholder svar. Ingen svar sendes inn, skrives til nettleserlagring eller endrer lærerens tur. Ved ny tur eller ny innlasting starter man uten svar. Bruk «Skann neste post» i samme fane. Åpning av en annen fane med telefonens kamera oppretter en separat økt.

Alle 122 turtester med syntetiske data, avgrenset TypeScript, ESLint og differansekontroll bestod. Mobiltilpasset Chrome med simulert kamera prøvde fem skanninger, gjentatte oppgave-ID-er på ulike poster, språkbytte, endring og sletting, tilbake og frem, postliste, lyd, bilder, hel guide og felles svar med turmodus. Kontrollert ny tur, ny innlasting, ingen innsending eller GPS i innendørsprøven og bredder 320–1240 piksler. PDF fra guiden inneholdt svaralternativene uten avkrysninger eller utfylt fritekst. Fysisk telefon med trykte kort gjenstår. Tilbakeføring til `78e1d3b1` beholder QR-leseren og krever ingen dataendringer.

## Svar direkte på QR-poster · publisert på 321school.com

Etter godkjenning fra produkteier publiserte generatorsporet revisjon `6e7bbdff` (app `12fef76d`, verifisert GitHub-master `11f390cb`) fra et rent arbeidstre som `dpl_7U2sF3x3rdAqH3bxo2a89bYZQqaM`. Bare domenet `321school.com` ble flyttet. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen migrering eller endring i tilgang. Barn og andre lesere av en delt tur kan svare i den åpne guiden. Svarene finnes i minnet i samme fane til ny innlasting, avslutning eller bytte av tur. Ingen innsending til lærer og ingen endring av lagrede turer eller QR-kort.

Alle 122 lokale turtester bestod. På både beskyttet bygg og aktivt domene bestod 26 HTTP-kontroller og kontroll av funksjonene i guiden, Turbygger, Spaces, biblioteket og Mitt innhold. Kartkomponenten ble bekreftet på domenet. Mobiltilpasset Chrome på 321school.com brukte simulert kamera og lokale syntetiske turdata med post-ID-er fra prøveark med fire og åtte kort. Skanning 3 → 7 → 3 → hel tur → 7 beholdt fritekst, avkrysning, flervalg og riktige tellere uten GPS eller ny nedlasting. Manuell retur, nullstilling ved ny innlasting, kameranekt, ugyldige koder og inaktiv deling ble bekreftet. Fysisk mobilprøve med trykte kort gjenstår.

Ved behov kan `321school.com` etter kontroll av aktiv versjon flyttes tilbake til `dpl_6cR9uD6nJTtJfAUu9rSbqm5oJ3XV`. Da beholdes QR-leseren. Ingen data må tilbakeføres.

## Mine svar og avslutning med rebus · lokal prøve

Generatorsporet bygget app `483800ec` i egen arbeidskopi fra verifisert GitHub-master `11f390cb` og siste lokale QR-revisjon `c2e2f68c`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen produksjonssetting eller migrering.

Læreren velger vanlig tur, løsningsord eller tallkode under «Avslutning». Ett spor per valgt post kobles til en oppgave med svarfelt og stabile ID-er. Spor kan fordeles automatisk, blandes eller endres på posten. Besvart og utført passer for åpne oppgaver. Riktig svar krever fasit, også for hver ferdig oversettelse av et fritekstspørsmål. Ett sett med spor, løsning og avslutningstekst gjelder for alle språk. Sluttbildet bruker samme 16:9-format som forsiden og et eget segment i eksisterende medieflyt for lærerens guide. Uferdig rebus kan lagres som utkast. «Sjekk turen» viser læreren til fanen før deling.

Barn og andre lesere får «Mine svar» i enkeltposter, hel guide og turmodus. Spor følger oppgaven uansett besøksrekkefølge. Alle spor må være samlet før man kan gjette med flere forsøk. Tekst og valgfritt bilde åpnes ved riktig løsning. Dette er en lek med fasit i guiden som sjekkes lokalt. Det er ingen sikker prøve eller vurdering. Svar og løst status holdes bare i den åpne guiden, uten innsending eller lagring. Ingen endring av elevens oppgaveformat. Elevinnleveringer tar ikke imot lærerens rebusfelt.

Alle 131 turtester med syntetiske data bestod, inkludert deling, bibliotekkopi, Spaces-medier, tilgang på tvers av rom og skoler, avvisninger, språk og sletting. ESLint, avgrenset TypeScript og differansekontroll bestod. Nettleserprøvene dekket norsk, engelsk, portugisisk, 320–1400 piksler, omorganisering av poster, turfil med bilde og løsning fra lærerens forhåndsvisning. Mobiltilpasset Chrome med simulert kamera prøvde post 3 → 1 → 2 → 1, feil og rett svar, gjentatte tegn, BÅT og 007, omvalg via «Mine svar», nullstilling ved ny innlasting og bytte til turmodus. Fysisk telefon og skanning av trykte kort med den nye funksjonen gjenstår.

Lokal tilbakeføring til `c2e2f68c` krever ingen endring av produksjonsdata. Behold eventuelle nye turfiler uendret ved tilbakeføring. Eldre Turbygger kjenner ikke det valgfrie rebusfeltet og kan utelate det ved ny lagring.

## Mine svar og rebus med sju poster · publisert på 321school.com

Etter godkjenning fra produkteier publiserte generatorsporet revisjon `be1496f6` (app `483800ec`, verifisert GitHub-master `11f390cb`) fra et rent arbeidstre som `dpl_DyQBpG2xqux6MwaQCeJ25vBPV6zF`. Bare `321school.com` ble flyttet. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen migrering eller utvidelse av tilgang. Læreren kan lagre og dele postenes spor, løsningsord eller tallkode og avslutningstekst med valgfritt bilde. Lesernes svar og fremdrift finnes i den åpne guiden. Ingen innsending fra rebusen.

Alle 131 turtester med syntetiske data og avgrenset TypeScript bestod. Lærerprøven med sju poster omfattet automatisk fordeling, blanding, redigering, turfil og forhåndsvisning. På både beskyttet bygg og aktivt domene bestod 26 HTTP-kontroller og kontroll av funksjonene i Turbygger, guiden, Spaces, Mitt innhold og biblioteket. Kartkomponenten ble bekreftet på domenet.

Mobiltilpasset Chrome mot publisert kode brukte simulert kamera og lokalt simulerte delingssvar. Alle sju koder ble lest fra begge A4-oppsett med fire og åtte kort per ark. Én gjenlesing stoppet på fast avstand. Ny prøve av de samme 14 trykkfeltene med varierende avstand bestod. FYRTÅRN beholdt to R-er, ga ingen ekstra spor ved gjentatt skanning og låste opp tekst og bilde etter alle sju spor og riktig ord. Prøvd feil svar, nytt forsøk, gjenbesøk, ny innlasting, tallkode 007 og vanlig tur. Ingen GPS eller innsending i prøven. Fysisk telefon og papir gjenstår.

Ved behov kan `321school.com` etter kontroll av aktiv versjon flyttes tilbake til `dpl_7U2sF3x3rdAqH3bxo2a89bYZQqaM`. Bevar nye rebusturer før eventuell tilbakeføring. Eldre app kan utelate rebusfeltet ved ny lagring.

## Samleside og rebusfasit · lokal prøve

Generatorsporet, app `67c399de` fra `0fef8bd7` og verifisert GitHub-master `11f390cb`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen endring i tilgang, lagring, deling eller datamodell. Utskriften bruker turens oppgaver og eksisterende rebus. Elevsvar skrives på papir.

Elevheftet får et eget siste A4-ark med oppgavenumre, postnavn, tomme spor og plass til ord eller tallkode. Rebusfasiten på lærerarket viser løsning, tegn per oppgave og når sporet gis. Begge valg er på som standard og kan slås av hver for seg. Uferdig rebus eller manglende spor gir beskjed og vanlig utskrift. Manglende poster kan legges tilbake i utvalget. Postene beholder opprinnelige oppgavenumre. Lange navn forkortes visuelt på samlesiden.

135 turtester med syntetiske data og lokale emulatorer, avgrenset TypeScript, ESLint og diffkontroll bestod. Etter justering for 20 poster bestod 17 PDF-prøver i Chrome, inkludert FYRTÅRN, tallkode 007, vanlig tur, bortvalgte poster, av/på og 320 piksler bred visning. Kontrollert én ekstra A4-side også ved 20 lange postnavn, fasit bare i lærerutskrift og riktige oppgavenumre etter flytting. Fysisk papirprøve og andre nettlesere gjenstår. Ikke publisert. Kan reverseres ved å tilbakeføre appendringen `67c399de` uten datamigrering.

## Samleside og rebusfasit · publisert på 321school.com

Etter godkjenning fra produkteier publiserte generatorsporet `3fd8605d` (app `67c399de`, verifisert GitHub-master `11f390cb`) som `dpl_HbQ2ZciyHjidYi6LqFEnjNhP5Bet`. Kun `321school.com` ble flyttet. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen nye tilganger eller lagrede elevdata. Læreren kan ta med rebusfasit ved utskrift. Elevene får tomme ruter til spor og løsning.

19 målrettede tester bestod på nytt. Lokal Chrome med produksjonsbyggets stiler og syntetiske turer bestod 17 PDF-prøver. Ved sju poster ga samlesiden fire sider mot tre uten, og bare lærerarket inneholdt fasiten. På både beskyttet bygg og aktivt domene bestod 26 HTTP-kontroller og kontroll av levert kode og stiler for utskriftsvalgene, Mitt innhold, deling, Spaces og bibliotek. Kartkomponenten ble bekreftet på domenet. Fysisk utskrift på brukerens skriver gjenstår. For å reversere kontrolleres aktivt bygg før domenet eventuelt settes tilbake til `dpl_DyQBpG2xqux6MwaQCeJ25vBPV6zF`. Ingen datamigrering kreves.

## Samleside som eget utskriftsvalg · lokal prøve

Generatorsporet, app `5956862e` fra `56446ee1` med verifisert GitHub-master `11f390cb`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen nye tilganger, elevdata eller lagringsendringer.

Læreren kan skrive ut ett separat A4-ark med alle sporene i en ferdig rebus. Barn fyller ut tomme ruter på papir. Originale oppgavenumre og valgte språk beholdes. Tidligere postvalg i QR-kort, elevhefte og lærerark påvirker ikke arket og bevares ved retur. Vanlige turer skjuler valget. Uferdig rebus gir veiledning og sperrer bare separat utskrift av samlesiden.

138 turtester med syntetiske data og lokale emulatorer, avgrenset TypeScript, ESLint og diffkontroll bestod. Chrome på 320 og 1260 piksler ga åtte separate PDF-er, alle på én A4-side uten oppgavetekst eller fasit, inkludert sju poster, 20 lange navn og kode 007. Kontrollert bytte fra ett valgt QR-kort og tilbake, norske, engelske og portugisiske kontroller og 14 PDF-prøver av elevhefte og lærerark. Faktisk papirprøve og publisering gjenstår. Kan reverseres ved å tilbakeføre `5956862e` uten migrering.

## Bildeforstørring, bokforside og separat samleside · publisert på 321school.com

Etter produkteiers godkjenning satte generatorsporet app `6bddcf95` med samlesiden fra `5956862e` i drift som `dpl_A5Lci4apHxFBxAxG7cTgCkgeUFMt`. Verifisert GitHub-master `11f390cb`, arbeidsgrunnlag `e03904a0`. Kun `321school.com` ble flyttet. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen nye elevdata, rettigheter eller migrering.

Læreren kan forstørre og bla i postbilder. Bokformat har valgfri egen forside med turbildet eller første tilgjengelige postbilde. En oppdatert delingslenke gir valgfri QR-kode til hele guiden. Alle med koden kan åpne den delte turen. Utskrift oppretter aldri deling. Ved utskrift via knappen kontrolleres lenken på nytt. Uten gyldig lenke kan boka skrives ut uten kode.

140 turtester med syntetiske data, avgrenset TypeScript, ESLint og diffkontroll bestod. I lokale Chrome-prøver med produksjonsstiler fungerte fullskjerm, sveip, tastatur, rulling, sortering og bytte på mobilbredde og PC. Åtte bokprøver med simulert delingsstatus omfattet QR-avlesning fra A4, innledning på side to, lang tittel og avbrutt utskrift ved stoppet, erstattet eller utdatert lenke. Bytte mellom bok, kort og postark ga forventede QR-mål. Den separate samlesiden holdt seg på ett A4-ark. 26 HTTP-kontroller og kontroll av funksjonskode og stiler bestod både på beskyttet bygg og på domenet. Kart bekreftet på domenet. Prøve med fysisk ark og telefon gjenstår.

Ved behov kontrolleres aktivt bygg før `321school.com` settes tilbake til `dpl_HbQ2ZciyHjidYi6LqFEnjNhP5Bet`.

## Bokformat med QR ved postene · lokal prøve

Generatorsporet har testet app `3f98fba5` fra `f6592840` og verifisert GitHub-master `11f390cb`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen nye tilganger, elevdata eller migrering. Endringen er lokal. Den kan reverseres ved å tilbakeføre `3f98fba5`.

Læreren kan velge QR til hele guiden og små QR-koder ved hver post uavhengig av hverandre. Utskrift bruker en eksisterende, oppdatert delingslenke og oppretter aldri deling. Alle med en postkode får tilgang til hele den delte turen. Eleven kan åpne riktig post og spille av tilgjengelig lyd. Innledningen starter på forsiden. Produsent er frivillig og brukes bare i utskriften. Navn, dato og klasse er tomme skrivefelt på papiret.

140 turtester med syntetiske data, avgrenset TypeScript, ESLint og diffkontroll bestod. 12 lokale A4-prøver med 21 avleste QR-mål dekket blant annet mobilbredde, uavhengige valg, privat tur og endret eller stoppet deling. Bytte mellom bok, QR-kort og postark samt separat samleside ble kontrollert. I en lokal eksempelbok åpnet avlest kode riktig post og lyden spilte etter trykk i mobilvisning på PC. En innledning og et manus på 4 000 tegn hver ble gjengitt i sin helhet. Skanning med fysisk telefon fra papir gjenstår.

## Bokformat med QR ved postene · publisert på 321school.com

Etter godkjenning fra produkteier satte generatorsporet app `3f98fba5` i drift som `dpl_F4KSNXqrUM2q27in4tLGQFEftz74`. Grunnlaget var `f6592840` og verifisert GitHub-master `11f390cb`. Kun `321school.com` ble flyttet. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Læreren styrer utskriften. Elever og andre med koden kan åpne den delte turen. Ingen nye personopplysninger lagres.

Fem ekstra A4-prøver med sju syntetiske poster ga henholdsvis 1, 8, 7, 7 og 0 lesbare koder i samsvar med valgene. Hver postkode pekte til riktig post og var på samme side som posttittelen. 26 HTTP-kontroller, logo, funksjonskode for bok og guide, stiler og tilgangsavvisninger ble verifisert både før og etter domenebyttet. Kartkoden ble også bekreftet på domenet. Prøve med fysisk telefon fra papir gjenstår.

Ved behov kontrolleres aktivt bygg før `321school.com` settes tilbake til `dpl_A5Lci4apHxFBxAxG7cTgCkgeUFMt`.

## QR i elevheftet og rebussvar i boka · lokal prøve

Generatorsporet testet `56167264` fra `863236c7`, basert på verifisert GitHub-master `11f390cb`. Arbeidet er lokalt. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen endring i delingsrettigheter, lagrede turer, elevsvar eller innleveringer. Tilbakeføring kan gjøres ved å reversere `56167264`.

Læreren velger postkoder uavhengig i elevhefte og bok. Kodene åpner valgt post via turens eksisterende deling. Den som skanner kan også se hele den delte turen. I bøker med ferdig rebus får elevene som standard én tom rute per tegn etter siste post, også ved lesing med QR uten trykte oppgaver. Bare lærerens uttrykkelige valg legger til en egen side med fasit, avslutningstekst og eventuelt avslutningsbildet. Valget nullstilles ved formatbytte.

142 turtester med syntetiske data, avgrenset TypeScript, ESLint og diffkontroll bestod. Ni elevhefteprøver i Chrome dekket blant annet 18 avleste koder fra åtte A4-filer, enkeltposter, endret utvalg, mobilbredde, manglende og tilbakekalt deling. Tidligere prøver for samleside, bok, postark og kort bestod. I en lokal sjupostersrebus ga elevheftet og boka de samme sju postmålene, og lyden på post 2 spilte etter trykk i mobilvisning på PC. Fasit med bilde startet på ny side, og vanlig bok og elevhefte viste ingen fasit. Testet også 007, 20 tegn og uferdig rebus. Prøve med fysisk telefon fra papir gjenstår.

## QR i elevheftet og rebussvar i boka · publisert på 321school.com

Etter godkjenning fra produkteier satte generatorsporet app `56167264` i drift som `dpl_AZsWG6yJEhC3cNDRJZvAGUwUFKHe`. Grunnlaget var `863236c7` og verifisert GitHub-master `11f390cb`. Kun `321school.com` ble flyttet. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Læreren velger postkoder og separat løsningsark ved utskrift. Elever kan åpne den delte guiden via kodene. Ingen endringer i brukernes turer, delinger eller elevdata.

Den lokale prøven med lenkeformatet for 321school.com ga 18 riktige QR-mål i åtte A4-filer med syntetiske data. 26 HTTP-kontroller samt kontroll av logo, funksjonskode og stiler for elevhefte, svarfelt og løsningsark bestod både på beskyttet bygg og på domenet. Kartkoden ble også bekreftet på domenet. Skanning av papir med fysisk telefon gjenstår.

Ved behov kontrolleres aktivt bygg før `321school.com` settes tilbake til `dpl_F4KSNXqrUM2q27in4tLGQFEftz74`.

## Eget løsningsark til rebusen · lokal prøve

Generatorsporet har testet app `6dec5217` fra `10b874e6`, basert på verifisert GitHub-master `11f390cb`. Arbeidet er lokalt og kan reverseres ved å tilbakeføre `6dec5217`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen endring i tilganger, deling, lagrede turer eller elevdata.

Læreren kan velge «Løsningsark» ved siden av «Samleside» og dele ut tittel, løsningsord eller tallkode og avslutningstekst. Bildet fra «Avslutning» er med som standard når det finnes. Bildevalget er uavhengig av bokas. Arket følger hele rebusen uten å endre hvilke QR-kort læreren har valgt. Vanlige turer har ikke valget, og uferdige rebuser kan ikke skrives ut som løsningsark.

143 turtester med syntetiske data, avgrenset TypeScript, ESLint og diffkontroll bestod. Lokale Chrome-prøver dekket mobilbredder, tomt kortutvalg, språkbytte, manglende bilde og bytte tilbake til elevark uten fasit. Eksempelrebus med og uten bilde, «007» og en lang tittel med illustrasjon og 2 000 tegn fikk hver plass på én A4-side i PDF. Tekst med mange linjeskift kan fortsette på neste side. Samleside, QR-avspilling fra elevhefte og tilvalg bak i boka ble også kontrollert. Fysisk utskrift gjenstår.

## Eget løsningsark til rebusen · publisert på 321school.com

Etter godkjenning fra produkteier satte generatorsporet app `6dec5217` i drift som `dpl_GdCGaAykL4gYdpQtevSQNVwDyP4F`. Grunnlaget var `10b874e6` og verifisert GitHub-master `11f390cb`. Bare `321school.com` ble flyttet. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Læreren velger separat løsningsark til utdeling. Ingen endring i lagrede turer, delingslenker, rettigheter eller elevdata.

I én lokal Chrome-økt med sju syntetiske poster ble QR-kort, samleside, løsningsark og QR-kort skrevet ut som PDF i rekkefølge. Begge settene med sju QR-koder pekte til riktige poster. Samlesiden hadde sju tomme svarruter. Kun løsningsarket viste fasit, bilde og avslutningstekst. 26 HTTP-kontroller og kontroll av funksjonskode, stiler og logo bestod på det beskyttede bygget og på domenet. Kartkoden ble også bekreftet på domenet. Fysisk utskrift og skanning med telefon gjenstår.

Ved behov kontrolleres aktivt bygg før `321school.com` settes tilbake til `dpl_AZsWG6yJEhC3cNDRJZvAGUwUFKHe`.

## Rebuspakke · lokal prøve

Generatorsporet har testet app `4aa3aa6b` fra `d15c6b56`, basert på verifisert GitHub-master `11f390cb`. Endringen ligger lokalt og kan reverseres ved å tilbakeføre `4aa3aa6b`. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Ingen endring i tilganger, lagrede turer, delingslenker eller elevdata.

Læreren kan velge QR-kort, samleside og løsningsark i én utskrift. Alle tre er valgt fra start. Postutvalget gjelder bare kortene, med fire eller åtte per A4-ark. Arkene dekker hele rebusen og kan skrives ut uten deling når kortene er valgt bort. Hver del starter på en ny side. Fasiten kommer sist, med valgfritt avslutningsbilde. Enkeltsidig utskrift anbefales ved utdeling.

143 turtester med syntetiske data, avgrenset TypeScript, ESLint og diffkontroll bestod. I ni lokale A4-filer ble 38 QR-koder lest med riktig postmål. Sju poster ga fire sider med fire kort per ark og tre sider med åtte. Alle sju kombinasjoner, tomt valg, delutvalg av poster og fasit kun på løsningsarket ble kontrollert. 15 Chrome-scenarier dekket blant annet tallkode, manglende bilde, mobilbredde, språk og avvisning ved manglende, endret eller tilbakekalt deling. Elevhefte, bokformat og separate ark ble også prøvd. Fysisk utskrift og skanning fra papir gjenstår.

## Rebuspakke · publisert på 321school.com

Etter godkjenning fra produkteier publiserte generatorsporet app `4aa3aa6b` som `dpl_HWNqfFVTMySeGWF7ANcTMmzKLELo`. Grunnlaget var `d15c6b56` og verifisert GitHub-master `11f390cb`. Bare `321school.com` ble flyttet. Firestore-regler `20c45115` og Storage-regler `21498da8` er uendret. Læreren velger innholdet i utskriftspakken. Ingen endring i tilganger, turer, delingslenker eller elevdata.

To lokale utskriftsjobber med sju syntetiske poster ga henholdsvis fire og tre A4-sider med fire og åtte kort per ark. Alle 14 kodene ble avlest med riktige postlenker i formatet for 321school.com. Samlesiden hadde sju tomme svarfelt. Bare siste side viste løsningen og avslutningsbildet. 26 HTTP-kontroller, logo, funksjonskode og stiler bestod både på beskyttet bygg og på domenet. Også sideskift, kortformat og kartkode ble bekreftet på domenet. Fysisk utskrift og skanning med telefon gjenstår.

Ved behov kontrolleres aktivt bygg før `321school.com` settes tilbake til `dpl_GdCGaAykL4gYdpQtevSQNVwDyP4F`.
