import type { PracticeLevel } from "./catalog";

export type AdjectiveRow = {
  prompt: string;
  frame: string;
  correctAnswer: string;
  alternatives: string[];
  explanation: string;
};
const a = (prompt: string, frame: string, correctAnswer: string, alternatives: string[], explanation: string): AdjectiveRow => ({ prompt, frame, correctAnswer, alternatives, explanation });

/** Authored Bokmål practice. Alternatives are forms of the same adjective.
 * Frames also preserve the grammatical context in optional themed generation. */
export const ADJECTIVE_BANK: Record<PracticeLevel, AdjectiveRow[]> = {
  A1Start: [
    a("Vi har et ___ hus.", "et ___ hus", "stort", ["stor", "store"], "Hus er intetkjønn. Her bruker vi stort."),
    a("Jeg ser en ___ bil.", "en ___ bil", "rød", ["rødt", "røde"], "Bil er hankjønn. Her bruker vi rød."),
    a("Hun har to ___ hunder.", "to ___ hunder", "små", ["liten", "lite"], "To hunder er flertall. Liten blir små."),
    a("Jeg spiser et ___ eple.", "et ___ eple", "grønt", ["grønn", "grønne"], "Eple er intetkjønn. Her bruker vi grønt."),
    a("Her er en ___ kopp.", "en ___ kopp", "gul", ["gult", "gule"], "Kopp er hankjønn. Her bruker vi gul."),
    a("Vi har tre ___ bøker.", "tre ___ bøker", "nye", ["ny", "nytt"], "Tre bøker er flertall. Her bruker vi nye."),
    a("Dette er et ___ rom.", "et ___ rom", "varmt", ["varm", "varme"], "Rom er intetkjønn. Her bruker vi varmt."),
    a("Ali har en ___ sekk.", "en ___ sekk", "tung", ["tungt", "tunge"], "Sekk er hankjønn. Her bruker vi tung."),
    a("Jeg ser to ___ dører.", "to ___ dører", "åpne", ["åpen", "åpent"], "To dører er flertall. Her bruker vi åpne."),
    a("Vi har et ___ bord.", "et ___ bord", "rundt", ["rund", "runde"], "Bord er intetkjønn. Her bruker vi rundt."),
    a("Sara har en ___ jakke.", "en ___ jakke", "fin", ["fint", "fine"], "Her står det en jakke. Da bruker vi fin."),
    a("Her er to ___ kopper.", "to ___ kopper", "tomme", ["tom", "tomt"], "To kopper er flertall. Her bruker vi tomme."),
    a("Jeg har et ___ skjerf.", "et ___ skjerf", "langt", ["lang", "lange"], "Skjerf er intetkjønn. Her bruker vi langt."),
    a("Han sitter på en ___ stol.", "en ___ stol", "høy", ["høyt", "høye"], "Stol er hankjønn. Her bruker vi høy."),
    a("Vi ser tre ___ barn.", "tre ___ barn", "sultne", ["sulten", "sultent"], "Tre barn er flertall. Sulten blir sultne."),
  ],
  A1: [
    a("Den ___ bilen står utenfor.", "den ___ bilen", "røde", ["rød", "rødt"], "Foran bilen med den bruker vi bestemt form: røde."),
    a("Huset er ___ og har mange vinduer.", "huset er ___", "hvitt", ["hvit", "hvite"], "Huset er intetkjønn. Etter er bruker vi her hvitt."),
    a("Vi har to ___ vinduer i stuen.", "to ___ vinduer", "store", ["stor", "stort"], "To vinduer er flertall. Her bruker vi store."),
    a("Min ___ jakke ligger på stolen.", "min ___ jakke", "nye", ["ny", "nytt"], "Etter min står adjektivet her i bestemt form: nye."),
    a("Barna er ___ etter skolen.", "barna er ___", "trøtte", ["trøtt"], "Barna er flertall. Her bruker vi trøtte."),
    a("Det ___ bordet ved vinduet er ledig.", "det ___ bordet", "runde", ["rund", "rundt"], "Foran bordet med det bruker vi bestemt form: runde."),
    a("Han har en ___ sykkel som virker fint.", "en ___ sykkel", "gammel", ["gammelt", "gamle"], "Sykkel er hankjønn. Her bruker vi gammel."),
    a("Vi venter på et ___ tog.", "et ___ tog", "langt", ["lang", "lange"], "Tog er intetkjønn. Her bruker vi langt."),
    a("De ___ koppene står på kjøkkenet.", "de ___ koppene", "tomme", ["tom", "tomt"], "Koppene er bestemt flertall. Her bruker vi tomme."),
    a("Rommet er ___ i dag.", "rommet er ___", "varmt", ["varm", "varme"], "Rommet er intetkjønn. Her bruker vi varmt."),
    a("Den ___ hunden sover i kurven.", "den ___ hunden", "lille", ["liten", "lite"], "Foran hunden med den bruker vi her lille."),
    a("De ___ husene ligger ved skolen.", "de ___ husene", "gule", ["gul", "gult"], "Husene er bestemt flertall. Her bruker vi gule."),
    a("Min bror har et ___ rom.", "et ___ rom", "eget", ["egen", "egne"], "Rom er intetkjønn. Egen blir eget."),
    a("Jeg kjøper en ___ genser til vinteren.", "en ___ genser", "grønn", ["grønt", "grønne"], "Genser er hankjønn. Her bruker vi grønn."),
    a("Mine ___ sko står ute.", "mine ___ sko", "våte", ["våt", "vått"], "Etter mine og foran sko bruker vi våte."),
  ],
  A2: [
    a("Jeg fant et ___ kart i skuffen.", "et ___ kart", "gammelt", ["gammel", "gamle"], "Kart er intetkjønn. Gammel blir gammelt."),
    a("Vi går på den ___ stien gjennom skogen.", "den ___ stien", "smale", ["smal", "smalt"], "Foran stien med den bruker vi bestemt form: smale."),
    a("Barna trenger ___ klær når det regner.", "___ klær", "tørre", ["tørr", "tørt"], "Klær er flertall. Her bruker vi tørre."),
    a("Hun valgte et ___ sete ved vinduet.", "et ___ sete", "ledig", ["ledige"], "Ledig får ikke t i intetkjønn: et ledig sete."),
    a("Det ___ barnet sitter på fanget.", "det ___ barnet", "lille", ["liten", "lite"], "Foran barnet med det bruker vi her lille."),
    a("Jeg kjøpte to ___ brød til frokost.", "to ___ brød", "ferske", ["fersk", "ferskt"], "To brød er flertall. Her bruker vi ferske."),
    a("Vi fikk et ___ svar på spørsmålet.", "et ___ svar", "enkelt", ["enkel", "enkle"], "Svar er intetkjønn. Enkel blir enkelt."),
    a("De ___ syklene står bak skolen.", "de ___ syklene", "gamle", ["gammel", "gammelt"], "Syklene er bestemt flertall. Gammel blir gamle."),
    a("Vinduet er ___ selv om det regner.", "vinduet er ___", "åpent", ["åpen", "åpne"], "Vinduet er intetkjønn. Etter er bruker vi her åpent."),
    a("Hun har et ___ bilde på veggen.", "et ___ bilde", "vakkert", ["vakker", "vakre"], "Bilde er intetkjønn. Vakker blir vakkert."),
    a("Alle elevene er ___ til turen.", "elevene er ___", "klare", ["klar", "klart"], "Elevene er flertall. Her bruker vi klare."),
    a("Det er to ___ rom i leiligheten.", "to ___ rom", "lyse", ["lys", "lyst"], "To rom er flertall. Her bruker vi lyse."),
    a("Den ___ middagen står på bordet.", "den ___ middagen", "varme", ["varm", "varmt"], "Foran middagen med den bruker vi bestemt form: varme."),
    a("Vi trenger et ___ skap til klærne.", "et ___ skap", "bredt", ["bred", "brede"], "Skap er intetkjønn. Bred blir bredt."),
    a("Mine ___ venner bor like ved skolen.", "mine ___ venner", "gode", ["god", "godt"], "Etter mine og foran venner bruker vi gode."),
  ],
  B1: [
    a("Det nye rommet er ___ enn det gamle.", "___ enn det gamle", "større", ["stor", "størst"], "Her sammenligner vi to rom med enn. Stor blir større."),
    a("Vi valgte den aller ___ ruten til hytta.", "den aller ___ ruten", "korteste", ["kort", "kortere"], "Aller krever her superlativ i bestemt form: korteste."),
    a("Hun fikk et ___ svar etter møtet med veilederen.", "et ___ svar", "tydelig", ["tydelige"], "Tydelig får ikke t i intetkjønn: et tydelig svar."),
    a("De ___ spørsmålene ble tatt opp først under samtalen.", "de ___ spørsmålene", "vanskelige", ["vanskelig"], "Spørsmålene er bestemt flertall. Her bruker vi vanskelige."),
    a("Det er ___ å sykle enn å gå denne veien.", "___ å sykle enn å gå", "raskere", ["rask", "raskest"], "Enn viser at vi sammenligner. Her bruker vi raskere."),
    a("Vi prøver å finne en ___ løsning som passer for alle.", "en ___ løsning", "enkel", ["enkelt", "enkle"], "Her står det en løsning. Da bruker vi enkel."),
    a("Dette er det aller ___ huset i gaten.", "det aller ___ huset", "eldste", ["gammel", "eldre"], "Etter det aller bruker vi her bestemt superlativ: eldste."),
    a("Etter pausen var deltakerne ___ for å fortsette.", "var deltakerne ___", "klare", ["klar", "klart"], "Deltakerne er flertall. Her bruker vi klare."),
    a("Hun opplevde at oppgaven var ___ enn hun hadde ventet.", "___ enn hun hadde ventet", "lettere", ["lett", "lettest"], "Her sammenligner vi med forventningen. Lett blir lettere."),
    a("Jeg fant ikke de ___ notatene fra kurset.", "de ___ notatene", "egne", ["egen", "eget"], "Notatene er bestemt flertall. Egen blir egne."),
    a("Vi trenger et ___ grunnlag før vi bestemmer oss.", "et ___ grunnlag", "sikkert", ["sikker", "sikre"], "Grunnlag er intetkjønn. Sikker blir sikkert."),
    a("Søknaden må være ___ før du sender den.", "søknaden må være ___", "fullstendig", ["fullstendige"], "Søknaden er entall. Her passer fullstendig."),
    a("Denne forklaringen er ___ enn den forrige.", "___ enn den forrige", "bedre", ["god", "best"], "Her sammenligner vi to forklaringer. God blir bedre."),
    a("De ___ dørene må holdes lukket under møtet.", "de ___ dørene", "tunge", ["tung", "tungt"], "Dørene er bestemt flertall. Her bruker vi tunge."),
    a("Vi ble enige om et ___ mål for prosjektet.", "et ___ mål", "konkret", ["konkrete"], "Konkret har samme form i hankjønn og intetkjønn: et konkret mål."),
  ],
  B2: [
    a("Selv om tallene er foreløpige, trenger vi et ___ anslag for planleggingen.", "et ___ anslag", "pålitelig", ["pålitelige"], "Pålitelig får ikke t i intetkjønn: et pålitelig anslag."),
    a("De ___ forutsetningene må avklares før vedtaket kan fattes.", "de ___ forutsetningene", "økonomiske", ["økonomisk"], "Forutsetningene er bestemt flertall. Her bruker vi økonomiske."),
    a("Utvalget ba om et ___ svar på hvorfor ordningen ble endret.", "et ___ svar", "presist", ["presis", "presise"], "Svar er intetkjønn. Presis blir presist."),
    a("Etter høringen fremstod løsningen som ___ enn tidligere.", "___ enn tidligere", "bedre", ["god", "best"], "Vi sammenligner løsningen før og etter høringen. God blir bedre."),
    a("Vurderingen bygger på flere ___ undersøkelser som ble gjennomført uavhengig av hverandre.", "flere ___ undersøkelser", "grundige", ["grundig"], "Flere undersøkelser er flertall. Her bruker vi grundige."),
    a("Selv med begrenset tid må dokumentasjonen være ___ før avtalen undertegnes.", "dokumentasjonen være ___", "fullstendig", ["fullstendige"], "Dokumentasjonen er entall. Her passer fullstendig."),
    a("Blant forslagene valgte styret det aller ___ alternativet for deltakerne.", "det aller ___ alternativet", "tryggeste", ["trygg", "tryggere"], "Etter det aller bruker vi her bestemt superlativ: tryggeste."),
    a("Når ansvaret fordeles på flere, må oppgavene likevel være ___ for hver deltaker.", "oppgavene likevel være ___", "tydelige", ["tydelig"], "Oppgavene er flertall. Her bruker vi tydelige."),
    a("Det ___ grunnlaget ble svekket da flere av kildene viste seg å være utdaterte.", "det ___ grunnlaget", "faglige", ["faglig"], "Foran grunnlaget med det bruker vi bestemt form: faglige."),
    a("For at ordningen skal fungere, må vi ha et ___ samarbeid mellom avdelingene.", "et ___ samarbeid", "nært", ["nær", "nære"], "Samarbeid er intetkjønn. Nær blir nært."),
    a("Resultatene var ___ enn forskerne hadde forventet ut fra det første forsøket.", "___ enn forskerne hadde forventet", "svakere", ["svak", "svakest"], "Her sammenligner vi med forventningen. Svak blir svakere."),
    a("Den ___ forklaringen ble revidert etter at de nye opplysningene kom fram.", "den ___ forklaringen", "opprinnelige", ["opprinnelig"], "Foran forklaringen med den bruker vi bestemt form: opprinnelige."),
    a("Hvis tiltakene skal sammenlignes, trenger vi ___ kriterier som gjelder i begge gruppene.", "___ kriterier", "like", ["lik", "likt"], "Kriterier er flertall. Her bruker vi like."),
    a("Dette er den aller ___ vurderingen vi kan gjøre med opplysningene som foreligger.", "den aller ___ vurderingen", "sikreste", ["sikker", "sikrere"], "Etter den aller bruker vi her bestemt superlativ: sikreste."),
    a("De ___ hensynene som kom fram under høringen, må veies mot hverandre.", "de ___ hensynene", "ulike", ["ulik", "ulikt"], "Hensynene er bestemt flertall. Her bruker vi ulike."),
  ],
};
