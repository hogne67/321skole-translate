const nb = {
  teacherAssessed: "Tegningen vurderes av læreren.",
  title: "Tallrekker og mønstre", subtitle: "Utforsk tallrekker, finn regler og bygg videre på figurmønstre.",
  instructions: "Følg den oppgitte regeltypen og fyll inn feltene. Likeverdige brøker og desimaltall godtas. Bruk bokstaver og romertall som i rekken, men vanlige tall i regler. Tegn neste figur og skriv antall ruter.",
  taskType: "Oppgavetype", continue: "Fortsett rekken", missing: "Finn manglende ledd", rule: "Finn regelen", figures: "Voksende figurmønstre", mixed: "Blandet",
  level: "Nivå", steps: "1 – faste hopp", multiply: "2 – ganging og deling", advanced: "3 – sammensatte mønstre",
  numberType: "Talltype / symboler", whole: "Hele tall", negative: "Med negative tall", decimal: "Desimaltall", fraction: "Brøker", roman: "Romertall", letters: "Bokstaver",
  numberRange: "Tallområde", standard: "Små tall", hundreds: "Større tall – opptil 100", thousands: "Store tall – opptil 1 000",
  support: "Vis tallinje eller støttetabell", note: "Figurmønstre bruker hele antall ruter. Bokstaver følger alfabetet (Æ, Ø og Å på norsk); nivå 2 bruker større hopp og hopp bakover. Regler skrives med vanlige tall, også når rekken bruker bokstaver eller romertall.",
  invalid: "Velg gyldige innstillinger (1–60 oppgaver).", empty: "Klar for første mønsterark", pageHint: "Første ark: {first} oppgaver, deretter {following} per ark. Antallet tilpasses oppgavetype og støtte. Fasit kommer i tillegg.",
  continuePrompt: "Fortsett rekken. Fyll inn de to neste leddene.", missingPrompt: "Fyll inn de to manglende leddene.", rulePrompt: "Finn tallene i regelen.", figuresPrompt: "Tegn figur 4 i rutenettet. Hvor mange ruter har figur 4 og figur 5?",
  addFamily: "Samme tall legges til hver gang (negativt tall betyr trekk fra).", multiplyFamily: "Gang med samme faktor hver gang (en faktor under 1 betyr deling).", alternateFamily: "Legg til to faste tall annenhver gang. Begynn med det første hoppet.", growingFamily: "Hoppene endres med samme tall hver gang.",
  addRule: "Legg til", multiplyRule: "Gang med", firstJump: "Første hopp", secondJump: "Andre hopp", increase: "Endring i hoppet", position: "Plass", term: "Ledd", figure: "Figur", count: "Antall ruter", draw: "Tegn figur 4", cell: "Rute", row: "rad", column: "kolonne", explanation: "Forklaring", partialCount: "Delvis riktig", partial: "Noen felt er riktige", answer: "Svar", unknown: "Tomt felt",
  checkNote: "Hvert svarfelt teller like mye i oppgaven. Tegningen og forklaringen vurderes av læreren. Bruk vanlig brøk som 3/4, eller desimaltall. I bokstav- og romertallsrekker brukes samme skrivemåte som i rekken.",
};
export type SequencesCopy = { [K in keyof typeof nb]: string };
const en: SequencesCopy = {
  teacherAssessed: "Your teacher assesses the drawing.",
  title: "Sequences and patterns", subtitle: "Explore sequences, find rules and extend growing shape patterns.",
  instructions: "Follow the stated rule type and fill in the fields. Equivalent fractions and decimals are accepted. Use letters or Roman numerals as in the sequence, but ordinary numbers in rules. Draw the next figure and count its squares.",
  taskType: "Problem type", continue: "Continue the sequence", missing: "Find missing terms", rule: "Find the rule", figures: "Growing shape patterns", mixed: "Mixed", level: "Level", steps: "1 – constant steps", multiply: "2 – multiplication and division", advanced: "3 – combined patterns",
  numberType: "Number type / symbols", whole: "Whole numbers", negative: "Including negative numbers", decimal: "Decimals", fraction: "Fractions", roman: "Roman numerals", letters: "Letters",
  numberRange: "Number range", standard: "Small numbers", hundreds: "Larger numbers – up to 100", thousands: "Large numbers – up to 1,000",
  support: "Show a number line or support table", note: "Shape patterns use whole numbers of squares. Letters follow the alphabet; level 2 uses larger and backward steps. Write rules using ordinary numbers, including for letter and Roman numeral sequences.", invalid: "Choose valid settings (1–60 problems).", empty: "Ready for your first pattern worksheet", pageHint: "First sheet: {first} problems, then {following} per sheet. Counts adjust to problem type and support. The answer key is separate.",
  continuePrompt: "Continue the sequence. Fill in the next two terms.", missingPrompt: "Fill in the two missing terms.", rulePrompt: "Find the numbers in the rule.", figuresPrompt: "Draw figure 4 on the grid. How many squares are in figures 4 and 5?",
  addFamily: "Add the same number each time (a negative number means subtract).", multiplyFamily: "Multiply by the same factor each time (a factor below 1 means division).", alternateFamily: "Add two fixed numbers alternately. Start with the first step.", growingFamily: "The steps change by the same number each time.",
  addRule: "Add", multiplyRule: "Multiply by", firstJump: "First step", secondJump: "Second step", increase: "Change in the step", position: "Position", term: "Term", figure: "Figure", count: "Number of squares", draw: "Draw figure 4", cell: "Square", row: "row", column: "column", explanation: "Explanation", partialCount: "Partly correct", partial: "Some fields are correct", answer: "Answer", unknown: "Empty field",
  checkNote: "Each answer field has equal weight within a problem. Your teacher assesses the drawing and explanation. Use a fraction such as 3/4 or a decimal. For letter and Roman numeral sequences, use the same notation as the sequence.",
};
const pt: SequencesCopy = {
  teacherAssessed: "O professor avalia o desenho.",
  title: "Sequências e padrões", subtitle: "Explora sequências, encontra regras e continua padrões de figuras.",
  instructions: "Segue a regra indicada e preenche os espaços. São aceites frações e decimais equivalentes. Usa letras e números romanos como na sequência, mas números comuns nas regras. Desenha a figura seguinte e conta os quadrados.",
  taskType: "Tipo de exercício", continue: "Continuar a sequência", missing: "Encontrar termos em falta", rule: "Encontrar a regra", figures: "Padrões de figuras", mixed: "Misto", level: "Nível", steps: "1 – saltos constantes", multiply: "2 – multiplicação e divisão", advanced: "3 – padrões compostos",
  numberType: "Tipo de número / símbolos", whole: "Números inteiros", negative: "Com números negativos", decimal: "Números decimais", fraction: "Frações", roman: "Números romanos", letters: "Letras",
  numberRange: "Intervalo numérico", standard: "Números pequenos", hundreds: "Números maiores – até 100", thousands: "Números grandes – até 1 000",
  support: "Mostrar reta numérica ou tabela de apoio", note: "Os padrões de figuras usam números inteiros de quadrados. As letras seguem o alfabeto; o nível 2 usa saltos maiores e para trás. Escreve as regras com números comuns, mesmo nas sequências de letras e números romanos.", invalid: "Escolhe definições válidas (1–60 exercícios).", empty: "Pronto para a primeira ficha de padrões", pageHint: "Primeira ficha: {first} exercícios; seguintes: {following}. A quantidade adapta-se ao tipo de exercício e ao apoio. As soluções são apresentadas à parte.",
  continuePrompt: "Continua a sequência. Preenche os dois termos seguintes.", missingPrompt: "Preenche os dois termos em falta.", rulePrompt: "Encontra os números da regra.", figuresPrompt: "Desenha a figura 4 na grelha. Quantos quadrados têm as figuras 4 e 5?",
  addFamily: "Soma sempre o mesmo número (um número negativo significa subtrair).", multiplyFamily: "Multiplica sempre pelo mesmo fator (um fator inferior a 1 significa divisão).", alternateFamily: "Soma alternadamente dois números fixos. Começa pelo primeiro salto.", growingFamily: "Os saltos mudam sempre o mesmo número.",
  addRule: "Somar", multiplyRule: "Multiplicar por", firstJump: "Primeiro salto", secondJump: "Segundo salto", increase: "Variação do salto", position: "Posição", term: "Termo", figure: "Figura", count: "Número de quadrados", draw: "Desenhar a figura 4", cell: "Quadrado", row: "linha", column: "coluna", explanation: "Explicação", partialCount: "Parcialmente correto", partial: "Alguns campos estão corretos", answer: "Resposta", unknown: "Espaço vazio",
  checkNote: "Cada campo tem o mesmo peso dentro do exercício. O professor avalia o desenho e a explicação. Usa uma fração como 3/4 ou um decimal. Nas sequências de letras e números romanos, usa a mesma escrita da sequência.",
};
export function getSequencesCopy(language: string): SequencesCopy { return language === "en" ? en : language === "pt" ? pt : nb; }
